"""tests/test_diff.py — /api/diff 엔드포인트 테스트"""
import sys
import os
import pytest

# conftest.py가 경로를 삽입하지만, 명시적으로도 추가한다.
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "fortinet_config_generator"))

from app import app as flask_app


@pytest.fixture
def client():
    flask_app.config["TESTING"] = True
    with flask_app.test_client() as c:
        yield c


def test_diff_no_body(client):
    """본문 없이 호출하면 400을 반환해야 한다."""
    r = client.post("/api/diff", content_type="application/json")
    assert r.status_code == 400


def test_diff_identical(client):
    """동일한 컨피그를 비교하면 diff 라인이 비어있어야 한다."""
    config = "config system interface\n  set name port1\nend\n"
    r = client.post(
        "/api/diff",
        json={"config_a": config, "config_b": config},
    )
    assert r.status_code == 200
    data = r.get_json()
    assert "diff" in data
    assert data["diff"] == []
    assert data["truncated"] is False


def test_diff_added_line(client):
    """라인이 추가된 경우 '+' 접두어가 있는 diff 라인이 반환돼야 한다."""
    config_a = "config system interface\nend\n"
    config_b = "config system interface\n  set name port1\nend\n"
    r = client.post(
        "/api/diff",
        json={"config_a": config_a, "config_b": config_b},
    )
    assert r.status_code == 200
    data = r.get_json()
    added = [l for l in data["diff"] if l.startswith("+") and not l.startswith("+++")]
    assert len(added) >= 1
    assert any("port1" in l for l in added)


def test_diff_removed_line(client):
    """라인이 삭제된 경우 '-' 접두어가 있는 diff 라인이 반환돼야 한다."""
    config_a = "config system interface\n  set name port1\nend\n"
    config_b = "config system interface\nend\n"
    r = client.post(
        "/api/diff",
        json={"config_a": config_a, "config_b": config_b},
    )
    assert r.status_code == 200
    data = r.get_json()
    removed = [l for l in data["diff"] if l.startswith("-") and not l.startswith("---")]
    assert len(removed) >= 1
    assert any("port1" in l for l in removed)


def test_diff_truncation(client):
    """diff 결과가 1000줄 초과 시 500줄로 잘리고 truncated=true여야 한다."""
    # 1500줄씩 서로 다른 컨피그를 만든다
    config_a = "\n".join(f"line_a_{i}" for i in range(1500))
    config_b = "\n".join(f"line_b_{i}" for i in range(1500))
    r = client.post(
        "/api/diff",
        json={"config_a": config_a, "config_b": config_b},
    )
    assert r.status_code == 200
    data = r.get_json()
    assert data["truncated"] is True
    assert len(data["diff"]) == 500


def test_diff_empty_configs(client):
    """빈 문자열 두 개를 비교하면 diff가 비어있어야 한다."""
    r = client.post(
        "/api/diff",
        json={"config_a": "", "config_b": ""},
    )
    assert r.status_code == 200
    data = r.get_json()
    assert data["diff"] == []
    assert data["truncated"] is False
