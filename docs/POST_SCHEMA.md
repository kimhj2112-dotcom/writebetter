# post.json 형식

`posts/<slug>/post.json` — 글 묶음 하나의 정보. 글 본문은 같은 폴더의 `blog.md · youtube.md · lyrics.md · shorts.md · motion.md`(모션그래픽 프롬프트) 에 있다.

```json
{
  "slug": "2026-12-05-stock-beginner-guide",
  "title": "대표 제목 (블로그 제목과 같아도 됨)",
  "topic": "사용자가 준 주제 그대로 (없었으면 파일을 읽고 정한 주제)",
  "inputs": [ "사용자가 넣은 파일 이름 (없으면 빈 배열)" ],
  "date": "2026-12-05",
  "summary": "핵심 메시지 한두 문장",
  "titles": { "blog": "", "youtube": "", "lyrics": "", "shorts": "", "motion": "" },
  "youtube_analysis": {
    "videos": [ { "title": "", "channel": "", "views": "123만회", "length": "15:20", "date": "", "url": "" } ],
    "style": [ "스타일 가이드 한 줄씩" ]
  },
  "sources": [ { "title": "", "publisher": "", "date": "", "url": "" } ],
  "factcheck": { "checked": 0, "fixed": [ "고친 문장 한 줄" ], "removed": [ "뺀 주장 한 줄" ] },
  "review": { "blog": { "score": 4, "note": "" }, "youtube": {}, "lyrics": {}, "shorts": {}, "motion": {} },
  "notes": [ "못 한 것·건너뛴 것" ],
  "saved": { "blog": "2026-12-05T18:00:00" }
}
```

- `saved` 는 사이트의 「저장」 버튼이 채운다 (에이전트는 비워 둔다).
- `research/` 폴더: `input/`(첨부 파일 복사본), `input_summary.md`, `gemini_analysis.md`, `gemini_youtube.md`, `gemini_others.md`, `gemini_blog.md`, `gemini_lyrics.md`, `gemini_shorts.md`, `gemini_motion.md`, `factcheck.md`.
