"""
프리셋 저장/불러오기/목록/삭제 — JSON 파일 기반 스토리지.
PRESET_DIR 는 테스트에서 monkeypatch 로 교체 가능하도록 모듈 수준 변수로 노출한다.
"""
import json
import os
from glob import glob

PRESET_DIR = os.path.join(os.path.dirname(__file__), "data", "presets")


def _ensure_dir(path: str) -> None:
    os.makedirs(path, exist_ok=True)


def _preset_path(name: str) -> str:
    safe = os.path.basename(name)
    if not safe or safe != name:
        raise ValueError(f"Invalid preset name: {name!r}")
    resolved = os.path.realpath(os.path.join(PRESET_DIR, f"{safe}.json"))
    base = os.path.realpath(PRESET_DIR)
    if not resolved.startswith(base + os.sep) and resolved != base:
        raise ValueError(f"Invalid preset name: {name!r}")
    return resolved


def save_preset(name: str, data: dict, overwrite: bool = False) -> None:
    """data 를 <PRESET_DIR>/<name>.json 으로 저장.

    overwrite=False(기본)이고 파일이 이미 존재하면 FileExistsError 를 발생시킨다.
    """
    _ensure_dir(PRESET_DIR)
    path = _preset_path(name)
    if not overwrite and os.path.exists(path):
        raise FileExistsError(f"프리셋 '{name}' 이(가) 이미 존재합니다.")
    with open(path, "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)


def load_preset(name: str) -> dict:
    """<PRESET_DIR>/<name>.json 을 로드하여 dict 반환.

    파일이 없으면 FileNotFoundError 를 발생시킨다.
    """
    path = _preset_path(name)
    if not os.path.exists(path):
        raise FileNotFoundError(f"프리셋 '{name}' 을(를) 찾을 수 없습니다.")
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def list_presets() -> list:
    """PRESET_DIR 내 *.json 파일의 stem(확장자 제외 이름) 목록을 반환."""
    _ensure_dir(PRESET_DIR)
    pattern = os.path.join(PRESET_DIR, "*.json")
    return sorted(
        os.path.splitext(os.path.basename(p))[0] for p in glob(pattern)
    )


def delete_preset(name: str) -> None:
    """<PRESET_DIR>/<name>.json 을 삭제.

    파일이 없으면 FileNotFoundError 를 발생시킨다.
    """
    path = _preset_path(name)
    if not os.path.exists(path):
        raise FileNotFoundError(f"프리셋 '{name}' 을(를) 찾을 수 없습니다.")
    os.remove(path)
