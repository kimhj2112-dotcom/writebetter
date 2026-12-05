"""posts/*/post.json 검사 후 posts/index.json 생성. 사용: python tools/build_index.py"""
import sys

from common import INDEX_FILE, KINDS, POSTS, read_json, write_json

REQUIRED = ["slug", "title", "topic", "date"]
errors, items = [], []
for pj in sorted(POSTS.glob("*/post.json")):
    folder = pj.parent
    p = read_json(pj, None)
    if p is None:
        errors.append(f"{pj}: JSON 읽기 실패")
        continue
    for k in REQUIRED:
        if not p.get(k):
            errors.append(f"{folder.name}: 필수 '{k}' 없음")
    if p.get("slug") and p["slug"] != folder.name:
        errors.append(f"{folder.name}: slug 가 폴더 이름과 다름")
    pieces = {}
    for k, (_, fname) in KINDS.items():
        f = folder / fname
        if f.is_file():
            pieces[k] = len(f.read_text(encoding="utf-8"))
        else:
            errors.append(f"{folder.name}: {fname} 없음")
    items.append({
        "slug": folder.name,
        "title": p.get("title"),
        "topic": p.get("topic"),
        "date": p.get("date"),
        "summary": p.get("summary", ""),
        "pieces": pieces,
        "sources": len(p.get("sources") or []),
        "inputs": len(p.get("inputs") or []),
        "saved": p.get("saved", {}),
    })
items.sort(key=lambda p: (p.get("date") or "", p["slug"]), reverse=True)
write_json(INDEX_FILE, {"posts": items})
print(f"글 묶음 {len(items)}개 → {INDEX_FILE}")
if errors:
    print("\n오류:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
