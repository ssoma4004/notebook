def generate_address_object_config(addresses):
    if not addresses:
        return ""
    lines = ["config firewall address"]
    for a in addresses:
        name = a.get("name", "")
        if not name:
            continue
        atype = a.get("type", "ipmask")
        lines.append(f'    edit "{name}"')
        lines.append(f"        set type {atype}")
        if atype == "ipmask":
            lines.append(f"        set subnet {a.get('subnet', '0.0.0.0')} {a.get('mask', '255.255.255.255')}")
        elif atype == "iprange":
            lines.append(f"        set start-ip {a.get('start_ip', '')}")
            lines.append(f"        set end-ip {a.get('end_ip', '')}")
        elif atype == "fqdn":
            lines.append(f"        set fqdn {a.get('fqdn', '')}")
        if a.get("comment"):
            lines.append(f'        set comment "{a["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_address_group_config(groups):
    if not groups:
        return ""
    lines = ["config firewall addrgrp"]
    for g in groups:
        name = g.get("name", "")
        members = g.get("members", [])
        if not name or not members:
            continue
        lines.append(f'    edit "{name}"')
        lines.append('        set member ' + ' '.join(f'"{m}"' for m in members))
        if g.get("comment"):
            lines.append(f'        set comment "{g["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_dhcp_config(dhcp_servers):
    if not dhcp_servers:
        return ""
    lines = ["config system dhcp server"]
    for i, s in enumerate(dhcp_servers, 1):
        if not s.get("interface"):
            continue
        lines.append(f"    edit {i}")
        lines.append(f"        set status enable")
        lines.append(f'        set interface "{s["interface"]}"')
        lines.append(f"        set lease-time {s.get('lease_time', '86400')}")
        if s.get("dns1"):
            dns_parts = f"        set dns-server1 {s['dns1']}"
            if s.get("dns2"):
                dns_parts += f" {s['dns2']}"
            lines.append(dns_parts)
        if s.get("gateway"):
            lines.append(f"        set default-gateway {s['gateway']}")
        if s.get("netmask"):
            lines.append(f"        set netmask {s['netmask']}")
        if s.get("start_ip") and s.get("end_ip"):
            lines.append(f"        config ip-range")
            lines.append(f"            edit 1")
            lines.append(f"                set start-ip {s['start_ip']}")
            lines.append(f"                set end-ip {s['end_ip']}")
            lines.append(f"            next")
            lines.append(f"        end")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_system_config(sys_cfg):
    if not sys_cfg:
        return ""
    parts = []

    if sys_cfg.get("hostname"):
        parts.append("config system global")
        parts.append(f'    set hostname "{sys_cfg["hostname"]}"')
        if sys_cfg.get("timezone"):
            parts.append(f"    set timezone {sys_cfg['timezone']}")
        if sys_cfg.get("admintimeout"):
            parts.append(f"    set admintimeout {sys_cfg['admintimeout']}")
        parts.append("end")

    if sys_cfg.get("dns1") or sys_cfg.get("dns2"):
        parts.append("config system dns")
        if sys_cfg.get("dns1"):
            parts.append(f"    set primary {sys_cfg['dns1']}")
        if sys_cfg.get("dns2"):
            parts.append(f"    set secondary {sys_cfg['dns2']}")
        parts.append("end")

    ntp_servers = sys_cfg.get("ntp_servers", [])
    if ntp_servers:
        parts.append("config system ntp")
        parts.append("    set ntpsync enable")
        parts.append("    set type custom")
        parts.append("    config ntpserver")
        for j, ntp in enumerate(ntp_servers[:3], 1):
            parts.append(f"        edit {j}")
            parts.append(f'            set server "{ntp}"')
            parts.append(f"        next")
        parts.append("    end")
        parts.append("end")

    return "\n".join(parts)


def generate_sdwan_config(sdwan):
    if not sdwan or not sdwan.get("members"):
        return ""
    lines = []

    lines.append("config system sdwan")
    lines.append("    set status enable")

    lines.append("    config members")
    for i, m in enumerate(sdwan["members"], 1):
        if not m.get("interface"):
            continue
        lines.append(f"        edit {i}")
        lines.append(f'            set interface "{m["interface"]}"')
        if m.get("gateway"):
            lines.append(f"            set gateway {m['gateway']}")
        cost = m.get("cost", "0")
        lines.append(f"            set cost {cost}")
        priority = m.get("priority", "1")
        lines.append(f"            set priority {priority}")
        lines.append("        next")
    lines.append("    end")

    slas = sdwan.get("slas", [])
    if slas:
        lines.append("    config health-check")
        for j, sla in enumerate(slas, 1):
            if not sla.get("name"):
                continue
            lines.append(f'        edit "{sla["name"]}"')
            lines.append(f'            set server "{sla.get("server", "8.8.8.8")}"')
            lines.append(f"            set protocol {sla.get('protocol', 'ping')}")
            lines.append(f"            set interval {sla.get('interval', '1000')}")
            lines.append(f"            set failtime {sla.get('failtime', '5')}")
            lines.append(f"            set recoverytime {sla.get('recoverytime', '5')}")
            members_str = " ".join(str(m) for m in sla.get("members", [1]))
            lines.append(f"            set members {members_str}")
            lines.append("        next")
        lines.append("    end")

    rules = sdwan.get("rules", [])
    if rules:
        lines.append("    config service")
        for k, r in enumerate(rules, 1):
            if not r.get("name"):
                continue
            lines.append(f'        edit {k}')
            lines.append(f'            set name "{r["name"]}"')
            mode = r.get("mode", "auto")
            lines.append(f"            set mode {mode}")
            if r.get("src"):
                lines.append(f'            set src "{r["src"]}"')
            if r.get("dst"):
                lines.append(f'            set dst "{r["dst"]}"')
            if r.get("priority_members"):
                pm = " ".join(str(m) for m in r["priority_members"])
                lines.append(f"            set priority-members {pm}")
            lines.append("        next")
        lines.append("    end")

    lines.append("end")
    return "\n".join(lines)
