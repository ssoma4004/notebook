from validators import validate_ip, validate_subnet, validate_payload


def test_valid_ip():
    assert validate_ip("192.168.1.1") is True


def test_invalid_ip_octet():
    assert validate_ip("192.168.1.300") is False


def test_invalid_ip_text():
    assert validate_ip("not-an-ip") is False


def test_valid_subnet():
    assert validate_subnet("192.168.1.1", "255.255.255.0") is True


def test_invalid_subnet_mask():
    assert validate_subnet("192.168.1.1", "255.255.256.0") is False


def test_validate_payload_empty():
    errors = validate_payload({})
    assert len(errors) == 0  # 빈 payload는 유효 (생성 항목 없음 오류는 app.py 담당)


def test_validate_payload_bad_ip():
    errors = validate_payload({"interfaces": [{"name": "port1", "ip": "999.999.999.999", "mask": "255.255.255.0"}]})
    assert any("port1" in e and "IP" in e for e in errors)
