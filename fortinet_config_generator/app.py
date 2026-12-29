import difflib
from flask import Flask, render_template, request, jsonify, Response
from validators import validate_payload
from generators.firewall import generate_firewall_config, generate_address_config
from generators.vpn import generate_ipsec_config, generate_sslvpn_config
from generators.routing import (
    generate_static_routes, generate_av_profile,
    generate_ips_sensor, generate_webfilter_profile,
)
from generators.objects import (
    generate_service_config, generate_service_group_config,
    generate_ha_config, generate_admin_config,
)
from generators.network import (
    generate_address_object_config, generate_address_group_config,
    generate_dhcp_config, generate_system_config, generate_sdwan_config,
)
from generators.advanced import (
    generate_vip_config, generate_ippool_config,
    generate_bgp_config, generate_ospf_config,
    generate_appctrl_config, generate_traffic_shaping_config,
)
from renderers import render_config
from preset_store import save_preset, load_preset, list_presets, delete_preset

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/generate", methods=["POST"])
def generate():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
    errors = validate_payload(data)
    if errors:
        return jsonify({"errors": errors}), 400
    version = data.get("version", "7.2")
    section_map = [
        ("interfaces", None, "인터페이스 설정"),
        ("addresses", generate_address_config, "방화벽 주소 객체"),
        ("policies", generate_firewall_config, "방화벽 정책"),
        ("ipsec_tunnels", None, "IPsec VPN"),
        ("static_routes", generate_static_routes, "정적 라우팅"),
        ("av_profiles", generate_av_profile, "안티바이러스 프로파일"),
        ("ips_sensors", generate_ips_sensor, "IPS 센서"),
        ("webfilter_profiles", generate_webfilter_profile, "웹 필터 프로파일"),
        ("address_objects", generate_address_object_config, "방화벽 주소 객체"),
        ("address_groups", generate_address_group_config, "방화벽 주소 그룹"),
        ("vips", generate_vip_config, "Virtual IP"),
        ("ippools", generate_ippool_config, "IP Pool"),
        ("dhcp_servers", generate_dhcp_config, "DHCP 서버"),
        ("appctrl_profiles", generate_appctrl_config, "애플리케이션 컨트롤"),
        ("services", generate_service_config, "서비스 객체"),
        ("service_groups", generate_service_group_config, "서비스 그룹"),
        ("admins", generate_admin_config, "관리자 계정"),
        ("bgp", generate_bgp_config, "BGP 라우팅"),
        ("ospf", generate_ospf_config, "OSPF 라우팅"),
        ("appctrl_profiles_list", generate_appctrl_config, "애플리케이션 컨트롤"),
        ("traffic_shaping", generate_traffic_shaping_config, "트래픽 쉐이핑"),
    ]
    parts = []
    for key, fn, title in section_map:
        if data.get(key):
            if fn is None:
                # 버전별 렌더러를 사용하는 섹션
                key_map = {"ipsec_tunnels": "ipsec", "interfaces": "interface"}
                section_key = key_map.get(key, key)
                cfg = render_config(section_key, data[key], version)
            else:
                cfg = fn(data[key])
            if cfg:
                parts.append(f"! ========== {title} ==========\n{cfg}\n")
    if data.get("ha") and data["ha"].get("mode"):
        cfg = generate_ha_config(data["ha"])
        if cfg:
            parts.append(f"! ========== HA 설정 ==========\n{cfg}\n")
    if data.get("system"):
        cfg = generate_system_config(data["system"])
        if cfg:
            parts.append(f"! ========== 시스템 기본 설정 ==========\n{cfg}\n")
    if data.get("sdwan") and data["sdwan"].get("members"):
        cfg = generate_sdwan_config(data["sdwan"])
        if cfg:
            parts.append(f"! ========== SD-WAN ==========\n{cfg}\n")
    if data.get("sslvpn") and data["sslvpn"].get("source_interface"):
        cfg = generate_sslvpn_config(data["sslvpn"])
        if cfg:
            parts.append(f"! ========== SSL-VPN ==========\n{cfg}\n")
    if not parts:
        return jsonify({"error": "생성할 설정 항목이 없습니다."}), 400
    return jsonify({"config": "\n".join(parts)})


@app.route("/api/presets", methods=["GET"])
def api_list_presets():
    return jsonify({"presets": list_presets()})


@app.route("/api/presets/<name>", methods=["GET"])
def api_get_preset(name):
    try:
        data = load_preset(name)
        return jsonify(data)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except FileNotFoundError:
        return jsonify({"error": f"프리셋 '{name}' 을(를) 찾을 수 없습니다."}), 404


@app.route("/api/presets/<name>", methods=["POST"])
def api_save_preset(name):
    payload = request.get_json()
    if payload is None:
        return jsonify({"error": "No data provided"}), 400
    try:
        save_preset(name, payload, overwrite=False)
        return jsonify({"saved": name}), 201
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except FileExistsError:
        return jsonify({"exists": True, "name": name}), 409


@app.route("/api/presets/<name>/overwrite", methods=["POST"])
def api_overwrite_preset(name):
    payload = request.get_json()
    if payload is None:
        return jsonify({"error": "No data provided"}), 400
    try:
        save_preset(name, payload, overwrite=True)
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    return jsonify({"saved": name}), 200


@app.route("/api/presets/<name>", methods=["DELETE"])
def api_delete_preset(name):
    try:
        delete_preset(name)
        return jsonify({"deleted": name}), 200
    except ValueError as e:
        return jsonify({"error": str(e)}), 400
    except FileNotFoundError:
        return jsonify({"error": f"프리셋 '{name}' 을(를) 찾을 수 없습니다."}), 404


@app.route("/api/diff", methods=["POST"])
def api_diff():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
    config_a = data.get("config_a", "")
    config_b = data.get("config_b", "")
    lines_a = config_a.splitlines()
    lines_b = config_b.splitlines()
    diff_lines = list(difflib.unified_diff(lines_a, lines_b, lineterm=""))
    truncated = False
    if len(diff_lines) > 1000:
        diff_lines = diff_lines[:500]
        truncated = True
    return jsonify({"diff": diff_lines, "truncated": truncated})


@app.route("/api/download", methods=["POST"])
def download():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400
    return Response(
        data.get("config", ""),
        mimetype="text/plain",
        headers={"Content-Disposition": 'attachment; filename="fortinet_config.conf"'},
    )


if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
