def generate_vip_config(vips):
    if not vips:
        return ""
    lines = ["config firewall vip"]
    for v in vips:
        name = v.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        lines.append(f'        set extintf "{v.get("extintf", "wan1")}"')
        lines.append(f'        set extip {v.get("extip", "")}')
        lines.append(f'        set mappedip "{v.get("mappedip", "")}"')
        vtype = v.get("type", "static-nat")
        if vtype == "port-forward":
            lines.append(f"        set type {vtype}")
            lines.append(f"        set protocol {v.get('protocol', 'tcp')}")
            lines.append(f"        set extport {v.get('extport', '80')}")
            lines.append(f"        set mappedport {v.get('mappedport', '80')}")
        if v.get("comment"):
            lines.append(f'        set comment "{v["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_ippool_config(pools):
    if not pools:
        return ""
    lines = ["config firewall ippool"]
    for p in pools:
        name = p.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        lines.append(f'        set startip {p.get("startip", "")}')
        lines.append(f'        set endip {p.get("endip", "")}')
        ptype = p.get("type", "overload")
        lines.append(f"        set type {ptype}")
        if p.get("comment"):
            lines.append(f'        set comment "{p["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_bgp_config(bgp):
    if not bgp or not bgp.get("as_number"):
        return ""
    lines = ["config router bgp"]
    lines.append(f"    set as {bgp['as_number']}")
    if bgp.get("router_id"):
        lines.append(f"    set router-id {bgp['router_id']}")
    if bgp.get("ibgp_multipath"):
        lines.append(f"    set ibgp-multipath enable")
    neighbors = bgp.get("neighbors", [])
    if neighbors:
        lines.append("    config neighbor")
        for n in neighbors:
            if not n.get("ip"):
                continue
            lines.append(f'        edit "{n["ip"]}"')
            lines.append(f"            set remote-as {n.get('remote_as', '')}")
            if n.get("description"):
                lines.append(f'            set description "{n["description"]}"')
            if n.get("route_map_in"):
                lines.append(f'            set route-map-in "{n["route_map_in"]}"')
            if n.get("route_map_out"):
                lines.append(f'            set route-map-out "{n["route_map_out"]}"')
            lines.append("        next")
        lines.append("    end")
    networks = bgp.get("networks", [])
    if networks:
        lines.append("    config network")
        for i, net in enumerate(networks, 1):
            if not net.get("prefix"):
                continue
            lines.append(f"        edit {i}")
            lines.append(f'            set prefix {net["prefix"]}')
            lines.append(f"        next")
        lines.append("    end")
    lines.append("end")
    return "\n".join(lines)


def generate_ospf_config(ospf):
    if not ospf or not ospf.get("router_id"):
        return ""
    lines = ["config router ospf"]
    lines.append(f"    set router-id {ospf['router_id']}")
    areas = ospf.get("areas", [])
    if areas:
        lines.append("    config area")
        for a in areas:
            if not a.get("id"):
                continue
            lines.append(f'        edit {a["id"]}')
            atype = a.get("type", "regular")
            if atype != "regular":
                lines.append(f"            set type {atype}")
            lines.append("        next")
        lines.append("    end")
    networks = ospf.get("networks", [])
    if networks:
        lines.append("    config network")
        for i, n in enumerate(networks, 1):
            if not n.get("prefix"):
                continue
            lines.append(f"        edit {i}")
            lines.append(f'            set prefix {n["prefix"]}')
            lines.append(f'            set area {n.get("area", "0.0.0.0")}')
            lines.append(f"        next")
        lines.append("    end")
    lines.append("end")
    return "\n".join(lines)


def generate_appctrl_config(profiles):
    if not profiles:
        return ""
    lines = ["config application list"]
    for p in profiles:
        name = p.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        if p.get("comment"):
            lines.append(f'        set comment "{p["comment"]}"')
        lines.append(f"        set unknown-application-action {p.get('unknown_action', 'pass')}")
        entries = p.get("entries", [])
        if entries:
            lines.append("        config entries")
            for i, e in enumerate(entries, 1):
                lines.append(f"            edit {i}")
                if e.get("category"):
                    lines.append(f"                set category {e['category']}")
                action = e.get("action", "pass")
                lines.append(f"                set action {action}")
                if e.get("log"):
                    lines.append(f"                set log {e['log']}")
                lines.append("            next")
            lines.append("        end")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_traffic_shaping_config(shaping):
    if not shaping:
        return ""
    parts = []

    policies = shaping.get("policies", [])
    if policies:
        lines = ["config firewall shaping-policy"]
        for i, p in enumerate(policies, 1):
            if not p.get("srcintf"):
                continue
            lines.append(f"    edit {i}")
            lines.append(f'        set srcintf "{p["srcintf"]}"')
            lines.append(f'        set dstintf "{p.get("dstintf", "any")}"')
            if p.get("service"):
                lines.append(f'        set service "{p["service"]}"')
            if p.get("traffic_shaper"):
                lines.append(f'        set traffic-shaper "{p["traffic_shaper"]}"')
            if p.get("traffic_shaper_reverse"):
                lines.append(f'        set traffic-shaper-reverse "{p["traffic_shaper_reverse"]}"')
            lines.append("    next")
        lines.append("end")
        parts.append("\n".join(lines))

    shapers = shaping.get("shapers", [])
    if shapers:
        lines = ["config firewall shaper traffic-shaper"]
        for s in shapers:
            name = s.get("name", "")
            if not name:
                continue
            lines.append(f'    edit "{name}"')
            lines.append(f"        set guaranteed-bandwidth {s.get('guaranteed', '1024')}")
            lines.append(f"        set maximum-bandwidth {s.get('maximum', '10240')}")
            lines.append(f"        set priority {s.get('priority', 'medium')}")
            lines.append("    next")
        lines.append("end")
        parts.append("\n".join(lines))

    return "\n\n".join(parts)
