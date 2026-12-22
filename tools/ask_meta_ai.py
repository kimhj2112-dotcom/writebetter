"""Meta AI(meta.ai)에 질문하고 답을 파일로 저장 — 리눅스 PC용 (Claude in Chrome).

  python tools/ask_meta_ai.py <저장할.md> <질문.txt>
  python tools/ask_meta_ai.py <저장할.md> - < 질문.txt

`claude -p --chrome` 이 평소 쓰는 구글 크롬(Claude 확장 설치·meta.ai 로그인)에 새 탭을 열어
meta.ai 에 묻고, 답을 그대로 옮겨 온 뒤 탭을 닫는다 (writebase 의 collectors/meta_ai.py 와 같은 방식).
크롬이 켜져 있어야 하고, 한 번에 1~3분 걸린다.

윈도우 노트북은 이 스크립트 대신 ego 브라우저를 쓴다 (작업 지시서의 ego 블록).
META_AI_BACKEND=claude-chrome 이면 윈도우에서도 이 방식을 쓴다. 모델은 META_AI_CLAUDE_MODEL (기본 sonnet).

종료 코드: 0 성공 · 1 실패 · 2 이 PC에서 쓸 수 없음(윈도우 또는 claude CLI 없음 → ego 브라우저로)
"""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

META_URL = os.getenv("META_AI_URL", "https://www.meta.ai/")

TASK = """Claude in Chrome 도구로만 작업해. 다른 도구는 쓰지 마.
1) 새 탭을 만들어 {url} 을 연다. 사용자의 다른 탭은 건드리지 않는다.
2) Meta AI 채팅 입력창에 아래 [질문]을 한 글자도 바꾸지 말고 그대로 넣고 전송한다.
3) Meta AI가 웹 검색을 마치고 답을 끝낼 때까지 기다린다(1~2분 걸릴 수 있다). 답이 더 이상 바뀌지 않으면 끝난 것이다.
4) 그 답을 get_page_text 등으로 읽어 처음부터 끝까지 그대로 옮긴다. 링크(URL)도 빠짐없이. 네가 지어내거나 고치거나 보태지 마.
5) 만든 탭을 닫는다.
최종 답은 다른 말 없이 Meta AI의 답 본문만 쓴다.
로그인 창·생년월일 입력·약관 동의 같은 첫 사용 화면이 떠서 질문할 수 없으면 "GATE: <무엇이 떴는지>" 한 줄로만 답한다.
크롬 확장이 연결되지 않아 도구를 쓸 수 없으면 "NOCHROME" 한 줄로만 답한다.

[질문]
{prompt}"""


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    out, src = Path(sys.argv[1]), sys.argv[2]
    prompt = (sys.stdin.read() if src == "-" else Path(src).read_text(encoding="utf-8")).strip()

    backend = os.getenv("META_AI_BACKEND", "ego" if os.name == "nt" else "claude-chrome").strip().lower()
    claude = shutil.which("claude")
    if backend != "claude-chrome" or not claude:
        print("이 PC에서는 ego 브라우저로 meta.ai 에 물어야 합니다" + ("" if claude else " (claude CLI 없음)"))
        return 2

    env = dict(os.environ)
    # .env 의 API 키가 넘어가면 구독 로그인 대신 API 요금으로 돈다. 중첩 실행 표시도 지운다.
    for k in ("ANTHROPIC_API_KEY", "CLAUDECODE", "CLAUDE_CODE_ENTRYPOINT"):
        env.pop(k, None)
    cmd = [
        claude, "-p", "--chrome",
        "--model", os.getenv("META_AI_CLAUDE_MODEL", "sonnet"),
        "--allowedTools", "mcp__claude-in-chrome__*",
        "--output-format", "json",
        "--no-session-persistence",
    ]
    try:
        # 긴 질문은 인자 대신 표준입력으로 넘긴다
        r = subprocess.run(cmd, input=TASK.format(url=META_URL, prompt=prompt), capture_output=True,
                           encoding="utf-8", errors="replace", timeout=600,
                           cwd=tempfile.gettempdir(), env=env)
    except subprocess.TimeoutExpired:
        print("Claude in Chrome 이 시간 안에 meta.ai 답을 가져오지 못했습니다.")
        return 1
    try:
        data = json.loads(r.stdout)
    except json.JSONDecodeError:
        print("claude 실행 실패:", (r.stderr or r.stdout).strip()[-800:])
        return 1
    answer = (data.get("result") or "").strip()
    if data.get("is_error") or not answer:
        print("Claude in Chrome 오류:", answer[:400] or "(빈 답)")
        return 1
    if answer.startswith("NOCHROME"):
        print("크롬 확장 연결 필요 (크롬을 켜고 Claude 확장에 로그인)")
        return 1
    if answer.startswith("GATE"):
        print("크롬의 meta.ai 에서 첫 사용 설정/로그인이 필요합니다:", answer[5:].strip()[:200])
        return 1
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(answer + "\n", encoding="utf-8")
    print(f"저장: {out} ({len(answer)}자)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
