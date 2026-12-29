"""입력 유효성 검사 모듈 — IP 주소, 서브넷 마스크, 페이로드 검증"""
import socket


def validate_ip(ip: str) -> bool:
    """IP 주소 유효성 검사.
    socket.inet_aton 통과 여부 + 옥텟별 0-255 범위 검사를 함께 수행.
    """
    if not isinstance(ip, str):
        return False
    parts = ip.split(".")
    if len(parts) != 4:
        return False
    for part in parts:
        if not part.isdigit():
            return False
        val = int(part)
        if val < 0 or val > 255:
            return False
    # inet_aton 추가 검증 (형식 오류 최종 확인)
    try:
        socket.inet_aton(ip)
    except socket.error:
        return False
    return True


def validate_subnet(ip: str, mask: str) -> bool:
    """서브넷 주소와 마스크 유효성 검사 — 두 값 모두 validate_ip를 통과해야 한다."""
    return validate_ip(ip) and validate_ip(mask)


def validate_payload(data: dict) -> list:
    """페이로드 전체 유효성 검사.

    interfaces 항목의 ip/mask를 순회하며 오류 메시지 목록을 반환한다.
    빈 리스트이면 유효한 페이로드.
    """
    errors = []
    if not isinstance(data, dict):
        return errors

    interfaces = data.get("interfaces", [])
    if not isinstance(interfaces, list):
        return errors

    for iface in interfaces:
        if not isinstance(iface, dict):
            continue
        name = iface.get("name", "(unnamed)")
        ip = iface.get("ip", "")
        mask = iface.get("mask", "")

        if ip and not validate_ip(ip):
            errors.append(f"인터페이스 '{name}': 잘못된 IP 주소입니다 — {ip}")
        if mask and not validate_ip(mask):
            errors.append(f"인터페이스 '{name}': 잘못된 서브넷 마스크입니다 — {mask}")

    return errors
