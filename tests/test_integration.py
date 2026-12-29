"""Integration tests for the Fortinet config generator Flask app."""
import json
import pytest
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "fortinet_config_generator"))

from app import app as flask_app


@pytest.fixture
def client():
    flask_app.config["TESTING"] = True
    with flask_app.test_client() as c:
        yield c


# --- /api/generate 엔드포인트 ---

def test_generate_interface_returns_200(client):
    """인터페이스 설정 생성 → 200 반환 및 'config system interface' 포함."""
    r = client.post(
        "/api/generate",
        json={
            "interfaces": [{"name": "port1", "ip": "10.0.0.1", "mask": "255.255.255.0"}],
            "version": "7.2",
        },
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert "config" in data
    assert "config system interface" in data["config"]


def test_generate_firewall_policy_returns_200(client):
    """방화벽 정책 생성 → 200 반환 및 'config firewall policy' 포함."""
    r = client.post(
        "/api/generate",
        json={
            "policies": [
                {
                    "policyid": "1",
                    "srcintf": "port1",
                    "dstintf": "port2",
                    "srcaddr": "all",
                    "dstaddr": "all",
                    "action": "accept",
                    "schedule": "always",
                    "service": "ALL",
                }
            ],
            "version": "7.2",
        },
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert "config" in data
    assert "config firewall policy" in data["config"]


def test_generate_bad_ip_returns_400(client):
    """유효하지 않은 IP 주소 → 400 반환."""
    r = client.post(
        "/api/generate",
        json={
            "interfaces": [{"name": "port1", "ip": "999.999.999.999", "mask": "255.255.255.0"}],
            "version": "7.2",
        },
    )
    assert r.status_code == 400


def test_generate_no_data_returns_400(client):
    """빈 페이로드 → 400 반환."""
    r = client.post("/api/generate", json={})
    assert r.status_code == 400


def test_generate_version_64_no_ike_version(client):
    """FortiOS 6.4: ipsec 컨피그에 ike-version 없음."""
    r = client.post(
        "/api/generate",
        json={
            "ipsec_tunnels": [
                {
                    "name": "vpn-test",
                    "interface": "wan1",
                    "remote_gw": "1.2.3.4",
                    "proposal": "aes256-sha256",
                }
            ],
            "version": "6.4",
        },
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert "ike-version" not in data["config"]


def test_generate_version_70_has_ike_version(client):
    """FortiOS 7.0: ipsec 컨피그에 ike-version 포함."""
    r = client.post(
        "/api/generate",
        json={
            "ipsec_tunnels": [
                {
                    "name": "vpn-test",
                    "interface": "wan1",
                    "remote_gw": "1.2.3.4",
                    "proposal": "aes256-sha256",
                }
            ],
            "version": "7.0",
        },
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert "ike-version" in data["config"]


# --- 프리셋 CRUD 플로우 ---

def test_preset_save_list_load_delete(client):
    """프리셋 저장 → 목록 조회 → 불러오기 → 삭제 전체 플로우."""
    preset_name = "_integration_test_preset"
    payload = {
        "interfaces": [{"name": "port1", "ip": "1.2.3.4", "mask": "255.255.255.0"}]
    }

    # 사전 클린업 (이전 실행 잔존 파일 제거)
    client.delete(f"/api/presets/{preset_name}")

    # 저장
    r = client.post(f"/api/presets/{preset_name}", json=payload)
    assert r.status_code == 201

    # 덮어쓰기
    r = client.post(f"/api/presets/{preset_name}/overwrite", json=payload)
    assert r.status_code == 200

    # 목록 조회
    r = client.get("/api/presets")
    assert r.status_code == 200
    names = json.loads(r.data)["presets"]
    assert preset_name in names

    # 불러오기
    r = client.get(f"/api/presets/{preset_name}")
    assert r.status_code == 200
    loaded = json.loads(r.data)
    assert loaded["interfaces"][0]["name"] == "port1"

    # 삭제
    r = client.delete(f"/api/presets/{preset_name}")
    assert r.status_code == 200

    # 삭제 후 조회 → 404
    r = client.get(f"/api/presets/{preset_name}")
    assert r.status_code == 404


def test_preset_save_duplicate_returns_409(client):
    """같은 이름으로 두 번 저장 → 두 번째는 409 반환."""
    preset_name = "_integration_dup_preset"
    payload = {"interfaces": [{"name": "port1", "ip": "1.2.3.4", "mask": "255.255.255.0"}]}

    client.post(f"/api/presets/{preset_name}", json=payload)
    r = client.post(f"/api/presets/{preset_name}", json=payload)
    assert r.status_code == 409
    assert json.loads(r.data)["exists"] is True

    # 정리
    r_cleanup = client.delete(f"/api/presets/{preset_name}")
    assert r_cleanup.status_code in (200, 404)


def test_preset_load_missing_returns_404(client):
    """존재하지 않는 프리셋 조회 → 404."""
    r = client.get("/api/presets/_no_such_preset_xyz")
    assert r.status_code == 404


# --- /api/diff 엔드포인트 ---

def test_diff_endpoint_returns_200(client):
    """/api/diff: 두 컨피그 비교 → 200 반환 및 diff 필드 포함."""
    r = client.post(
        "/api/diff",
        json={"config_a": "line1\nline2", "config_b": "line1\nline3"},
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert "diff" in data
    diff_text = "\n".join(data["diff"])
    assert "-line2" in diff_text or "+line3" in diff_text


def test_diff_endpoint_no_change(client):
    """/api/diff: 동일한 컨피그 → 빈 diff 반환."""
    r = client.post(
        "/api/diff",
        json={"config_a": "line1\nline2", "config_b": "line1\nline2"},
    )
    assert r.status_code == 200
    data = json.loads(r.data)
    assert data["diff"] == []


def test_diff_endpoint_empty_payload_returns_400(client):
    """/api/diff: 빈 페이로드 → 400 반환."""
    r = client.post("/api/diff", data="", content_type="application/json")
    assert r.status_code == 400
