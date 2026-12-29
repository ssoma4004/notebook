def generate_interface_config(interfaces, renderer=None):
    if not interfaces:
        return ""
    lines = ["config system interface"]
    for iface in interfaces:
        name = iface.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        lines.append('        set vdom "root"')
        itype = iface.get("type", "physical")
        lines.append(f"        set type {itype}")
        if itype == "vlan":
            if iface.get("vlanid"):
                lines.append(f"        set vlanid {iface['vlanid']}")
            if iface.get("parent"):
                lines.append(f'        set interface "{iface["parent"]}"')
        mode = iface.get("mode", "static")
        lines.append(f"        set mode {mode}")
        if mode == "static":
            ip = iface.get("ip", "")
            mask = iface.get("mask", "255.255.255.0")
            if ip:
                lines.append(f"        set ip {ip} {mask}")
        role = iface.get("role", "lan")
        lines.append(f"        set role {role}")
        aa = iface.get("allowaccess", ["ping", "https", "ssh"])
        if aa:
            lines.append(f"        set allowaccess {' '.join(aa)}")
        alias = iface.get("alias", "")
        if alias:
            lines.append(f'        set alias "{alias}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)
