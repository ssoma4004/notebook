def generate_static_routes(routes):
    if not routes:
        return ""
    lines = ["config router static"]
    for r in routes:
        rid = r.get("id", 1)
        lines.append(f"    edit {rid}")
        dst = r.get("dst", "0.0.0.0")
        mask = r.get("dst_mask", "0.0.0.0")
        lines.append(f"        set dst {dst} {mask}")
        if r.get("gateway"):
            lines.append(f"        set gateway {r['gateway']}")
        if r.get("device"):
            lines.append(f'        set device "{r["device"]}"')
        dist = r.get("distance", "10")
        lines.append(f"        set distance {dist}")
        if r.get("comment"):
            lines.append(f'        set comment "{r["comment"]}"')
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_av_profile(profiles):
    if not profiles:
        return ""
    lines = ["config antivirus profile"]
    protocols = ["http", "ftp", "imap", "pop3", "smtp", "mapi"]
    for p in profiles:
        name = p.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        if p.get("comment"):
            lines.append(f'        set comment "{p["comment"]}"')
        for proto in protocols:
            key = f"scan_{proto}"
            if p.get(key, True):
                lines.append(f"        config {proto}")
                lines.append("            set av-scan enable")
                lines.append("        end")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


def generate_ips_sensor(sensors):
    if not sensors:
        return ""
    lines = ["config ips sensor"]
    for s in sensors:
        name = s.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        if s.get("comment"):
            lines.append(f'        set comment "{s["comment"]}"')
        block_url = s.get("block_malicious_url", "enable")
        lines.append(f"        set block-malicious-url {block_url}")
        entries = s.get("entries", [])
        if entries:
            lines.append("        config entries")
            for i, entry in enumerate(entries, 1):
                lines.append(f"            edit {i}")
                sev = entry.get("severity", "critical high")
                lines.append(f"                set severity {sev}")
                action = entry.get("action", "block")
                lines.append(f"                set action {action}")
                lines.append("            next")
            lines.append("        end")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)


CATEGORY_MAP = {
    "adult": "1",
    "gambling": "7",
    "hacking": "17",
    "malware": "26",
    "phishing": "49",
    "p2p": "61",
    "social_media": "55",
    "streaming": "56",
}


def generate_webfilter_profile(profiles):
    if not profiles:
        return ""
    lines = ["config webfilter profile"]
    for p in profiles:
        name = p.get("name", "")
        if not name:
            continue
        lines.append(f'    edit "{name}"')
        safe = p.get("safe_search", "enable")
        lines.append(f"        set safe-search {safe}")
        log_url = p.get("log_all_url", "disable")
        lines.append(f"        set log-all-url {log_url}")
        blocked = p.get("blocked_categories", [])
        if blocked:
            lines.append("        config ftgd-wf")
            lines.append("            config filters")
            fid = 1
            for cat_key in blocked:
                cat_id = CATEGORY_MAP.get(cat_key)
                if cat_id:
                    lines.append(f"                edit {fid}")
                    lines.append(f"                    set category {cat_id}")
                    lines.append("                    set action block")
                    lines.append("                next")
                    fid += 1
            lines.append("            end")
            lines.append("        end")
        lines.append("    next")
    lines.append("end")
    return "\n".join(lines)
