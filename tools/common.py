"""공용 경로·입출력 (writebetter)."""
import json
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS = ROOT / "posts"
DATA = ROOT / "data"
JOBS_FILE = DATA / "jobs.json"
INDEX_FILE = POSTS / "index.json"
# 구글 드라이브 데스크톱 앱이 G: 로 연결돼 있다. 다른 곳이면 WRITEBETTER_DRIVE 로 바꾼다.
DRIVE_DIR = Path(os.environ.get("WRITEBETTER_DRIVE", "G:/내 드라이브/writebetter" if os.name == "nt" else Path.home() / "GoogleDrive" / "writebetter"))

# 글 종류: 키 → (화면 이름, 파일 이름)
KINDS = {
    "blog": ("블로그글", "blog.md"),
    "youtube": ("유튜브대본", "youtube.md"),
    "lyrics": ("노래가사", "lyrics.md"),
    "shorts": ("쇼츠대본", "shorts.md"),
    "motion": ("모션그래픽프롬프트", "motion.md"),
}

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")


def read_json(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return default


def write_json(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    os.replace(tmp, path)
