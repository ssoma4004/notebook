from renderers import get_renderer, render_config


def test_renderer_64_no_ike_version():
    r = get_renderer("6.4")
    assert r["ike_version_key"] is None


def test_renderer_70_ike_version():
    r = get_renderer("7.0")
    assert r["ike_version_key"] == "set ike-version"


def test_renderer_72_ike_version():
    r = get_renderer("7.2")
    assert r["ike_version_key"] == "set ike-version"


def test_render_ipsec_64_omits_ike_version():
    cfg = render_config("ipsec", [{"name": "t1", "remote_gw": "1.1.1.1", "psk": "pw", "ike_version": "2"}], "6.4")
    assert "set ike-version" not in cfg


def test_render_ipsec_70_includes_ike_version():
    cfg = render_config("ipsec", [{"name": "t1", "remote_gw": "1.1.1.1", "psk": "pw", "ike_version": "2"}], "7.0")
    assert "set ike-version 2" in cfg
