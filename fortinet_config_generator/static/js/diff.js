// diff.js — 컨피그 diff 뷰어 로직

let prevConfig = "";

/**
 * generate() 호출 전에 현재 output 텍스트를 저장한다.
 * app.js의 generate() 함수 시작 시점에 호출된다.
 */
function savePrevConfig() {
  const output = document.getElementById("output");
  if (output) {
    prevConfig = output.textContent || "";
  }
}

/**
 * prevConfig와 현재 output 텍스트를 /api/diff로 POST하고
 * 결과를 #diff-panel에 렌더링한다.
 */
async function toggleDiff() {
  const panel = document.getElementById("diff-panel");
  if (!panel) return;

  // 패널이 이미 열려 있으면 닫는다
  if (!panel.classList.contains("d-none")) {
    panel.classList.add("d-none");
    return;
  }

  const output = document.getElementById("output");
  const currentConfig = output ? (output.textContent || "") : "";

  if (!prevConfig && !currentConfig) {
    showToast("비교할 컨피그가 없습니다.", "warning");
    return;
  }

  if (prevConfig === currentConfig) {
    showToast("변경사항이 없습니다.", "info");
    return;
  }

  try {
    const res = await fetch("/api/diff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ config_a: prevConfig, config_b: currentConfig }),
    });
    if (!res.ok) {
      showToast("Diff 요청 실패: " + res.status, "danger");
      return;
    }
    const result = await res.json();
    renderDiff(result.diff || [], result.truncated || false);
    panel.classList.remove("d-none");
  } catch (e) {
    showToast("Diff 오류: " + e.message, "danger");
  }
}

/**
 * unified diff 라인 배열을 파싱하여 색상 처리된 HTML로 렌더링한다.
 */
function renderDiff(lines, truncated) {
  const container = document.getElementById("diff-content");
  if (!container) return;

  if (lines.length === 0) {
    container.innerHTML = '<span class="text-muted">변경사항이 없습니다.</span>';
    return;
  }

  const fragment = document.createDocumentFragment();
  lines.forEach(function(line) {
    const span = document.createElement("div");
    const escaped = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    if (line.startsWith("+") && !line.startsWith("+++")) {
      span.className = "diff-add";
    } else if (line.startsWith("-") && !line.startsWith("---")) {
      span.className = "diff-del";
    } else if (line.startsWith("@@")) {
      span.className = "diff-hunk";
    } else {
      span.className = "diff-ctx";
    }
    span.innerHTML = escaped;
    fragment.appendChild(span);
  });

  container.innerHTML = "";
  if (truncated) {
    const notice = document.createElement("div");
    notice.className = "text-warning small mb-1";
    notice.textContent = "⚠ 출력이 너무 길어 처음 500줄만 표시합니다.";
    container.appendChild(notice);
  }
  container.appendChild(fragment);
}
