"""FortiOS 버전별 렌더러 모듈."""

from generators.vpn import generate_ipsec_config
from generators.interface import generate_interface_config

VERSION_MAP = {
    "6.4": {
        "ike_version_key": None,
        "sdwan_key": "virtual-wan-link",
        "safesearch_key": "header",
    },
    "7.0": {
        "ike_version_key": "set ike-version",
        "sdwan_key": "system sdwan",
        "safesearch_key": "url",
    },
    "7.2": {
        "ike_version_key": "set ike-version",
        "sdwan_key": "system sdwan",
        "safesearch_key": "url",
    },
    "7.4": {
        "ike_version_key": "set ike-version",
        "sdwan_key": "system sdwan",
        "safesearch_key": "url",
    },
}

DEFAULT_VERSION = "7.2"


def get_renderer(version: str) -> dict:
    """버전별 키워드 맵 반환. 없으면 7.2 기본값."""
    return VERSION_MAP.get(version, VERSION_MAP[DEFAULT_VERSION])


def render_config(section: str, data: list, version: str) -> str:
    """section → generator 함수 매핑 후 호출."""
    renderer = get_renderer(version)

    section_map = {
        "ipsec": generate_ipsec_config,
        "interface": generate_interface_config,
    }

    fn = section_map.get(section)
    if fn is None:
        return ""

    return fn(data, renderer=renderer)
