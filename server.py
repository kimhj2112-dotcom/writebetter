"""writebetter 로컬 서버 — 글 제작 작업실.

  python server.py            → http://localhost:8775
  환경변수 WRITEBETTER_HOST=0.0.0.0  → 폰(Tailscale)에서도 접속 (버튼이 에이전트를 실행하므로 신뢰하는 망에서만)

API
  GET  /api/posts    posts/index.json
  GET  /api/jobs     작업 목록 (+ Paseo 에이전트 상태)
  GET  /api/health   provider · mode · 구글 드라이브 폴더 연결 여부
  POST /api/make     {"topic": "주제", "force": false, "files": [{"name": "자료.pdf", "data": "<base64>"}]}
                     주제 또는 파일 중 하나는 있어야 한다. 파일은 data/input-<job_id>/ 에 저장되고 에이전트가 먼저 읽는다
                     → Paseo로 Claude 글 제작 에이전트 실행 (제미나이 유튜브 분석·초안 → 자료조사·인용 → 개선본 4종)
  POST /api/save     {"slug": "...", "kinds": ["blog", ...], "contents": {"blog": "고친 글"}}
                     → (고친 글이 있으면 먼저 이 PC에 저장하고) 구글 드라이브 writebetter 폴더로 복사
"""
import base64
import binascii
import json
import os
import re
import shutil
import subprocess
import sys
import threading
import time
import uuid
from datetime import datetime
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "tools"))
from common import DRIVE_DIR, INDEX_FILE, JOBS_FILE, KINDS, POSTS, ROOT, read_json, write_json  # noqa: E402

HOST = os.environ.get("WRITEBETTER_HOST", "127.0.0.1")
PORT = int(os.environ.get("WRITEBETTER_PORT", "8775"))
PROVIDER = os.environ.get("WRITEBETTER_PROVIDER", "claude")
# 기본 "auto" = 결제가 아니면 묻지 않고 끝까지 (makeshort 와 같게). 매번 허가를 받으려면 WRITEBETTER_MODE=default
MODE = os.environ.get("WRITEBETTER_MODE", "auto")
if MODE == "default":
    MODE = ""
PROMPTS = ROOT / "prompts"


# 에이전트가 쓸 브라우저 — 윈도우 노트북은 ego 브라우저, 리눅스 PC는 Claude in Chrome.
# 환경변수 AGENT_BROWSER=ego|chrome 으로 바꿀 수 있다.
AGENT_BROWSER = os.environ.get("AGENT_BROWSER") or ("ego" if os.name == "nt" else "chrome")


def pick_browser(text):
    """프롬프트의 <!--ego-->…<!--/ego--> · <!--chrome-->…<!--/chrome--> 중 이 PC 쪽만 남긴다."""
    drop = "chrome" if AGENT_BROWSER == "ego" else "ego"
    text = re.sub(rf"<!--{drop}-->\n.*?<!--/{drop}-->\n", "", text, flags=re.S)
    return re.sub(rf"<!--/?{AGENT_BROWSER}-->\n", "", text)
ACTIVE = {"queued", "analyzing", "drafting", "research", "writing", "reviewing"}
SLUG_RE = re.compile(r"^[0-9]{4}-[0-9]{2}-[0-9]{2}-[a-z0-9-]+$")
# 첨부 파일: 에이전트(Claude)가 읽을 수 있는 형식만 받는다
TEXT_EXTS = {".txt", ".md", ".markdown", ".csv", ".json", ".srt", ".html", ".htm"}
INPUT_EXTS = TEXT_EXTS | {".pdf", ".docx", ".pptx", ".xlsx", ".png", ".jpg", ".jpeg", ".webp", ".gif"}
MAX_FILES, MAX_FILE_MB, MAX_BODY_MB = 10, 20, 60
FEATURES = ["files", "text-utf8"]  # 화면이 서버 버전을 확인하는 데 쓴다 (예전 서버가 떠 있으면 알려 준다)


def to_utf8(data):
    """한국어 Windows 메모장 파일(CP949/ANSI)·UTF-16·BOM 을 UTF-8 로 바꾼다 — 에이전트가 글자 깨짐 없이 읽도록."""
    if data[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return data.decode("utf-16").encode("utf-8")
    for enc in ("utf-8-sig", "cp949"):
        try:
            return data.decode(enc).encode("utf-8")
        except UnicodeDecodeError:
            pass
    return data.decode("utf-8", errors="replace").encode("utf-8")
lock = threading.Lock()


def paseo_cmd():
    """Windows에서는 paseo.cmd 대신 node로 직접 실행 (한글 인자 깨짐 방지)."""
    if os.name == "nt":
        js = Path(os.environ.get("APPDATA", "")) / "npm" / "node_modules" / "@getpaseo" / "cli" / "bin" / "paseo"
        node = shutil.which("node")
        if js.is_file() and node:
            return [node, "--disable-warning=DEP0040", str(js)]
    exe = shutil.which("paseo")
    if not exe:
        raise RuntimeError("paseo CLI를 찾지 못했습니다 (npm install -g @getpaseo/cli)")
    return [exe]


def run_paseo(args, timeout=60):
    r = subprocess.run(paseo_cmd() + args, capture_output=True, timeout=timeout,
                       encoding="utf-8", errors="replace", cwd=str(ROOT))
    if r.returncode != 0:
        raise RuntimeError((r.stderr or r.stdout).strip()[:800])
    return r.stdout


_agent_cache = {"t": 0, "data": {}}


def agent_statuses():
    if time.time() - _agent_cache["t"] < 5:
        return _agent_cache["data"]
    data = {}
    try:
        out = run_paseo(["ls", "-a", "--json", "--label", "app=writebetter"], timeout=20)
        for a in json.loads(out or "[]"):
            data[a["id"]] = a.get("status")
            data[a.get("shortId", "")] = a.get("status")
    except Exception as e:  # paseo 데몬이 꺼져 있어도 사이트는 돈다
        data["_error"] = str(e)
    _agent_cache.update(t=time.time(), data=data)
    return data


def jobs_view():
    jobs = read_json(JOBS_FILE, [])
    st = agent_statuses()
    for j in jobs:
        if j.get("agent_id"):
            j["agent_status"] = st.get(j["agent_id"], "unknown")
            if j.get("status") in ACTIVE and j["agent_status"] not in ("running", "initializing", "unknown"):
                j["stale"] = True
    return sorted(jobs, key=lambda j: j.get("created", ""), reverse=True)


def new_job_id():
    return datetime.now().strftime("%Y%m%d-%H%M%S-") + uuid.uuid4().hex[:4]


def clean_filename(name, used):
    name = Path(str(name)).name
    stem, ext = os.path.splitext(name)
    stem = re.sub(r'[\\/:*?"<>|\x00-\x1f]+', " ", stem).strip(" .")[:60] or "file"
    out, n = stem + ext.lower(), 2
    while out in used:
        out, n = f"{stem}-{n}{ext.lower()}", n + 1
    used.add(out)
    return out


def decode_files(files):
    """[{name, data(base64)}] → [(파일이름, bytes)]. 문제가 있으면 ValueError(한국어 메시지)."""
    if not isinstance(files, list):
        return []
    if len(files) > MAX_FILES:
        raise ValueError(f"파일은 {MAX_FILES}개까지 넣을 수 있어요")
    out, used = [], set()
    for f in files:
        if not isinstance(f, dict):
            continue
        name = str(f.get("name") or "")
        ext = os.path.splitext(name)[1].lower()
        if ext not in INPUT_EXTS:
            raise ValueError(f"읽을 수 없는 형식이에요: {name} (txt·md·pdf·docx·pptx·xlsx·csv·이미지)")
        try:
            data = base64.b64decode(str(f.get("data") or ""), validate=True)
        except (binascii.Error, ValueError):
            raise ValueError(f"파일을 읽지 못했어요: {name}")
        if not data:
            raise ValueError(f"빈 파일이에요: {name}")
        if len(data) > MAX_FILE_MB * 1024 * 1024:
            raise ValueError(f"{name} 이(가) {MAX_FILE_MB}MB 보다 커요")
        if ext in TEXT_EXTS:
            data = to_utf8(data)
        out.append((clean_filename(name, used), data))
    return out


def inputs_block(job_id, saved):
    if not saved:
        return "(없음 — 주제만으로 진행)"
    rel = f"data/input-{job_id}"
    return "\n".join([f"폴더 `{rel}/` 에 사용자가 넣은 파일 {len(saved)}개:"] +
                      [f"  - `{rel}/{n}` ({max(1, size // 1024)}KB)" for n, size in saved])


def launch(topic, force=False, files=()):
    with lock:
        jobs = read_json(JOBS_FILE, [])
        st = agent_statuses()
        running = [j for j in jobs if j.get("status") in ACTIVE
                   and st.get(j.get("agent_id", ""), "running") == "running"]
        if running and not force:
            return 409, {"error": "이미 진행 중인 작업이 있습니다", "job": running[-1]}
        job_id = new_job_id()
        saved = []
        if files:
            folder = ROOT / "data" / f"input-{job_id}"
            folder.mkdir(parents=True, exist_ok=True)
            for name, data in files:
                (folder / name).write_bytes(data)
                saved.append((name, len(data)))
        prompt = pick_browser((PROMPTS / "make_writing.md").read_text(encoding="utf-8"))
        for k, v in {"JOB_ID": job_id, "DATE": datetime.now().strftime("%Y-%m-%d"),
                     "TOPIC": topic or "(없음 — 첨부 파일을 읽고 정한다)", "INPUTS": inputs_block(job_id, saved)}.items():
            prompt = prompt.replace("{{" + k + "}}", v)
        title = topic or f"파일 {len(saved)}개: {saved[0][0]}"
        job = {"id": job_id, "status": "queued", "topic": topic or f"📎 {', '.join(n for n, _ in saved)}",
               "inputs": [n for n, _ in saved], "created": datetime.now().isoformat(timespec="seconds")}
        try:
            out = run_paseo([
                "run", "--no-wait", "--json", "--provider", PROVIDER,
                *(["--mode", MODE] if MODE else []),
                "--title", f"writebetter · {title[:40]} · {job_id[:13]}",
                "--label", "app=writebetter", "--label", f"job={job_id}",
                "--cwd", str(ROOT), prompt,
            ], timeout=90)
            info = json.loads(out[out.find("{"):]) if "{" in out else {}
            job["agent_id"] = info.get("agentId") or info.get("id") or ""
            job["mode"] = MODE or "default"
        except Exception as e:
            job["status"] = "failed"
            job["log"] = [f"Paseo 실행 실패: {e}"]
        jobs.append(job)
        write_json(JOBS_FILE, jobs)
        _agent_cache["t"] = 0
        return (201 if job["status"] != "failed" else 502), job


def safe_name(s):
    return re.sub(r'[\\/:*?"<>|\r\n\t]+', " ", s).strip()[:60] or "글"


def save_to_drive(slug, kinds, contents):
    """고친 글을 먼저 이 PC에 쓰고, 구글 드라이브 writebetter 폴더로 복사한다."""
    folder = POSTS / slug
    pj = folder / "post.json"
    post = read_json(pj, {})
    if not DRIVE_DIR.parent.is_dir():
        return 503, {"error": f"구글 드라이브를 찾지 못했어요 ({DRIVE_DIR.parent}). 구글 드라이브 앱이 켜져 있는지 확인해 주세요"}
    DRIVE_DIR.mkdir(exist_ok=True)
    prefix = f"{post.get('date', slug[:10])}_{safe_name(post.get('topic') or post.get('title') or slug)}"
    saved, now = [], datetime.now().isoformat(timespec="seconds")
    with lock:
        for k in kinds:
            label, fname = KINDS[k]
            src = folder / fname
            text = contents.get(k)
            if isinstance(text, str) and text.strip():
                src.write_text(text.replace("\r\n", "\n"), encoding="utf-8")
            if not src.is_file():
                continue
            dest = DRIVE_DIR / f"{prefix}_{label}.md"
            shutil.copyfile(src, dest)
            post.setdefault("saved", {})[k] = now
            saved.append({"kind": k, "label": label, "file": dest.name})
        write_json(pj, post)
    subprocess.run([sys.executable, str(ROOT / "tools" / "build_index.py")], cwd=str(ROOT), capture_output=True)
    if not saved:
        return 400, {"error": "저장할 글이 없어요"}
    return 200, {"saved": saved, "folder": str(DRIVE_DIR), "at": now}


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
                      ".md": "text/plain; charset=utf-8", ".json": "application/json; charset=utf-8"}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=str(ROOT), **kw)

    def log_message(self, fmt, *args):
        if args and "/api/" in str(args[0]):
            return
        super().log_message(fmt, *args)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        if n > MAX_BODY_MB * 1024 * 1024:
            self.rfile.read(n)
            return {"_too_big": True}
        try:
            return json.loads(self.rfile.read(n) or b"{}")
        except (json.JSONDecodeError, UnicodeDecodeError):
            return {}

    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/posts":
            return self.send_json(200, read_json(INDEX_FILE, {"posts": []}))
        if path == "/api/health":
            return self.send_json(200, {"provider": PROVIDER, "mode": MODE or "default",
                                        "drive": str(DRIVE_DIR), "drive_ok": DRIVE_DIR.parent.is_dir(),
                                        "features": FEATURES, "pid": os.getpid()})
        if path == "/api/jobs":
            return self.send_json(200, {"jobs": jobs_view()})
        if path.startswith(("/.git", "/data/", "/prompts/", "/tools/", "/.claude")) or path.endswith((".py", ".bat")):
            return self.send_error(404)
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?")[0]
        b = self.body()
        if b.get("_too_big"):
            return self.send_json(413, {"error": f"한 번에 {MAX_BODY_MB}MB 까지만 보낼 수 있어요"})
        if path == "/api/make":
            topic = (b.get("topic") or "").strip()[:200]
            try:
                files = decode_files(b.get("files"))
            except ValueError as e:
                return self.send_json(400, {"error": str(e)})
            if not topic and not files:
                return self.send_json(400, {"error": "주제를 입력하거나 파일을 넣어 주세요"})
            code, data = launch(topic, bool(b.get("force")), files)
            return self.send_json(code, data)
        if path == "/api/save":
            slug = b.get("slug") or ""
            if not SLUG_RE.match(slug) or not (POSTS / slug / "post.json").is_file():
                return self.send_json(400, {"error": f"없는 글입니다: {slug}"})
            kinds = [k for k in (b.get("kinds") or []) if k in KINDS]
            if not kinds:
                return self.send_json(400, {"error": "저장할 글을 고르세요"})
            contents = b.get("contents") if isinstance(b.get("contents"), dict) else {}
            try:
                code, data = save_to_drive(slug, kinds, contents)
            except OSError as e:
                code, data = 500, {"error": f"저장 실패: {e}"}
            return self.send_json(code, data)
        return self.send_error(404)


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    # Windows 는 allow_reuse_address 가 켜져 있으면 같은 포트에 서버가 겹쳐 뜬다 (예전 서버가 요청을 가로챔). 막는다.
    ThreadingHTTPServer.allow_reuse_address = os.name != "nt"
    try:
        srv = ThreadingHTTPServer((HOST, PORT), Handler)
    except OSError:
        print(f"이미 {PORT} 번 포트에 writebetter 서버가 떠 있어요.")
        print("코드를 고친 뒤라면 그 서버 창을 닫고 start.bat 을 다시 실행하세요. (그냥 쓰려면 브라우저에서 http://localhost:%d)" % PORT)
        sys.exit(1)
    print(f"writebetter → http://{'localhost' if HOST == '127.0.0.1' else HOST}:{PORT}")
    srv.serve_forever()
