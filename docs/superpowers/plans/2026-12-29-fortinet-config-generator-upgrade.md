# Fortinet Config Generator 고도화 구현 계획

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 현재 단순 컨피그 생성 웹앱을 프리셋 저장/불러오기, 입력 유효성 검사, 컨피그 미리보기 diff, 멀티 디바이스 비교, 그리고 FortiOS 버전별 문법 지원까지 갖춘 실무 수준의 도구로 고도화한다.

**Architecture:** Flask 백엔드에 JSON 프리셋 저장소(파일 기반), 입력 유효성 검사 레이어, 버전별 렌더러를 추가한다. 프론트엔드는 기존 Bootstrap 5 구조를 유지하면서 프리셋 패널, diff 뷰어, 토스트 알림을 추가한다.

**Tech Stack:** Python 3 / Flask, vanilla JS (ES6), Bootstrap 5, difflib (stdlib), JSON 파일 스토리지

**Spec:** 본 문서가 사양서를 겸한다.

## Global Constraints

- FortiOS 6.4 / 7.0 / 7.2 / 7.4 문법을 각각 정확히 지원해야 한다
- 외부 CDN 의존성 없음 — 모든 정적 파일은 `/static/vendor/`에 번들
- 기존 generator 함수 시그니처(`generate_*_config(list)`)를 유지하거나 하위 호환 래퍼 제공
- 프리셋 파일은 `fortinet_config_generator/data/presets/` 디렉토리에 JSON으로 저장
- 모든 API는 JSON 반환, HTTP 오류 코드 준수

## Review Focus

1. **IP 주소/마스크 형식 오류** — `192.168.1.300` 같은 잘못된 IP 입력 시 명확한 오류 메시지 반환 (Task 2)
2. **FortiOS 버전별 키워드 차이** — `set ike-version` 은 6.4에 없음; 버전 선택 시 올바른 문법 렌더링 (Task 3)
3. **프리셋 덮어쓰기** — 같은 이름으로 저장 시 확인 없이 덮어쓰면 데이터 손실 (Task 4)
4. **빈 폼에서 생성 클릭** — 아무 항목도 없을 때 "생성할 설정 항목이 없습니다" 외에 어느 탭이 비었는지 안내 (Task 2)
5. **diff 뷰어 대용량 텍스트** — 컨피그가 1000줄 이상일 때 DOM 렌더링 지연 (Task 5)

---

## 파일 구조

### 신규 생성
- `fortinet_config_generator/validators.py` — IP/마스크/FQDN 유효성 검사 함수
- `fortinet_config_generator/renderers.py` — FortiOS 버전별 렌더러 (6.4/7.0/7.2/7.4)
- `fortinet_config_generator/preset_store.py` — 프리셋 CRUD (파일 기반 JSON)
- `fortinet_config_generator/data/presets/` — 프리셋 JSON 저장 디렉토리
- `fortinet_config_generator/static/js/presets.js` — 프리셋 UI 로직
- `fortinet_config_generator/static/js/diff.js` — diff 뷰어 로직
- `tests/test_validators.py`
- `tests/test_renderers.py`
- `tests/test_preset_store.py`

### 수정
- `fortinet_config_generator/app.py` — 신규 API 엔드포인트 추가
- `fortinet_config_generator/generators/vpn.py` — 버전별 분기 지원
- `fortinet_config_generator/generators/interface.py` — 버전별 분기 지원
- `fortinet_config_generator/templates/index.html` — 버전 선택기, 프리셋 패널, diff 뷰 추가
- `fortinet_config_generator/static/js/app.js` — 버전 파라미터 포함 generate() 수정
- `fortinet_config_generator/static/css/style.css` — diff 뷰어 스타일 추가

---

### Task 1: 프로젝트 구조 및 테스트 환경 셋업

**Files:**
- Create: `tests/__init__.py`
- Create: `tests/conftest.py`
- Create: `fortinet_config_generator/data/presets/.gitkeep`
- Modify: `fortinet_config_generator/app.py` (Blueprint 등록 준비)

**Interfaces:**
- Produces: `pytest` 실행 환경, `from fortinet_config_generator.generators.interface import generate_interface_config` import 경로 확인

- [ ] **Step 1: tests/ 디렉토리 및 conftest.py 생성**

```python
# tests/conftest.py
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
```

- [ ] **Step 2: 테스트 실행 확인**

```bash
cd /home/user/notebook/fortinet_config_generator
PYTHONPATH=/tmp/pylibs python3 -m pytest tests/ -v --tb=short
```
Expected: "no tests ran" 또는 0 passed

- [ ] **Step 3: data/presets 디렉토리 생성**

```bash
mkdir -p fortinet_config_generator/data/presets
touch fortinet_config_generator/data/presets/.gitkeep
```

- [ ] **Step 4: 커밋**

```bash
git add tests/ fortinet_config_generator/data/
git commit -m "chore: 테스트 환경 및 프리셋 디렉토리 초기화"
```

---

### Task 2: 입력 유효성 검사 레이어

**Files:**
- Create: `fortinet_config_generator/validators.py`
- Create: `tests/test_validators.py`
- Modify: `fortinet_config_generator/app.py` (`/api/generate` 에서 호출)

**Interfaces:**
- Produces:
  - `validate_ip(ip: str) -> bool`
  - `validate_subnet(ip: str, mask: str) -> bool`
  - `validate_payload(data: dict) -> list[str]` — 오류 메시지 목록 반환, 빈 리스트면 유효

- [ ] **Step 1: 실패하는 테스트 작성**

```python
# tests/test_validators.py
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
```

- [ ] **Step 2: 테스트 실패 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_validators.py -v
```
Expected: ImportError 또는 FAIL

- [ ] **Step 3: `validators.py` 구현**

`validate_ip(ip)`: `socket.inet_aton` + 옥텟 범위 검사 (0-255)
`validate_subnet(ip, mask)`: 두 값 모두 `validate_ip` 통과 여부
`validate_payload(data)`: interfaces 순회하며 ip/mask 검사, errors 리스트 반환

- [ ] **Step 4: 테스트 통과 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_validators.py -v
```
Expected: 7 passed

- [ ] **Step 5: app.py `/api/generate` 에 검사 추가**

`generate()` 함수 시작부에서 `validate_payload(data)` 호출, errors 비어 있지 않으면 `{"errors": errors}` 400 반환

- [ ] **Step 6: 커밋**

```bash
git add fortinet_config_generator/validators.py tests/test_validators.py fortinet_config_generator/app.py
git commit -m "feat: 입력 유효성 검사 레이어 추가 (IP/마스크 검증)"
```

---

### Task 3: FortiOS 버전별 렌더러

**Files:**
- Create: `fortinet_config_generator/renderers.py`
- Create: `tests/test_renderers.py`
- Modify: `fortinet_config_generator/generators/vpn.py`
- Modify: `fortinet_config_generator/generators/interface.py`
- Modify: `fortinet_config_generator/app.py`
- Modify: `fortinet_config_generator/templates/index.html` (버전 선택 드롭다운)
- Modify: `fortinet_config_generator/static/js/app.js` (generate() payload에 version 추가)

**Interfaces:**
- Consumes: 기존 `generate_*_config(list)` 함수들
- Produces:
  - `get_renderer(version: str) -> dict` — 버전별 키워드 맵 반환
  - `render_config(section: str, data: list, version: str) -> str`

버전별 차이 (최소 적용):

| 항목 | 6.4 | 7.0+ |
|---|---|---|
| IKE 버전 키 | `set ike-version` 없음(IKEv1만) | `set ike-version 2` |
| SD-WAN 인터페이스 타입 | `virtual-wan-link` | `system sdwan` |
| 웹필터 safe-search | `set safe-search header` | `set safe-search url` |

- [ ] **Step 1: 실패하는 테스트 작성**

```python
# tests/test_renderers.py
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
```

- [ ] **Step 2: 테스트 실패 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_renderers.py -v
```
Expected: ImportError

- [ ] **Step 3: `renderers.py` 구현**

`VERSION_MAP = {"6.4": {...}, "7.0": {...}, "7.2": {...}, "7.4": {...}}`
`get_renderer(version)`: VERSION_MAP에서 반환, 없으면 "7.2" 기본값
`render_config(section, data, version)`: section → generator 함수 매핑 후 호출, vpn/interface는 renderer 키워드 맵을 kwargs로 전달

- [ ] **Step 4: vpn.py `generate_ipsec_config` 수정**

시그니처: `generate_ipsec_config(tunnels, renderer=None)`
renderer가 None이거나 `ike_version_key`가 None이면 `set ike-version` 줄 생략

- [ ] **Step 5: 테스트 통과 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_renderers.py -v
```
Expected: 5 passed

- [ ] **Step 6: index.html 버전 선택 UI 추가**

navbar 우측에 `<select id="forti-version">` — 옵션: 6.4 / 7.0 / 7.2(기본) / 7.4

- [ ] **Step 7: app.js generate() 수정**

payload에 `version: document.getElementById("forti-version").value` 추가

- [ ] **Step 8: app.py generate() 수정**

`data.get("version", "7.2")` 로 버전 읽어 `render_config` 호출

- [ ] **Step 9: 커밋**

```bash
git add fortinet_config_generator/renderers.py fortinet_config_generator/generators/vpn.py fortinet_config_generator/app.py fortinet_config_generator/templates/index.html fortinet_config_generator/static/js/app.js tests/test_renderers.py
git commit -m "feat: FortiOS 버전별 렌더러 추가 (6.4/7.0/7.2/7.4)"
```

---

### Task 4: 프리셋 저장/불러오기

**Files:**
- Create: `fortinet_config_generator/preset_store.py`
- Create: `fortinet_config_generator/static/js/presets.js`
- Create: `tests/test_preset_store.py`
- Modify: `fortinet_config_generator/app.py` (3개 엔드포인트 추가)
- Modify: `fortinet_config_generator/templates/index.html` (프리셋 패널)

**Interfaces:**
- Produces:
  - `save_preset(name: str, data: dict) -> None` — `data/presets/<name>.json` 으로 저장
  - `load_preset(name: str) -> dict` — JSON 로드, 없으면 `FileNotFoundError`
  - `list_presets() -> list[str]` — 이름 목록(확장자 제외)
  - `delete_preset(name: str) -> None`
- API:
  - `GET /api/presets` → `{"presets": ["name1", ...]}`
  - `POST /api/presets/<name>` body: `{...payload}` → 저장, 동일 이름 존재 시 `{"exists": true}` 409 반환
  - `POST /api/presets/<name>/overwrite` → 강제 덮어쓰기
  - `GET /api/presets/<name>` → payload JSON 반환
  - `DELETE /api/presets/<name>` → 삭제

- [ ] **Step 1: 실패하는 테스트 작성**

```python
# tests/test_preset_store.py
import pytest, os, shutil
from preset_store import save_preset, load_preset, list_presets, delete_preset

TEST_DIR = "/tmp/test_presets"

@pytest.fixture(autouse=True)
def clean_dir(monkeypatch, tmp_path):
    monkeypatch.setattr("preset_store.PRESET_DIR", str(tmp_path))

def test_save_and_load():
    save_preset("test1", {"interfaces": []}, overwrite=True)
    d = load_preset("test1")
    assert d == {"interfaces": []}

def test_list():
    save_preset("p1", {}, overwrite=True)
    save_preset("p2", {}, overwrite=True)
    assert set(list_presets()) >= {"p1", "p2"}

def test_save_conflict_raises():
    save_preset("dup", {}, overwrite=True)
    with pytest.raises(FileExistsError):
        save_preset("dup", {}, overwrite=False)

def test_delete():
    save_preset("del_me", {}, overwrite=True)
    delete_preset("del_me")
    with pytest.raises(FileNotFoundError):
        load_preset("del_me")
```

- [ ] **Step 2: 테스트 실패 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_preset_store.py -v
```

- [ ] **Step 3: `preset_store.py` 구현**

`PRESET_DIR = os.path.join(os.path.dirname(__file__), "data", "presets")`
`save_preset(name, data, overwrite=False)`: overwrite=False이고 파일 존재 시 `FileExistsError`
`load_preset(name)`: json.load, 없으면 `FileNotFoundError`
`list_presets()`: glob `*.json`, stem 목록 반환
`delete_preset(name)`: os.remove, 없으면 `FileNotFoundError`

- [ ] **Step 4: 테스트 통과 확인**

```bash
PYTHONPATH=. python3 -m pytest tests/test_preset_store.py -v
```
Expected: 4 passed

- [ ] **Step 5: app.py 엔드포인트 추가**

5개 라우트 추가: GET/POST `/api/presets`, GET/DELETE `/api/presets/<name>`, POST `/api/presets/<name>/overwrite`

- [ ] **Step 6: index.html 프리셋 패널 추가**

출력 패널 위에 접을 수 있는 `<div id="preset-panel">`:
- 왼쪽: 프리셋 목록 `<select id="preset-list">`
- 버튼: 불러오기 / 저장 / 삭제
- 저장 시 이름 입력 `<input id="preset-name">`

- [ ] **Step 7: `presets.js` 구현**

`loadPresetList()`: GET /api/presets → select 갱신
`savePreset()`: POST /api/presets/<name>, 409이면 덮어쓰기 확인 모달 → POST /overwrite
`loadPreset(name)`: GET /api/presets/<name> → app.js의 각 collect 역함수로 폼 채우기
`deletePreset(name)`: DELETE /api/presets/<name>

- [ ] **Step 8: 커밋**

```bash
git add fortinet_config_generator/preset_store.py fortinet_config_generator/static/js/presets.js fortinet_config_generator/app.py fortinet_config_generator/templates/index.html tests/test_preset_store.py
git commit -m "feat: 프리셋 저장/불러오기/삭제 기능 추가"
```

---

### Task 5: 컨피그 diff 뷰어

**Files:**
- Create: `fortinet_config_generator/static/js/diff.js`
- Modify: `fortinet_config_generator/app.py` (`/api/diff` 엔드포인트)
- Modify: `fortinet_config_generator/templates/index.html` (diff 패널)
- Modify: `fortinet_config_generator/static/css/style.css` (diff 스타일)

**Interfaces:**
- Consumes: `/api/generate` 응답 텍스트 (이전/현재 두 버전)
- Produces:
  - `GET /api/diff` body: `{"old": "...", "new": "..."}` → `{"html": "<table>...</table>"}` — Python `difflib.HtmlDiff` 사용
  - 1000줄 초과 시 diff를 500줄 청크로 분할하여 첫 청크만 반환 + `{"truncated": true}`

- [ ] **Step 1: app.py `/api/diff` 엔드포인트 추가**

`difflib.unified_diff(old.splitlines(), new.splitlines(), lineterm="")` 결과를 `{"diff": [...lines]}` 로 반환
1000줄 초과 시 처음 500줄만 반환하고 `"truncated": true` 포함

- [ ] **Step 2: index.html diff 토글 버튼 추가**

출력 패널 버튼 그룹에 `<button onclick="toggleDiff()">Diff 비교</button>` 추가
`<div id="diff-panel" class="d-none">` — 이전 컨피그 / 현재 컨피그 나란히 표시

- [ ] **Step 3: diff.js 구현**

`let prevConfig = ""` — generate() 호출 전에 현재 `#output` 텍스트 저장
`toggleDiff()`: prevConfig와 현재 output을 `/api/diff`로 POST, 결과를 `#diff-panel`에 렌더링
라인별 색상: 추가(`+`) → 초록, 삭제(`-`) → 빨강, 컨텍스트 → 기본

- [ ] **Step 4: style.css diff 스타일 추가**

```css
.diff-add { background: #1a3a1a; color: #7fff7f; }
.diff-del { background: #3a1a1a; color: #ff7f7f; }
.diff-panel { font-family: monospace; font-size: 0.8rem; overflow-x: auto; }
```

- [ ] **Step 5: Playwright로 diff 동작 확인**

인터페이스 하나 추가 → 생성 → 인터페이스 IP 수정 → 다시 생성 → Diff 비교 클릭 → `#diff-panel` 표시 확인

- [ ] **Step 6: 커밋**

```bash
git add fortinet_config_generator/static/js/diff.js fortinet_config_generator/app.py fortinet_config_generator/templates/index.html fortinet_config_generator/static/css/style.css
git commit -m "feat: 컨피그 변경 diff 뷰어 추가"
```

---

### Task 6: UX 개선 — 토스트 알림 및 폼 개선

**Files:**
- Modify: `fortinet_config_generator/static/js/app.js`
- Modify: `fortinet_config_generator/templates/index.html`
- Modify: `fortinet_config_generator/static/css/style.css`

**Interfaces:**
- Consumes: Task 2의 `{"errors": [...]}` 400 응답
- Produces: 토스트 알림 `showToast(msg, type)` — type: "success" | "warning" | "danger"

- [ ] **Step 1: index.html 토스트 컨테이너 추가**

```html
<div id="toast-container" style="position:fixed;top:1rem;right:1rem;z-index:9999"></div>
```

- [ ] **Step 2: app.js `showToast(msg, type)` 구현**

Bootstrap Toast API 사용: `new bootstrap.Toast(el, {delay: 3000}).show()`
색상: success=green border, warning=yellow, danger=red

- [ ] **Step 3: generate() 오류 응답 처리 개선**

400 응답의 `errors` 배열 → 각 항목을 `showToast(err, "danger")` 로 표시
성공 시 `showToast("컨피그 생성 완료", "success")`

- [ ] **Step 4: 폼 항목 삭제 확인 제거**

현재 `rm-btn` 클릭 시 즉시 삭제 → 유지 (확인 불필요, 빠른 UX 우선)

- [ ] **Step 5: 각 카드에 항목 번호 뱃지 추가**

카드 헤더에 `<span class="badge bg-secondary ms-1">#N</span>` — 삭제 후 재번호 매김 없음(현재 동작 유지)

- [ ] **Step 6: Playwright로 토스트 확인**

잘못된 IP 입력 → 생성 클릭 → `#toast-container .toast` 존재 확인

- [ ] **Step 7: 커밋**

```bash
git add fortinet_config_generator/static/js/app.js fortinet_config_generator/templates/index.html fortinet_config_generator/static/css/style.css
git commit -m "feat: 토스트 알림 및 UX 개선"
```

---

### Task 7: 통합 테스트 및 최종 정리

**Files:**
- Create: `tests/test_integration.py`
- Modify: `fortinet_config_generator/generators/__init__.py`

**Interfaces:**
- Consumes: 모든 generator, validator, renderer, preset_store

- [ ] **Step 1: 통합 테스트 작성**

```python
# tests/test_integration.py
import json, pytest
import sys; sys.path.insert(0, "..")
from app import app

@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as c:
        yield c

def test_generate_interface(client):
    r = client.post("/api/generate", json={"interfaces": [{"name": "port1", "ip": "10.0.0.1", "mask": "255.255.255.0"}], "version": "7.2"})
    assert r.status_code == 200
    assert b"config system interface" in r.data

def test_generate_bad_ip(client):
    r = client.post("/api/generate", json={"interfaces": [{"name": "port1", "ip": "999.999.999.999"}], "version": "7.2"})
    assert r.status_code == 400

def test_preset_save_load(client):
    payload = {"interfaces": [{"name": "port1", "ip": "1.2.3.4"}]}
    client.post("/api/presets/testpreset", json=payload)
    r = client.get("/api/presets/testpreset")
    assert r.status_code == 200
    assert json.loads(r.data)["interfaces"][0]["name"] == "port1"

def test_diff_endpoint(client):
    r = client.post("/api/diff", json={"old": "line1\nline2", "new": "line1\nline3"})
    assert r.status_code == 200
    assert b"-line2" in r.data or b"+line3" in r.data
```

- [ ] **Step 2: 전체 테스트 실행**

```bash
PYTHONPATH=. python3 -m pytest tests/ -v
```
Expected: 모든 테스트 통과

- [ ] **Step 3: 최종 Playwright 스모크 테스트**

서버 기동 → 메인 페이지 로드 → 버전 7.2 선택 → 인터페이스 추가 → 프리셋 저장 → 프리셋 불러오기 → 컨피그 생성 → diff 비교 → 다운로드 — 오류 없음 확인

- [ ] **Step 4: 커밋 및 push**

```bash
git add tests/test_integration.py
git commit -m "test: 통합 테스트 추가 및 최종 정리"
git push origin claude/fortinet-config-generator-qDEbQ
```

---

## 작업 순서 요약

| Task | 핵심 deliverable | 선행 조건 |
|---|---|---|
| 1 | 테스트 환경 셋업 | 없음 |
| 2 | 입력 유효성 검사 | Task 1 |
| 3 | 버전별 렌더러 | Task 1 |
| 4 | 프리셋 저장/불러오기 | Task 1, 2 |
| 5 | Diff 뷰어 | Task 3 |
| 6 | UX 개선 | Task 2, 5 |
| 7 | 통합 테스트 | Task 2–6 전체 |
