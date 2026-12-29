"""
tests/test_preset_store.py — preset_store CRUD 단위 테스트.
monkeypatch 로 PRESET_DIR 를 tmp_path 로 교체하여 실제 파일시스템에 의존하지 않는다.
"""
import pytest
import preset_store


@pytest.fixture(autouse=True)
def use_tmp_dir(monkeypatch, tmp_path):
    """각 테스트마다 PRESET_DIR 을 임시 디렉토리로 교체."""
    monkeypatch.setattr(preset_store, "PRESET_DIR", str(tmp_path))


def test_save_and_load():
    preset_store.save_preset("test1", {"interfaces": []}, overwrite=True)
    d = preset_store.load_preset("test1")
    assert d == {"interfaces": []}


def test_list():
    preset_store.save_preset("p1", {}, overwrite=True)
    preset_store.save_preset("p2", {}, overwrite=True)
    assert set(preset_store.list_presets()) >= {"p1", "p2"}


def test_save_conflict_raises():
    preset_store.save_preset("dup", {}, overwrite=True)
    with pytest.raises(FileExistsError):
        preset_store.save_preset("dup", {}, overwrite=False)


def test_save_overwrite_succeeds():
    preset_store.save_preset("ow", {"v": 1}, overwrite=True)
    preset_store.save_preset("ow", {"v": 2}, overwrite=True)
    assert preset_store.load_preset("ow") == {"v": 2}


def test_delete():
    preset_store.save_preset("del_me", {}, overwrite=True)
    preset_store.delete_preset("del_me")
    with pytest.raises(FileNotFoundError):
        preset_store.load_preset("del_me")


def test_load_missing_raises():
    with pytest.raises(FileNotFoundError):
        preset_store.load_preset("nonexistent")


def test_delete_missing_raises():
    with pytest.raises(FileNotFoundError):
        preset_store.delete_preset("nonexistent")


def test_list_empty():
    assert preset_store.list_presets() == []


def test_save_path_traversal(tmp_path, monkeypatch):
    monkeypatch.setattr(preset_store, "PRESET_DIR", str(tmp_path))
    with pytest.raises(ValueError):
        preset_store.save_preset("../../etc/passwd", {})


def test_load_path_traversal(tmp_path, monkeypatch):
    monkeypatch.setattr(preset_store, "PRESET_DIR", str(tmp_path))
    with pytest.raises(ValueError):
        preset_store.load_preset("../secret")


def test_delete_path_traversal(tmp_path, monkeypatch):
    monkeypatch.setattr(preset_store, "PRESET_DIR", str(tmp_path))
    with pytest.raises(ValueError):
        preset_store.delete_preset("../secret")
