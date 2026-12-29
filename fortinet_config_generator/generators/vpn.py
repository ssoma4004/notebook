def generate_ipsec_config(tunnels, renderer=None):
    if not tunnels:
        return ""
    lines = []
    lines.append("config vpn ipsec phase1-interface")
    for t in tunnels:
        name = t.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        lines.append("        set type static")
        lines.append(f'        set interface "{t.get("interface", "wan1")}"')
        ike_key = renderer.get("ike_version_key") if renderer else "set ike-version"
        if ike_key:
            lines.append(f"        {ike_key} {t.get('ike_version', '2')}")
        lines.append("        set peertype any")
        if t.get("remote_gw"):
            lines.append(f"        set remote-gw {t['remote_gw']}")
        lines.append(f"        set proposal {t.get('proposal', 'aes256-sha256')}")
        lines.append(f"        set dhgrp {t.get('dhgrp', '14')}")
        auth = t.get("auth_method", "psk")
        if auth == "psk" and t.get("psk"):
            lines.append(f"        set psksecret {t['psk']}")
        elif auth == "cert":
            lines.append('        set authmethod signature')
        lines.append("        set dpd on-idle")
        lines.append("    next")
    lines.append("end")
    lines.append("")
    lines.append("config vpn ipsec phase2-interface")
    for t in tunnels:
        name = t.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}_p2"')
        lines.append(f'        set phase1name "{name}"')
        lines.append(f"        set proposal {t.get('phase2_proposal', 'aes256-sha256')}")
        lines.append(f"        set dhgrp {t.get('dhgrp', '14')}")
        src = t.get("src_subnet", "")
        smask = t.get("src_mask", "255.255.255.0")
        dst = t.get("dst_subnet", "")
        dmask = t.get("dst_mask", "255.255.255.0")
        if src:
            lines.append(f"        set src-subnet {src} {smask}")
        if dst:
            lines.append(f"        set dst-subnet {dst} {dmask}")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_sslvpn_config(s):
    if not s or not s.get("source_interface"):
        return ""
    lines = []
    lines.append("config vpn ssl settings")
    lines.append(f'    set servercert "{s.get("servercert", "Fortinet_Factory")}"')
    lines.append(f'    set tunnel-ip-pools "{s.get("tunnel_ip_pools", "SSLVPN_TUNNEL_ADDR1")}"')
    lines.append(f'    set source-interface "{s["source_interface"]}"')
    lines.append(f"    set port {s.get('port', '443')}")
    if s.get("dns_server1"):
        lines.append(f"    set dns-server1 {s['dns_server1']}")
    if s.get("dns_server2"):
        lines.append(f"    set dns-server2 {s['dns_server2']}")
    lines.append(f"    set idle-timeout {s.get('idle_timeout', '300')}")
    lines.append(f"    set auth-timeout {s.get('auth_timeout', '28800')}")
    lines.append("end")
    lines.append("")
    portal = s.get("portal_name", "full-access")
    split = s.get("split_tunneling", "disable")
    lines.append("config vpn ssl web portal")
    lines.append(f'    edit "{portal}"')
    lines.append("        set tunnel-mode enable")
    lines.append(f"        set split-tunneling {split}")
    lines.append("    next")
    lines.append("end")
    return "\n".join(lines)
