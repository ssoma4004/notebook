def generate_service_config(services):
    if not services:
        return ""
    lines = ["config firewall service custom"]
    for s in services:
        name = s.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        proto = s.get("protocol", "TCP/UDP/SCTP")
        lines.append(f"        set protocol {proto}")
        if s.get("tcp_portrange"):
            lines.append(f"        set tcp-portrange {s['tcp_portrange']}")
        if s.get("udp_portrange"):
            lines.append(f"        set udp-portrange {s['udp_portrange']}")
        if s.get("comment"):
            lines.append(f'        set comment "{s["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_service_group_config(groups):
    if not groups:
        return ""
    lines = ["config firewall service group"]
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


def generate_ha_config(ha):
    if not ha or not ha.get("mode"):
        return ""
    lines = ["config system ha"]
    lines.append(f"    set mode {ha['mode']}")
    if ha.get("group_id"):
        lines.append(f"    set group-id {ha['group_id']}")
    if ha.get("group_name"):
        lines.append(f'    set group-name "{ha["group_name"]}"')
    if ha.get("password"):
        lines.append(f"    set password {ha['password']}")
    priority = ha.get("priority", "128")
    lines.append(f"    set priority {priority}")
    if ha.get("hbdev"):
        lines.append(f'    set hbdev "{ha["hbdev"]}" 50')
    if ha.get("monitor"):
        monitors = ha["monitor"] if isinstance(ha["monitor"], list) else [ha["monitor"]]
        lines.append('    set monitor ' + ' '.join(f'"{m}"' for m in monitors))
    sync = ha.get("session_sync", "enable")
    lines.append(f"    set session-pickup {sync}")
    lines.append("end")
    return "\n".join(lines)


def generate_admin_config(admins):
    if not admins:
        return ""
    lines = ["config system admin"]
    for a in admins:
        name = a.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        if a.get("password"):
            lines.append(f"        set password {a['password']}")
        profile = a.get("profile", "super_admin")
        lines.append(f'        set accprofile "{profile}"')
        if a.get("trusted_hosts"):
            hosts = a["trusted_hosts"] if isinstance(a["trusted_hosts"], list) else [a["trusted_hosts"]]
            for i, h in enumerate(hosts[:10], 1):
                lines.append(f"        set trusthost{i} {h}")
        gui_access = a.get("gui_access", "https")
        lines.append(f"        set gui-ignore-release-overview-version enable")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)
