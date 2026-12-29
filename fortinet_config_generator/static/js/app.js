let C = {iface:0, pol:0, ipsec:0, rt:0, av:0, ips:0, wf:0, svc:0, svcgrp:0, admin:0, addr:0, addrgrp:0, dhcp:0, sdwan:0, vip:0, ippool:0, bgpn:0, bgpnet:0, ospfa:0, ospfnet:0, ac:0, shaper:0, shaperp:0};
const $= id => document.getElementById(id);
const vals = id => $( id)?.value || "";

function card(containerId, cid, titleHtml, bodyHtml) {
  const html = `<div class="card item-card" id="${cid}">
    <div class="card-header">${titleHtml}<button class="rm-btn" onclick="$('${cid}').remove()"><i class="bi bi-x-circle"></i></button></div>
    <div class="card-body p-2">${bodyHtml}</div></div>`;
  $(containerId).insertAdjacentHTML("beforeend", html);
}

function addIface() {
  const id = ++C.iface;
  card("iface-list", `iface-${id}`,
    `<span><i class="bi bi-hdd-network me-1"></i>인터페이스<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="if-name-${id}" placeholder="port1"></div>
      <div class="col-4"><label class="form-label">타입</label>
        <select class="form-select form-select-sm" id="if-type-${id}" onchange="toggleVlan(${id})">
          <option value="physical">Physical</option><option value="vlan">VLAN</option>
          <option value="loopback">Loopback</option><option value="aggregate">Aggregate</option>
        </select></div>
      <div class="col-4"><label class="form-label">역할</label>
        <select class="form-select form-select-sm" id="if-role-${id}">
          <option value="lan">LAN</option><option value="wan">WAN</option><option value="dmz">DMZ</option>
        </select></div>
      <div class="col-4"><label class="form-label">모드</label>
        <select class="form-select form-select-sm" id="if-mode-${id}">
          <option value="static">Static</option><option value="dhcp">DHCP</option><option value="pppoe">PPPoE</option>
        </select></div>
      <div class="col-5"><label class="form-label">IP 주소</label><input class="form-control form-control-sm" id="if-ip-${id}" placeholder="192.168.1.1"></div>
      <div class="col-3"><label class="form-label">서브넷 마스크</label><input class="form-control form-control-sm" id="if-mask-${id}" value="255.255.255.0"></div>
      <div class="vf-${id} col-3 d-none"><label class="form-label">VLAN ID</label><input class="form-control form-control-sm" id="if-vlanid-${id}" placeholder="10"></div>
      <div class="vf-${id} col-3 d-none"><label class="form-label">부모 인터페이스</label><input class="form-control form-control-sm" id="if-parent-${id}" placeholder="port2"></div>
      <div class="col-7"><label class="form-label">허용 접근</label>
        <div class="check-group">${["ping","https","ssh","http","telnet","snmp"].map(a=>`<div class="form-check form-check-inline"><input class="form-check-input" type="checkbox" id="if-aa-${a}-${id}" checked><label class="form-check-label" for="if-aa-${a}-${id}">${a}</label></div>`).join("")}</div>
      </div>
      <div class="col-5"><label class="form-label">별칭(alias)</label><input class="form-control form-control-sm" id="if-alias-${id}" placeholder="LAN Interface"></div>
    </div>`);
}
function toggleVlan(id) {
  const v = $(`if-type-${id}`).value === "vlan";
  document.querySelectorAll(`.vf-${id}`).forEach(el => el.classList.toggle("d-none", !v));
}
function collectIfaces() {
  return [...document.querySelectorAll("[id^='if-name-']")].map(el => {
    const id = el.id.split("-").pop();
    const aa = ["ping","https","ssh","http","telnet","snmp"].filter(a => $(`if-aa-${a}-${id}`)?.checked);
    return { name: el.value, type: vals(`if-type-${id}`), role: vals(`if-role-${id}`),
      mode: vals(`if-mode-${id}`), ip: vals(`if-ip-${id}`), mask: vals(`if-mask-${id}`) || "255.255.255.0",
      vlanid: vals(`if-vlanid-${id}`), parent: vals(`if-parent-${id}`),
      allowaccess: aa, alias: vals(`if-alias-${id}`) };
  }).filter(i => i.name);
}

function addPolicy() {
  const id = ++C.pol;
  card("policy-list", `pol-${id}`,
    `<span><i class="bi bi-shield me-1"></i>정책<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">정책 이름</label><input class="form-control form-control-sm" id="pl-name-${id}" placeholder="LAN-to-WAN"></div>
      <div class="col-3"><label class="form-label">액션</label>
        <select class="form-select form-select-sm" id="pl-act-${id}"><option value="accept">Accept</option><option value="deny">Deny</option></select></div>
      <div class="col-4"><label class="form-label">로그</label>
        <select class="form-select form-select-sm" id="pl-log-${id}"><option value="utm">UTM</option><option value="all">All</option><option value="disable">Disable</option></select></div>
      <div class="col-3"><label class="form-label">소스 인터페이스</label><input class="form-control form-control-sm" id="pl-si-${id}" placeholder="port1"></div>
      <div class="col-3"><label class="form-label">목적지 인터페이스</label><input class="form-control form-control-sm" id="pl-di-${id}" placeholder="wan1"></div>
      <div class="col-3"><label class="form-label">소스 주소</label><input class="form-control form-control-sm" id="pl-sa-${id}" value="all"></div>
      <div class="col-3"><label class="form-label">목적지 주소</label><input class="form-control form-control-sm" id="pl-da-${id}" value="all"></div>
      <div class="col-5"><label class="form-label">서비스 (쉼표 구분)</label><input class="form-control form-control-sm" id="pl-svc-${id}" value="ALL"></div>
      <div class="col-3 d-flex align-items-end"><div class="form-check"><input class="form-check-input" type="checkbox" id="pl-nat-${id}"><label class="form-check-label" for="pl-nat-${id}">NAT</label></div></div>
      <div class="col-4"><label class="form-label">AV 프로파일</label><input class="form-control form-control-sm" id="pl-av-${id}" placeholder="default"></div>
      <div class="col-4"><label class="form-label">IPS 센서</label><input class="form-control form-control-sm" id="pl-ips-${id}" placeholder="default"></div>
      <div class="col-4"><label class="form-label">웹 필터</label><input class="form-control form-control-sm" id="pl-wf-${id}" placeholder="default"></div>
    </div>`);
}
function collectPolicies() {
  return [...document.querySelectorAll("[id^='pl-name-']")].map((el, i) => {
    const id = el.id.split("-").pop();
    return { id: i+1, name: el.value,
      srcintf: vals(`pl-si-${id}`) || "any", dstintf: vals(`pl-di-${id}`) || "any",
      srcaddr: (vals(`pl-sa-${id}`) || "all").split(",").map(s=>s.trim()),
      dstaddr: (vals(`pl-da-${id}`) || "all").split(",").map(s=>s.trim()),
      service: (vals(`pl-svc-${id}`) || "ALL").split(",").map(s=>s.trim()),
      action: vals(`pl-act-${id}`) || "accept",
      nat: $(`pl-nat-${id}`)?.checked || false,
      logtraffic: vals(`pl-log-${id}`) || "utm",
      av_profile: vals(`pl-av-${id}`), ips_sensor: vals(`pl-ips-${id}`), webfilter_profile: vals(`pl-wf-${id}`) };
  }).filter(p => p.name);
}

function addIpsec() {
  const id = ++C.ipsec;
  card("ipsec-list", `ipc-${id}`,
    `<span><i class="bi bi-lock me-1"></i>IPsec 터널<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">터널 이름</label><input class="form-control form-control-sm" id="ip-name-${id}" placeholder="vpn-to-HQ"></div>
      <div class="col-4"><label class="form-label">외부 인터페이스</label><input class="form-control form-control-sm" id="ip-intf-${id}" value="wan1"></div>
      <div class="col-4"><label class="form-label">원격 게이트웨이 IP</label><input class="form-control form-control-sm" id="ip-remote-${id}" placeholder="1.2.3.4"></div>
      <div class="col-3"><label class="form-label">IKE 버전</label>
        <select class="form-select form-select-sm" id="ip-ike-${id}"><option value="2">IKEv2</option><option value="1">IKEv1</option></select></div>
      <div class="col-3"><label class="form-label">Phase1 암호화</label>
        <select class="form-select form-select-sm" id="ip-p1-${id}"><option value="aes256-sha256">AES256-SHA256</option><option value="aes128-sha256">AES128-SHA256</option></select></div>
      <div class="col-3"><label class="form-label">DH 그룹</label>
        <select class="form-select form-select-sm" id="ip-dh-${id}"><option value="14">DH14</option><option value="19">DH19</option><option value="20">DH20</option></select></div>
      <div class="col-3"><label class="form-label">인증</label>
        <select class="form-select form-select-sm" id="ip-auth-${id}"><option value="psk">PSK</option><option value="cert">Certificate</option></select></div>
      <div class="col-6"><label class="form-label">Pre-Shared Key</label><input class="form-control form-control-sm" id="ip-psk-${id}" placeholder="패스워드"></div>
      <div class="col-6"><label class="form-label">Phase2 암호화</label>
        <select class="form-select form-select-sm" id="ip-p2-${id}"><option value="aes256-sha256">AES256-SHA256</option><option value="aes128-sha256">AES128-SHA256</option></select></div>
      <div class="col-3"><label class="form-label">로컬 서브넷</label><input class="form-control form-control-sm" id="ip-src-${id}" placeholder="192.168.1.0"></div>
      <div class="col-3"><label class="form-label">로컬 마스크</label><input class="form-control form-control-sm" id="ip-sm-${id}" value="255.255.255.0"></div>
      <div class="col-3"><label class="form-label">원격 서브넷</label><input class="form-control form-control-sm" id="ip-dst-${id}" placeholder="10.0.0.0"></div>
      <div class="col-3"><label class="form-label">원격 마스크</label><input class="form-control form-control-sm" id="ip-dm-${id}" value="255.255.255.0"></div>
    </div>`);
}
function collectIpsec() {
  return [...document.querySelectorAll("[id^='ip-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, interface: vals(`ip-intf-${id}`) || "wan1",
      remote_gw: vals(`ip-remote-${id}`), ike_version: vals(`ip-ike-${id}`) || "2",
      proposal: vals(`ip-p1-${id}`) || "aes256-sha256", dhgrp: vals(`ip-dh-${id}`) || "14",
      auth_method: vals(`ip-auth-${id}`) || "psk", psk: vals(`ip-psk-${id}`),
      phase2_proposal: vals(`ip-p2-${id}`) || "aes256-sha256",
      src_subnet: vals(`ip-src-${id}`), src_mask: vals(`ip-sm-${id}`) || "255.255.255.0",
      dst_subnet: vals(`ip-dst-${id}`), dst_mask: vals(`ip-dm-${id}`) || "255.255.255.0" };
  }).filter(t => t.name);
}

function collectSslvpn() {
  const intf = vals("ssl-intf");
  if (!intf) return null;
  return { source_interface: intf, port: vals("ssl-port") || "443",
    servercert: vals("ssl-cert") || "Fortinet_Factory",
    tunnel_ip_pools: vals("ssl-pool") || "SSLVPN_TUNNEL_ADDR1",
    dns_server1: vals("ssl-dns1"), dns_server2: vals("ssl-dns2"),
    portal_name: vals("ssl-portal") || "full-access",
    split_tunneling: vals("ssl-split") || "disable",
    idle_timeout: vals("ssl-idle") || "300" };
}

function addRoute() {
  const id = ++C.rt;
  card("route-list", `rt-${id}`,
    `<span><i class="bi bi-diagram-3 me-1"></i>라우트<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-3"><label class="form-label">목적지 네트워크</label><input class="form-control form-control-sm" id="rt-dst-${id}" value="0.0.0.0"></div>
      <div class="col-3"><label class="form-label">서브넷 마스크</label><input class="form-control form-control-sm" id="rt-mask-${id}" value="0.0.0.0"></div>
      <div class="col-3"><label class="form-label">게이트웨이</label><input class="form-control form-control-sm" id="rt-gw-${id}" placeholder="10.0.0.1"></div>
      <div class="col-3"><label class="form-label">인터페이스</label><input class="form-control form-control-sm" id="rt-dev-${id}" placeholder="wan1"></div>
      <div class="col-3"><label class="form-label">AD Distance</label><input class="form-control form-control-sm" id="rt-dist-${id}" value="10"></div>
      <div class="col-9"><label class="form-label">설명</label><input class="form-control form-control-sm" id="rt-cmt-${id}" placeholder="기본 게이트웨이"></div>
    </div>`);
}
function collectRoutes() {
  return [...document.querySelectorAll("[id^='rt-dst-']")].map((el, i) => {
    const id = el.id.split("-").pop();
    return { id: i+1, dst: el.value || "0.0.0.0", dst_mask: vals(`rt-mask-${id}`) || "0.0.0.0",
      gateway: vals(`rt-gw-${id}`), device: vals(`rt-dev-${id}`),
      distance: vals(`rt-dist-${id}`) || "10", comment: vals(`rt-cmt-${id}`) };
  });
}

function addAv() {
  const id = ++C.av;
  card("av-list", `av-${id}`,
    `<span><i class="bi bi-virus me-1"></i>AV 프로파일<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-6"><label class="form-label">프로파일 이름</label><input class="form-control form-control-sm" id="av-name-${id}" placeholder="custom-av"></div>
      <div class="col-6"><label class="form-label">설명</label><input class="form-control form-control-sm" id="av-cmt-${id}"></div>
      <div class="col-12"><label class="form-label">스캔 프로토콜</label>
        <div class="check-group">${["http","ftp","imap","pop3","smtp","mapi"].map(p=>`<div class="form-check form-check-inline"><input class="form-check-input" type="checkbox" id="av-${p}-${id}" checked><label class="form-check-label" for="av-${p}-${id}">${p.toUpperCase()}</label></div>`).join("")}</div>
      </div>
    </div>`);
}
function collectAv() {
  return [...document.querySelectorAll("[id^='av-name-']")].map(el => {
    const id = el.id.split("-").pop();
    const p = { name: el.value, comment: vals(`av-cmt-${id}`) };
    ["http","ftp","imap","pop3","smtp","mapi"].forEach(pr => { p[`scan_${pr}`] = $(`av-${pr}-${id}`)?.checked ?? true; });
    return p;
  }).filter(p => p.name);
}

function addIps() {
  const id = ++C.ips;
  card("ips-list", `ips-${id}`,
    `<span><i class="bi bi-bug me-1"></i>IPS 센서<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-6"><label class="form-label">센서 이름</label><input class="form-control form-control-sm" id="is-name-${id}" placeholder="custom-ips"></div>
      <div class="col-6"><label class="form-label">설명</label><input class="form-control form-control-sm" id="is-cmt-${id}"></div>
      <div class="col-6"><label class="form-label">차단 심각도</label>
        <select class="form-select form-select-sm" id="is-sev-${id}">
          <option value="critical high">Critical + High</option>
          <option value="critical high medium">Critical + High + Medium</option>
          <option value="critical">Critical만</option>
        </select></div>
      <div class="col-6"><label class="form-label">악성 URL 차단</label>
        <select class="form-select form-select-sm" id="is-url-${id}"><option value="enable">활성화</option><option value="disable">비활성화</option></select></div>
    </div>`);
}
function collectIps() {
  return [...document.querySelectorAll("[id^='is-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, comment: vals(`is-cmt-${id}`),
      block_malicious_url: vals(`is-url-${id}`) || "enable",
      entries: [{ severity: vals(`is-sev-${id}`) || "critical high", action: "block" }] };
  }).filter(s => s.name);
}

function addWf() {
  const id = ++C.wf;
  const cats = [{k:"adult",l:"성인"},{k:"gambling",l:"도박"},{k:"hacking",l:"해킹"},{k:"malware",l:"악성코드"},
                {k:"phishing",l:"피싱"},{k:"p2p",l:"P2P"},{k:"social_media",l:"소셜미디어"},{k:"streaming",l:"스트리밍"}];
  card("wf-list", `wf-${id}`,
    `<span><i class="bi bi-globe me-1"></i>웹 필터<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">프로파일 이름</label><input class="form-control form-control-sm" id="wf-name-${id}" placeholder="custom-web"></div>
      <div class="col-3"><label class="form-label">세이프서치</label>
        <select class="form-select form-select-sm" id="wf-safe-${id}"><option value="enable">활성화</option><option value="disable">비활성화</option></select></div>
      <div class="col-4"><label class="form-label">URL 로그</label>
        <select class="form-select form-select-sm" id="wf-log-${id}"><option value="disable">비활성화</option><option value="enable">활성화</option></select></div>
      <div class="col-12"><label class="form-label">차단 카테고리</label>
        <div class="check-group">${cats.map(c=>`<div class="form-check form-check-inline"><input class="form-check-input" type="checkbox" id="wf-${c.k}-${id}" checked><label class="form-check-label" for="wf-${c.k}-${id}">${c.l}</label></div>`).join("")}</div>
      </div>
    </div>`);
}
function collectWf() {
  const catKeys = ["adult","gambling","hacking","malware","phishing","p2p","social_media","streaming"];
  return [...document.querySelectorAll("[id^='wf-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, safe_search: vals(`wf-safe-${id}`) || "enable",
      log_all_url: vals(`wf-log-${id}`) || "disable",
      blocked_categories: catKeys.filter(k => $(`wf-${k}-${id}`)?.checked) };
  }).filter(p => p.name);
}

function addSvc() {
  const id = ++C.svc;
  card("svc-list", `svc-${id}`,
    `<span><i class="bi bi-gear me-1"></i>서비스<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">서비스 이름</label><input class="form-control form-control-sm" id="sv-name-${id}" placeholder="CUSTOM-HTTP"></div>
      <div class="col-4"><label class="form-label">프로토콜</label>
        <select class="form-select form-select-sm" id="sv-proto-${id}">
          <option value="TCP/UDP/SCTP">TCP/UDP/SCTP</option><option value="TCP">TCP</option>
          <option value="UDP">UDP</option><option value="ICMP">ICMP</option>
        </select></div>
      <div class="col-4"><label class="form-label">설명</label><input class="form-control form-control-sm" id="sv-cmt-${id}"></div>
      <div class="col-6"><label class="form-label">TCP 포트 범위</label><input class="form-control form-control-sm" id="sv-tcp-${id}" placeholder="8080-8090"></div>
      <div class="col-6"><label class="form-label">UDP 포트 범위</label><input class="form-control form-control-sm" id="sv-udp-${id}" placeholder=""></div>
    </div>`);
}
function collectSvc() {
  return [...document.querySelectorAll("[id^='sv-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, protocol: vals(`sv-proto-${id}`) || "TCP/UDP/SCTP",
      tcp_portrange: vals(`sv-tcp-${id}`), udp_portrange: vals(`sv-udp-${id}`),
      comment: vals(`sv-cmt-${id}`) };
  }).filter(s => s.name);
}

function addSvcGrp() {
  const id = ++C.svcgrp;
  card("svcgrp-list", `svcgrp-${id}`,
    `<span><i class="bi bi-collection me-1"></i>서비스 그룹<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">그룹 이름</label><input class="form-control form-control-sm" id="sg-name-${id}" placeholder="WEB-SERVICES"></div>
      <div class="col-7"><label class="form-label">멤버 (쉼표 구분)</label><input class="form-control form-control-sm" id="sg-mem-${id}" placeholder="HTTP, HTTPS, CUSTOM-HTTP"></div>
      <div class="col-12"><label class="form-label">설명</label><input class="form-control form-control-sm" id="sg-cmt-${id}"></div>
    </div>`);
}
function collectSvcGrp() {
  return [...document.querySelectorAll("[id^='sg-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value,
      members: vals(`sg-mem-${id}`).split(",").map(s=>s.trim()).filter(Boolean),
      comment: vals(`sg-cmt-${id}`) };
  }).filter(g => g.name && g.members.length);
}

function collectHa() {
  const mode = vals("ha-mode");
  if (!mode) return null;
  return { mode,
    group_id: vals("ha-gid") || "1",
    group_name: vals("ha-gname"),
    password: vals("ha-pw"),
    priority: vals("ha-prio") || "128",
    hbdev: vals("ha-hbdev"),
    monitor: vals("ha-mon").split(",").map(s=>s.trim()).filter(Boolean),
    session_sync: vals("ha-sess") || "enable" };
}

function addAdmin() {
  const id = ++C.admin;
  card("admin-list", `adm-${id}`,
    `<span><i class="bi bi-person-lock me-1"></i>관리자<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">계정 이름</label><input class="form-control form-control-sm" id="ad-name-${id}" placeholder="admin2"></div>
      <div class="col-4"><label class="form-label">패스워드</label><input class="form-control form-control-sm" type="password" id="ad-pw-${id}"></div>
      <div class="col-4"><label class="form-label">접근 프로파일</label>
        <select class="form-select form-select-sm" id="ad-prof-${id}">
          <option value="super_admin">super_admin</option>
          <option value="prof_admin">prof_admin</option>
          <option value="read_only">read_only</option>
        </select></div>
      <div class="col-12"><label class="form-label">신뢰할 수 있는 IP (쉼표 구분)</label><input class="form-control form-control-sm" id="ad-hosts-${id}" placeholder="192.168.1.0/24, 10.0.0.1/32"></div>
    </div>`);
}
function collectAdmins() {
  return [...document.querySelectorAll("[id^='ad-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, password: vals(`ad-pw-${id}`),
      profile: vals(`ad-prof-${id}`) || "super_admin",
      trusted_hosts: vals(`ad-hosts-${id}`).split(",").map(s=>s.trim()).filter(Boolean) };
  }).filter(a => a.name);
}

async function generate() {
  if (typeof savePrevConfig === "function") savePrevConfig();
  const payload = {
    interfaces: collectIfaces(), policies: collectPolicies(),
    ipsec_tunnels: collectIpsec(), sslvpn: collectSslvpn(),
    static_routes: collectRoutes(), av_profiles: collectAv(),
    ips_sensors: collectIps(), webfilter_profiles: collectWf(),
    services: collectSvc(), service_groups: collectSvcGrp(),
    address_objects: collectAddrObj(), address_groups: collectAddrGrp(),
    dhcp_servers: collectDhcp(), system: collectSystem(), sdwan: collectSdwan(),
    ha: collectHa(), admins: collectAdmins(),
    vips: collectVips(), ippools: collectIppools(),
    bgp: collectBgp(), ospf: collectOspf(),
    appctrl_profiles_list: collectAppCtrl(), traffic_shaping: collectShaping(),
    version: document.getElementById("forti-version").value,
  };
  const out = $("output");
  out.textContent = "생성 중...";
  try {
    const r = await fetch("/api/generate", { method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(payload) });
    if (r.status === 400) {
      const d = await r.json();
      const errors = d.errors || (d.error ? [d.error] : ["알 수 없는 오류"]);
      out.textContent = "입력 오류가 있습니다. 토스트 메시지를 확인하세요.";
      errors.forEach(err => {
        if (typeof showToast === "function") showToast(err, "danger");
      });
      return;
    }
    const d = await r.json();
    if (d.error) {
      out.textContent = "오류: " + d.error;
      if (typeof showToast === "function") showToast("오류: " + d.error, "danger");
    } else {
      out.textContent = d.config;
      if (typeof showToast === "function") showToast("컨피그 생성 완료", "success");
    }
  } catch(e) {
    out.textContent = "오류: " + e.message;
    if (typeof showToast === "function") showToast("오류: " + e.message, "danger");
  }
}

// ── 주소 객체 ──
function addAddrObj() {
  const id = ++C.addr;
  card("addr-list", `addr-${id}`,
    `<span><i class="bi bi-geo me-1"></i>주소 객체<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="ao-name-${id}" placeholder="LAN-Net"></div>
      <div class="col-4"><label class="form-label">타입</label>
        <select class="form-select form-select-sm" id="ao-type-${id}" onchange="toggleAddrType(${id})">
          <option value="ipmask">IP/Mask</option>
          <option value="iprange">IP Range</option>
          <option value="fqdn">FQDN</option>
        </select></div>
      <div class="col-4"><label class="form-label">코멘트</label><input class="form-control form-control-sm" id="ao-comment-${id}" placeholder=""></div>
      <div id="ao-ipmask-${id}" class="row g-2 col-12">
        <div class="col-5"><label class="form-label">서브넷</label><input class="form-control form-control-sm" id="ao-subnet-${id}" placeholder="192.168.1.0"></div>
        <div class="col-5"><label class="form-label">마스크</label><input class="form-control form-control-sm" id="ao-mask-${id}" value="255.255.255.0"></div>
      </div>
      <div id="ao-iprange-${id}" class="row g-2 col-12 d-none">
        <div class="col-5"><label class="form-label">시작 IP</label><input class="form-control form-control-sm" id="ao-start-${id}" placeholder="192.168.1.100"></div>
        <div class="col-5"><label class="form-label">끝 IP</label><input class="form-control form-control-sm" id="ao-end-${id}" placeholder="192.168.1.200"></div>
      </div>
      <div id="ao-fqdn-${id}" class="col-10 d-none"><label class="form-label">FQDN</label><input class="form-control form-control-sm" id="ao-fqdn-${id}" placeholder="example.com"></div>
    </div>`);
}
function toggleAddrType(id) {
  const t = vals(`ao-type-${id}`);
  [`ao-ipmask-${id}`, `ao-iprange-${id}`, `ao-fqdn-${id}`].forEach(n => document.getElementById(n)?.classList.add('d-none'));
  document.getElementById(t === 'ipmask' ? `ao-ipmask-${id}` : t === 'iprange' ? `ao-iprange-${id}` : `ao-fqdn-${id}`)?.classList.remove('d-none');
}
function collectAddrObj() {
  return [...document.querySelectorAll("[id^='ao-name-']")].map(el => {
    const id = el.id.split("-").pop();
    const type = vals(`ao-type-${id}`);
    const obj = { name: el.value, type, comment: vals(`ao-comment-${id}`) };
    if (type === 'ipmask') { obj.subnet = vals(`ao-subnet-${id}`); obj.mask = vals(`ao-mask-${id}`) || '255.255.255.0'; }
    else if (type === 'iprange') { obj.start_ip = vals(`ao-start-${id}`); obj.end_ip = vals(`ao-end-${id}`); }
    else { obj.fqdn = vals(`ao-fqdn-${id}`); }
    return obj;
  }).filter(a => a.name);
}

// ── 주소 그룹 ──
function addAddrGrp() {
  const id = ++C.addrgrp;
  card("addrgrp-list", `addrgrp-${id}`,
    `<span><i class="bi bi-collection me-1"></i>주소 그룹<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">그룹 이름</label><input class="form-control form-control-sm" id="ag-name-${id}" placeholder="GRP-SERVER"></div>
      <div class="col-7"><label class="form-label">멤버 (쉼표 구분)</label><input class="form-control form-control-sm" id="ag-members-${id}" placeholder="Server1, Server2"></div>
      <div class="col-12"><label class="form-label">코멘트</label><input class="form-control form-control-sm" id="ag-comment-${id}" placeholder=""></div>
    </div>`);
}
function collectAddrGrp() {
  return [...document.querySelectorAll("[id^='ag-name-']")].map(el => {
    const id = el.id.split("-").pop();
    return { name: el.value, members: vals(`ag-members-${id}`).split(",").map(s=>s.trim()).filter(Boolean), comment: vals(`ag-comment-${id}`) };
  }).filter(g => g.name && g.members.length);
}

// ── DHCP 서버 ──
function addDhcp() {
  const id = ++C.dhcp;
  card("dhcp-list", `dhcp-${id}`,
    `<span><i class="bi bi-broadcast me-1"></i>DHCP 서버<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">인터페이스</label><input class="form-control form-control-sm" id="dh-intf-${id}" placeholder="port1"></div>
      <div class="col-4"><label class="form-label">시작 IP</label><input class="form-control form-control-sm" id="dh-start-${id}" placeholder="192.168.1.100"></div>
      <div class="col-4"><label class="form-label">끝 IP</label><input class="form-control form-control-sm" id="dh-end-${id}" placeholder="192.168.1.200"></div>
      <div class="col-4"><label class="form-label">서브넷 마스크</label><input class="form-control form-control-sm" id="dh-mask-${id}" value="255.255.255.0"></div>
      <div class="col-4"><label class="form-label">기본 게이트웨이</label><input class="form-control form-control-sm" id="dh-gw-${id}" placeholder="192.168.1.1"></div>
      <div class="col-4"><label class="form-label">임대 시간(초)</label><input class="form-control form-control-sm" id="dh-lease-${id}" value="86400"></div>
      <div class="col-4"><label class="form-label">DNS 1</label><input class="form-control form-control-sm" id="dh-dns1-${id}" placeholder="8.8.8.8"></div>
      <div class="col-4"><label class="form-label">DNS 2</label><input class="form-control form-control-sm" id="dh-dns2-${id}" placeholder="8.8.4.4"></div>
    </div>`);
}
function collectDhcp() {
  return [...document.querySelectorAll("[id^='dh-intf-']")].map(el => {
    const id = el.id.split("-").pop();
    return { interface: el.value, start_ip: vals(`dh-start-${id}`), end_ip: vals(`dh-end-${id}`),
      netmask: vals(`dh-mask-${id}`) || "255.255.255.0", gateway: vals(`dh-gw-${id}`),
      lease_time: vals(`dh-lease-${id}`) || "86400", dns1: vals(`dh-dns1-${id}`), dns2: vals(`dh-dns2-${id}`) };
  }).filter(d => d.interface);
}

// ── 시스템 기본 설정 ──
function collectSystem() {
  const hostname = vals("sys-hostname");
  if (!hostname) return null;
  return {
    hostname, timezone: vals("sys-tz") || "28", admintimeout: vals("sys-timeout") || "480",
    dns1: vals("sys-dns1"), dns2: vals("sys-dns2"),
    ntp_servers: vals("sys-ntp").split(",").map(s=>s.trim()).filter(Boolean)
  };
}

// ── SD-WAN ──
function addSdwanMember() {
  const id = ++C.sdwan;
  card("sdwan-member-list", `sdwan-m-${id}`,
    `<span><i class="bi bi-diagram-2 me-1"></i>SD-WAN 멤버<span class="badge bg-secondary ms-1">#${id}</span></span>`,
    `<div class="row g-2">
      <div class="col-3"><label class="form-label">인터페이스</label><input class="form-control form-control-sm" id="sw-intf-${id}" placeholder="wan1"></div>
      <div class="col-3"><label class="form-label">게이트웨이</label><input class="form-control form-control-sm" id="sw-gw-${id}" placeholder="1.2.3.1"></div>
      <div class="col-3"><label class="form-label">Cost</label><input class="form-control form-control-sm" id="sw-cost-${id}" value="0"></div>
      <div class="col-3"><label class="form-label">Priority</label><input class="form-control form-control-sm" id="sw-prio-${id}" value="1"></div>
    </div>`);
}
function collectSdwan() {
  const members = [...document.querySelectorAll("[id^='sw-intf-']")].map(el => {
    const id = el.id.split("-").pop();
    return { interface: el.value, gateway: vals(`sw-gw-${id}`), cost: vals(`sw-cost-${id}`) || "0", priority: vals(`sw-prio-${id}`) || "1" };
  }).filter(m => m.interface);
  if (!members.length) return null;
  const slaName = vals("sw-sla-name");
  const slas = slaName ? [{ name: slaName, server: vals("sw-sla-server") || "8.8.8.8",
    protocol: vals("sw-sla-proto") || "ping", interval: vals("sw-sla-interval") || "1000",
    failtime: vals("sw-sla-fail") || "5", recoverytime: vals("sw-sla-recover") || "5",
    members: members.map((_, i) => i + 1) }] : [];
  return { members, slas };
}

function copyOut() {
  navigator.clipboard.writeText($("output").textContent).then(() => {
    const b = $("btn-copy");
    b.innerHTML = '<i class="bi bi-check2 me-1"></i>복사됨';
    setTimeout(() => { b.innerHTML = '<i class="bi bi-clipboard me-1"></i>복사'; }, 1800);
  });
}
async function dlOut() {
  const r = await fetch("/api/download", { method:"POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ config: $("output").textContent }) });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await r.blob());
  a.download = "fortinet_config.conf"; a.click();
}

// === VIP ===
function addVip() {
  const n = ++C.vip;
  card("vip-list", `vip-${n}`, `VIP #${n}`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="vp-name-${n}" placeholder="WEB-VIP"></div>
      <div class="col-4"><label class="form-label">External IP</label><input class="form-control form-control-sm" id="vp-extip-${n}" placeholder="1.2.3.4"></div>
      <div class="col-4"><label class="form-label">Mapped IP</label><input class="form-control form-control-sm" id="vp-mapip-${n}" placeholder="192.168.1.100"></div>
      <div class="col-3"><label class="form-label">External Intf</label><input class="form-control form-control-sm" id="vp-extintf-${n}" value="wan1"></div>
      <div class="col-3"><label class="form-label">타입</label>
        <select class="form-select form-select-sm" id="vp-type-${n}">
          <option value="static-nat">Static NAT</option>
          <option value="port-forward">Port Forward</option>
        </select></div>
      <div class="col-2"><label class="form-label">프로토콜</label><input class="form-control form-control-sm" id="vp-proto-${n}" value="tcp"></div>
      <div class="col-2"><label class="form-label">External Port</label><input class="form-control form-control-sm" id="vp-extport-${n}" placeholder="80"></div>
      <div class="col-2"><label class="form-label">Mapped Port</label><input class="form-control form-control-sm" id="vp-mapport-${n}" placeholder="80"></div>
    </div>`);
}
function collectVips() {
  return Array.from({length: C.vip}, (_,i) => i+1).filter(n => document.getElementById(`vp-name-${n}`))
    .map(n => ({name:vals(`vp-name-${n}`), extip:vals(`vp-extip-${n}`), mappedip:vals(`vp-mapip-${n}`),
      extintf:vals(`vp-extintf-${n}`), type:vals(`vp-type-${n}`), protocol:vals(`vp-proto-${n}`),
      extport:vals(`vp-extport-${n}`), mappedport:vals(`vp-mapport-${n}`)})).filter(v=>v.name);
}

// === IP Pool ===
function addIppool() {
  const n = ++C.ippool;
  card("ippool-list", `ippool-${n}`, `IP Pool #${n}`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="ip-name-${n}" placeholder="POOL-OUT"></div>
      <div class="col-3"><label class="form-label">Start IP</label><input class="form-control form-control-sm" id="ip-start-${n}" placeholder="1.2.3.10"></div>
      <div class="col-3"><label class="form-label">End IP</label><input class="form-control form-control-sm" id="ip-end-${n}" placeholder="1.2.3.20"></div>
      <div class="col-2"><label class="form-label">타입</label>
        <select class="form-select form-select-sm" id="ip-type-${n}">
          <option value="overload">Overload (PAT)</option>
          <option value="one-to-one">1:1 NAT</option>
        </select></div>
    </div>`);
}
function collectIppools() {
  return Array.from({length: C.ippool}, (_,i) => i+1).filter(n => document.getElementById(`ip-name-${n}`))
    .map(n => ({name:vals(`ip-name-${n}`), startip:vals(`ip-start-${n}`), endip:vals(`ip-end-${n}`), type:vals(`ip-type-${n}`)}))
    .filter(p=>p.name);
}

// === BGP ===
function addBgpNeighbor() {
  const n = ++C.bgpn;
  card("bgp-neighbor-list", `bgpn-${n}`, `Neighbor #${n}`,
    `<div class="row g-2">
      <div class="col-3"><label class="form-label">IP</label><input class="form-control form-control-sm" id="bgpn-ip-${n}" placeholder="10.0.0.2"></div>
      <div class="col-3"><label class="form-label">Remote AS</label><input class="form-control form-control-sm" id="bgpn-ras-${n}" placeholder="65002"></div>
      <div class="col-3"><label class="form-label">설명</label><input class="form-control form-control-sm" id="bgpn-desc-${n}" placeholder="ISP-1"></div>
    </div>`);
}
function addBgpNetwork() {
  const n = ++C.bgpnet;
  card("bgp-network-list", `bgpnet-${n}`, `Network #${n}`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">Prefix (예: 10.0.0.0 255.0.0.0)</label><input class="form-control form-control-sm" id="bgpnet-pfx-${n}" placeholder="10.0.0.0 255.0.0.0"></div>
    </div>`);
}
function collectBgp() {
  const asn = vals("bgp-as"); if (!asn) return null;
  return {
    as_number: asn, router_id: vals("bgp-rid"),
    ibgp_multipath: document.getElementById("bgp-ibgp")?.checked,
    neighbors: Array.from({length: C.bgpn}, (_,i) => i+1).filter(n => document.getElementById(`bgpn-ip-${n}`))
      .map(n => ({ip:vals(`bgpn-ip-${n}`), remote_as:vals(`bgpn-ras-${n}`), description:vals(`bgpn-desc-${n}`)})).filter(n=>n.ip),
    networks: Array.from({length: C.bgpnet}, (_,i) => i+1).filter(n => document.getElementById(`bgpnet-pfx-${n}`))
      .map(n => ({prefix:vals(`bgpnet-pfx-${n}`)})).filter(n=>n.prefix),
  };
}

// === OSPF ===
function addOspfArea() {
  const n = ++C.ospfa;
  card("ospf-area-list", `ospfa-${n}`, `Area #${n}`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">Area ID</label><input class="form-control form-control-sm" id="ospfa-id-${n}" placeholder="0.0.0.0"></div>
      <div class="col-4"><label class="form-label">타입</label>
        <select class="form-select form-select-sm" id="ospfa-type-${n}">
          <option value="regular">regular</option>
          <option value="stub">stub</option>
          <option value="nssa">nssa</option>
        </select></div>
    </div>`);
}
function addOspfNetwork() {
  const n = ++C.ospfnet;
  card("ospf-network-list", `ospfnet-${n}`, `Network #${n}`,
    `<div class="row g-2">
      <div class="col-5"><label class="form-label">Prefix</label><input class="form-control form-control-sm" id="ospfnet-pfx-${n}" placeholder="10.0.0.0 255.0.0.0"></div>
      <div class="col-4"><label class="form-label">Area</label><input class="form-control form-control-sm" id="ospfnet-area-${n}" value="0.0.0.0"></div>
    </div>`);
}
function collectOspf() {
  const rid = vals("ospf-rid"); if (!rid) return null;
  return {
    router_id: rid,
    areas: Array.from({length: C.ospfa}, (_,i) => i+1).filter(n => document.getElementById(`ospfa-id-${n}`))
      .map(n => ({id:vals(`ospfa-id-${n}`), type:vals(`ospfa-type-${n}`)})).filter(a=>a.id),
    networks: Array.from({length: C.ospfnet}, (_,i) => i+1).filter(n => document.getElementById(`ospfnet-pfx-${n}`))
      .map(n => ({prefix:vals(`ospfnet-pfx-${n}`), area:vals(`ospfnet-area-${n}`)})).filter(n=>n.prefix),
  };
}

// === 애플리케이션 컨트롤 ===
function addAppCtrl() {
  const n = ++C.ac;
  card("appctrl-list", `ac-${n}`, `프로파일 #${n}`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="ac-name-${n}" placeholder="APP-CTRL"></div>
      <div class="col-4"><label class="form-label">미알려 앱 처리</label>
        <select class="form-select form-select-sm" id="ac-unk-${n}">
          <option value="pass">pass</option>
          <option value="block">block</option>
        </select></div>
      <div class="col-12"><label class="form-label">차단 카테고리 번호 (쉼표 구분)</label><input class="form-control form-control-sm" id="ac-block-${n}" placeholder="2, 7, 25"></div>
    </div>`);
}
function collectAppCtrl() {
  return Array.from({length: C.ac}, (_,i) => i+1).filter(n => document.getElementById(`ac-name-${n}`))
    .map(n => ({
      name: vals(`ac-name-${n}`), unknown_action: vals(`ac-unk-${n}`),
      entries: (vals(`ac-block-${n}`).split(",").map(s=>s.trim()).filter(Boolean)
        .map(cat => ({category: cat, action: "block", log: "enable"}))),
    })).filter(p=>p.name);
}

// === 트래픽 쉐이핑 ===
function addShaper() {
  const n = ++C.shaper;
  card("shaper-list", `shaper-${n}`, `Shaper #${n}`,
    `<div class="row g-2">
      <div class="col-4"><label class="form-label">이름</label><input class="form-control form-control-sm" id="sh-name-${n}" placeholder="HIGH-PRIORITY"></div>
      <div class="col-3"><label class="form-label">보장 대역폭(Kbps)</label><input class="form-control form-control-sm" id="sh-guar-${n}" value="1024"></div>
      <div class="col-3"><label class="form-label">최대 대역폭(Kbps)</label><input class="form-control form-control-sm" id="sh-max-${n}" value="10240"></div>
      <div class="col-2"><label class="form-label">우선순위</label>
        <select class="form-select form-select-sm" id="sh-pri-${n}">
          <option value="high">high</option>
          <option value="medium">medium</option>
          <option value="low">low</option>
        </select></div>
    </div>`);
}
function addShapingPolicy() {
  const n = ++C.shaperp;
  card("shaping-policy-list", `shaperp-${n}`, `Shaping Policy #${n}`,
    `<div class="row g-2">
      <div class="col-3"><label class="form-label">Source Intf</label><input class="form-control form-control-sm" id="sp-src-${n}" placeholder="port1"></div>
      <div class="col-3"><label class="form-label">Dest Intf</label><input class="form-control form-control-sm" id="sp-dst-${n}" value="any"></div>
      <div class="col-3"><label class="form-label">서비스</label><input class="form-control form-control-sm" id="sp-svc-${n}" value="ALL"></div>
      <div class="col-3"><label class="form-label">Traffic Shaper</label><input class="form-control form-control-sm" id="sp-shaper-${n}" placeholder="HIGH-PRIORITY"></div>
    </div>`);
}
function collectShaping() {
  const shapers = Array.from({length: C.shaper}, (_,i) => i+1).filter(n => document.getElementById(`sh-name-${n}`))
    .map(n => ({name:vals(`sh-name-${n}`), guaranteed:vals(`sh-guar-${n}`), maximum:vals(`sh-max-${n}`), priority:vals(`sh-pri-${n}`)})).filter(s=>s.name);
  const policies = Array.from({length: C.shaperp}, (_,i) => i+1).filter(n => document.getElementById(`sp-src-${n}`))
    .map(n => ({srcintf:vals(`sp-src-${n}`), dstintf:vals(`sp-dst-${n}`), service:vals(`sp-svc-${n}`), traffic_shaper:vals(`sp-shaper-${n}`)})).filter(p=>p.srcintf);
  if (!shapers.length && !policies.length) return null;
  return {shapers, policies};
}
