"""제미나이 CLI 에 질문하고 답을 파일로 저장 (웹검색 도구 사용 가능).

  python tools/ask_gemini.py <저장할.md> <질문.txt>      질문이 길면 파일로
  python tools/ask_gemini.py <저장할.md> - < 질문.txt     표준입력도 된다

GEMINI_API_KEY 는 환경변수에서 CLI 가 읽는다 (여기에 적지 않는다). 종료 코드: 0 성공 · 1 실패 · 2 CLI 없음
"""
import shutil
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

if len(sys.argv) != 3:
    sys.exit(__doc__)
out, src = Path(sys.argv[1]), sys.argv[2]
prompt = sys.stdin.read() if src == "-" else Path(src).read_text(encoding="utf-8")

exe = shutil.which("gemini")
if not exe:
    print("gemini CLI 없음 (npm i -g @google/gemini-cli)")
    sys.exit(2)
sys.path.insert(0, str(Path(__file__).resolve().parent))
import gemini_gate as gate  # noqa: E402
if not gate.free_key_set():  # 지금 GEMINI_API_KEY 는 결제가 붙어 있어 돈이 든다 → 브라우저 제미나이(무료)로 넘어가게
    print("무료 제미나이 키가 아직 없어서 CLI 를 쓰지 않아요 (결제 키라 돈이 들어요) → 브라우저 제미나이로")
    sys.exit(2)

# 긴 질문은 인자 대신 표준입력으로 넘긴다 (Windows 명령줄 길이·한글 깨짐 방지)
r = subprocess.run([exe, "--skip-trust", "-p", "아래 표준입력의 지시를 따라 답해줘."], input=prompt,
                   capture_output=True, encoding="utf-8", errors="replace", timeout=900)
lines = [l for l in (r.stdout or "").splitlines()
         if not l.startswith(("Warning: Windows", "Warning: True color", "Ripgrep is not available"))]
text = "\n".join(lines).strip()
if r.returncode != 0 or not text:
    print("제미나이 실패:", (r.stderr or r.stdout)[-800:])
    sys.exit(1)
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(text + "\n", encoding="utf-8")
print(f"저장: {out} ({len(text)}자)")
