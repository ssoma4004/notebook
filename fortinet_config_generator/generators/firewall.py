def generate_address_config(addresses):
    if not addresses:
        return ""
    lines = ["config firewall address"]
    for addr in addresses:
        name = addr.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        atype = addr.get("type", "ipmask")
        lines.append(f"        set type {atype}")
        if atype == "ipmask":
            subnet = addr.get("subnet", "")
            if subnet:
                lines.append(f"        set subnet {subnet}")
        elif atype == "iprange":
            if addr.get("start_ip"):
                lines.append(f"        set start-ip {addr['start_ip']}")
            if addr.get("end_ip"):
                lines.append(f"        set end-ip {addr['end_ip']}")
        elif atype == "fqdn":
            if addr.get("fqdn"):
                lines.append(f"        set fqdn {addr['fqdn']}")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_firewall_config(policies):
    if not policies:
        return ""
    lines = ["config firewall policy"]
    for pol in policies:
        pid = pol.get("id", 1)
        lines.append(f"    edit {pid}")
        if pol.get("name"):
            lines.append(f'        set name "{pol["name"]}"')
        srcintf = pol.get("srcintf", "any")
        dstintf = pol.get("dstintf", "any")
        lines.append(f'        set srcintf "{srcintf}"')
        lines.append(f'        set dstintf "{dstintf}"')
        srcaddr = pol.get("srcaddr", ["all"])
        dstaddr = pol.get("dstaddr", ["all"])
        lines.append('        set srcaddr ' + ' '.join(f'"{a}"' for a in srcaddr))
        lines.append('        set dstaddr ' + ' '.join(f'"{a}"' for a in dstaddr))
        lines.append(f"        set action {pol.get('action', 'accept')}")
        lines.append('        set schedule "always"')
        services = pol.get("service", ["ALL"])
        lines.append('        set service ' + ' '.join(f'"{s}"' for s in services))
        if pol.get("nat"):
            lines.append("        set nat enable")
        log = pol.get("logtraffic", "utm")
        lines.append(f"        set logtraffic {log}")
        if pol.get("av_profile"):
            lines.append(f'        set av-profile "{pol["av_profile"]}"')
        if pol.get("ips_sensor"):
            lines.append(f'        set ips-sensor "{pol["ips_sensor"]}"')
        if pol.get("webfilter_profile"):
            lines.append(f'        set webfilter-profile "{pol["webfilter_profile"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)
