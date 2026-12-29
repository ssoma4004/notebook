/**
 * presets.js — 프리셋 저장/불러오기/삭제 UI 로직
 *
 * 의존: app.js 의 collect* 함수, Bootstrap 5 모달 컴포넌트
 */

/** /api/presets 목록을 가져와 #preset-list <select> 를 갱신한다. */
async function loadPresetList() {
  try {
    const r = await fetch("/api/presets");
    const d = await r.json();
    const sel = document.getElementById("preset-list");
    // innerHTML 대신 createElement 사용 — HTML injection 방지
    sel.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = "-- 선택 --";
    sel.appendChild(defaultOpt);
    (d.presets || []).forEach(n => {
      const opt = document.createElement("option");
      opt.value = n;
      opt.textContent = n;
      sel.appendChild(opt);
    });
  } catch (e) {
    console.error("프리셋 목록 로드 오류:", e);
  }
}

/**
 * 현재 폼 내용을 프리셋으로 저장한다.
 * 같은 이름이 존재하면 덮어쓰기 확인 모달을 표시한다.
 */
async function savePreset() {
  const nameInput = document.getElementById("preset-name");
  const name = (nameInput?.value || "").trim();
  if (!name) { alert("프리셋 이름을 입력해 주세요."); return; }

  const payload = collectAll();

  const r = await fetch(`/api/presets/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (r.status === 201) {
    showToast(`프리셋 '${name}' 저장 완료`);
    await loadPresetList();
    document.getElementById("preset-list").value = name;
    return;
  }

  if (r.status === 409) {
    // 덮어쓰기 확인
    const confirmModal = document.getElementById("preset-overwrite-modal");
    if (confirmModal) {
      document.getElementById("overwrite-preset-name").textContent = name;
      document.getElementById("confirm-overwrite-btn").onclick = async () => {
        bootstrap.Modal.getInstance(confirmModal).hide();
        await _doOverwrite(name, payload);
      };
      new bootstrap.Modal(confirmModal).show();
    } else {
      // 모달이 없을 경우 간단한 confirm 대화상자 사용
      if (confirm(`프리셋 '${name}' 이(가) 이미 존재합니다. 덮어쓰시겠습니까?`)) {
        await _doOverwrite(name, payload);
      }
    }
    return;
  }

  alert("저장 오류: " + r.status);
}

async function _doOverwrite(name, payload) {
  const r = await fetch(`/api/presets/${encodeURIComponent(name)}/overwrite`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (r.ok) {
    showToast(`프리셋 '${name}' 덮어쓰기 완료`);
    await loadPresetList();
    document.getElementById("preset-list").value = name;
  } else {
    alert("덮어쓰기 오류: " + r.status);
  }
}

/**
 * 선택된 프리셋을 불러와 폼에 채운다.
 * @param {string} [name] — 없으면 #preset-list 의 현재 선택값을 사용
 */
async function loadPreset(name) {
  const sel = document.getElementById("preset-list");
  const targetName = name || sel?.value;
  if (!targetName) { alert("불러올 프리셋을 선택해 주세요."); return; }

  const r = await fetch(`/api/presets/${encodeURIComponent(targetName)}`);
  if (!r.ok) { alert(`프리셋 '${targetName}' 로드 실패`); return; }

  const d = await r.json();
  applyPreset(d);
  showToast(`프리셋 '${targetName}' 불러오기 완료`);
}

/**
 * 선택된 프리셋을 삭제한다.
 */
async function deletePreset(name) {
  const sel = document.getElementById("preset-list");
  const targetName = name || sel?.value;
  if (!targetName) { alert("삭제할 프리셋을 선택해 주세요."); return; }
  if (!confirm(`프리셋 '${targetName}' 을(를) 삭제하시겠습니까?`)) return;

  const r = await fetch(`/api/presets/${encodeURIComponent(targetName)}`, { method: "DELETE" });
  if (r.ok) {
    showToast(`프리셋 '${targetName}' 삭제 완료`);
    await loadPresetList();
  } else {
    alert("삭제 오류: " + r.status);
  }
}

/** 현재 폼 전체를 직렬화하여 반환 (app.js 의 collect 함수 활용). */
function collectAll() {
  return {
    interfaces: collectIfaces(),
    policies: collectPolicies(),
    ipsec_tunnels: collectIpsec(),
    sslvpn: collectSslvpn(),
    static_routes: collectRoutes(),
    av_profiles: collectAv(),
    ips_sensors: collectIps(),
    webfilter_profiles: collectWf(),
    services: collectSvc(),
    service_groups: collectSvcGrp(),
    ha: collectHa(),
    admins: collectAdmins(),
    version: document.getElementById("forti-version")?.value || "7.2",
  };
}

/**
 * 불러온 프리셋 데이터를 폼에 적용한다.
 * 간단한 구현: 기존 카드를 모두 제거하고 각 collect 역함수로 다시 추가한다.
 */
function applyPreset(d) {
  // 버전 선택
  if (d.version) {
    const vSel = document.getElementById("forti-version");
    if (vSel) vSel.value = d.version;
  }

  // 각 목록 초기화 후 재구성
  _clearList("iface-list");
  (d.interfaces || []).forEach(ifc => {
    addIface();
    const id = C.iface;
    _setVal(`if-name-${id}`, ifc.name);
    _setVal(`if-type-${id}`, ifc.type);
    toggleVlan(id);
    _setVal(`if-role-${id}`, ifc.role);
    _setVal(`if-mode-${id}`, ifc.mode);
    _setVal(`if-ip-${id}`, ifc.ip);
    _setVal(`if-mask-${id}`, ifc.mask);
    _setVal(`if-vlanid-${id}`, ifc.vlanid);
    _setVal(`if-parent-${id}`, ifc.parent);
    _setVal(`if-alias-${id}`, ifc.alias);
    ["ping","https","ssh","http","telnet","snmp"].forEach(a => {
      const cb = document.getElementById(`if-aa-${a}-${id}`);
      if (cb) cb.checked = (ifc.allowaccess || []).includes(a);
    });
  });

  _clearList("policy-list");
  (d.policies || []).forEach(pol => {
    addPolicy();
    const id = C.pol;
    _setVal(`pl-name-${id}`, pol.name);
    _setVal(`pl-act-${id}`, pol.action);
    _setVal(`pl-log-${id}`, pol.logtraffic);
    _setVal(`pl-si-${id}`, pol.srcintf);
    _setVal(`pl-di-${id}`, pol.dstintf);
    _setVal(`pl-sa-${id}`, (pol.srcaddr||[]).join(", "));
    _setVal(`pl-da-${id}`, (pol.dstaddr||[]).join(", "));
    _setVal(`pl-svc-${id}`, (pol.service||[]).join(", "));
    const natCb = document.getElementById(`pl-nat-${id}`);
    if (natCb) natCb.checked = !!pol.nat;
    _setVal(`pl-av-${id}`, pol.av_profile);
    _setVal(`pl-ips-${id}`, pol.ips_sensor);
    _setVal(`pl-wf-${id}`, pol.webfilter_profile);
  });

  _clearList("ipsec-list");
  (d.ipsec_tunnels || []).forEach(t => {
    addIpsec();
    const id = C.ipsec;
    _setVal(`ip-name-${id}`, t.name);
    _setVal(`ip-intf-${id}`, t.interface);
    _setVal(`ip-remote-${id}`, t.remote_gw);
    _setVal(`ip-ike-${id}`, t.ike_version);
    _setVal(`ip-p1-${id}`, t.proposal);
    _setVal(`ip-dh-${id}`, t.dhgrp);
    _setVal(`ip-auth-${id}`, t.auth_method);
    _setVal(`ip-psk-${id}`, t.psk);
    _setVal(`ip-p2-${id}`, t.phase2_proposal);
    _setVal(`ip-src-${id}`, t.src_subnet);
    _setVal(`ip-sm-${id}`, t.src_mask);
    _setVal(`ip-dst-${id}`, t.dst_subnet);
    _setVal(`ip-dm-${id}`, t.dst_mask);
  });

  // SSL-VPN (단일 객체)
  if (d.sslvpn) {
    _setVal("ssl-intf", d.sslvpn.source_interface);
    _setVal("ssl-port", d.sslvpn.port);
    _setVal("ssl-cert", d.sslvpn.servercert);
    _setVal("ssl-pool", d.sslvpn.tunnel_ip_pools);
    _setVal("ssl-dns1", d.sslvpn.dns_server1);
    _setVal("ssl-dns2", d.sslvpn.dns_server2);
    _setVal("ssl-portal", d.sslvpn.portal_name);
    _setVal("ssl-split", d.sslvpn.split_tunneling);
    _setVal("ssl-idle", d.sslvpn.idle_timeout);
  }

  _clearList("route-list");
  (d.static_routes || []).forEach(rt => {
    addRoute();
    const id = C.rt;
    _setVal(`rt-dst-${id}`, rt.dst);
    _setVal(`rt-mask-${id}`, rt.dst_mask);
    _setVal(`rt-gw-${id}`, rt.gateway);
    _setVal(`rt-dev-${id}`, rt.device);
    _setVal(`rt-dist-${id}`, rt.distance);
    _setVal(`rt-cmt-${id}`, rt.comment);
  });

  _clearList("av-list");
  (d.av_profiles || []).forEach(av => {
    addAv();
    const id = C.av;
    _setVal(`av-name-${id}`, av.name);
    _setVal(`av-cmt-${id}`, av.comment);
    ["http","ftp","imap","pop3","smtp","mapi"].forEach(pr => {
      const cb = document.getElementById(`av-${pr}-${id}`);
      if (cb) cb.checked = av[`scan_${pr}`] !== false;
    });
  });

  _clearList("ips-list");
  (d.ips_sensors || []).forEach(ips => {
    addIps();
    const id = C.ips;
    _setVal(`is-name-${id}`, ips.name);
    _setVal(`is-cmt-${id}`, ips.comment);
    if (ips.entries && ips.entries[0]) _setVal(`is-sev-${id}`, ips.entries[0].severity);
    _setVal(`is-url-${id}`, ips.block_malicious_url);
  });

  _clearList("wf-list");
  (d.webfilter_profiles || []).forEach(wf => {
    addWf();
    const id = C.wf;
    _setVal(`wf-name-${id}`, wf.name);
    _setVal(`wf-safe-${id}`, wf.safe_search);
    _setVal(`wf-log-${id}`, wf.log_all_url);
    ["adult","gambling","hacking","malware","phishing","p2p","social_media","streaming"].forEach(k => {
      const cb = document.getElementById(`wf-${k}-${id}`);
      if (cb) cb.checked = (wf.blocked_categories || []).includes(k);
    });
  });

  _clearList("svc-list");
  (d.services || []).forEach(svc => {
    addSvc();
    const id = C.svc;
    _setVal(`sv-name-${id}`, svc.name);
    _setVal(`sv-proto-${id}`, svc.protocol);
    _setVal(`sv-cmt-${id}`, svc.comment);
    _setVal(`sv-tcp-${id}`, svc.tcp_portrange);
    _setVal(`sv-udp-${id}`, svc.udp_portrange);
  });

  _clearList("svcgrp-list");
  (d.service_groups || []).forEach(sg => {
    addSvcGrp();
    const id = C.svcgrp;
    _setVal(`sg-name-${id}`, sg.name);
    _setVal(`sg-mem-${id}`, (sg.members || []).join(", "));
    _setVal(`sg-cmt-${id}`, sg.comment);
  });

  // HA (단일 객체)
  if (d.ha) {
    _setVal("ha-mode", d.ha.mode);
    _setVal("ha-gid", d.ha.group_id);
    _setVal("ha-gname", d.ha.group_name);
    _setVal("ha-pw", d.ha.password);
    _setVal("ha-prio", d.ha.priority);
    _setVal("ha-hbdev", d.ha.hbdev);
    _setVal("ha-mon", (d.ha.monitor || []).join(", "));
    _setVal("ha-sess", d.ha.session_sync);
  }

  _clearList("admin-list");
  (d.admins || []).forEach(adm => {
    addAdmin();
    const id = C.admin;
    _setVal(`ad-name-${id}`, adm.name);
    _setVal(`ad-pw-${id}`, adm.password);
    _setVal(`ad-prof-${id}`, adm.profile);
    _setVal(`ad-hosts-${id}`, (adm.trusted_hosts || []).join(", "));
  });
}

// --- 헬퍼 ---

function _clearList(containerId) {
  const el = document.getElementById(containerId);
  if (el) el.innerHTML = "";
}

function _setVal(id, val) {
  const el = document.getElementById(id);
  if (el && val !== undefined && val !== null) el.value = val;
}

/**
 * Bootstrap Toast 알림을 표시한다.
 * @param {string} msg   — 표시할 메시지 (textContent 사용으로 XSS 방지)
 * @param {string} type  — "success"(초록), "warning"(노랑), "danger"(빨강), "info"(파랑)
 *                         "error" 는 "danger" 로 매핑
 */
function showToast(msg, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) { console.log("[toast]", msg); return; }

  // "error" → "danger" 매핑
  const bgType = type === "error" ? "danger" : type;

  const toastEl = document.createElement("div");
  toastEl.className = `toast align-items-center text-bg-${bgType} border-0 mb-2`;
  toastEl.setAttribute("role", "alert");
  toastEl.setAttribute("aria-live", "assertive");
  toastEl.setAttribute("aria-atomic", "true");

  const flex = document.createElement("div");
  flex.className = "d-flex";

  const body = document.createElement("div");
  body.className = "toast-body";
  body.textContent = msg;  // innerHTML 미사용 — XSS 방지

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-close btn-close-white me-2 m-auto";
  btn.setAttribute("data-bs-dismiss", "toast");
  btn.setAttribute("aria-label", "닫기");

  flex.appendChild(body);
  flex.appendChild(btn);
  toastEl.appendChild(flex);
  container.appendChild(toastEl);

  const toast = new bootstrap.Toast(toastEl, { delay: 3000 });
  toast.show();
  toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
}

// 페이지 로드 시 프리셋 목록 초기화
document.addEventListener("DOMContentLoaded", loadPresetList);
