# writebetter · 글 제작 작업실

주제를 넣고 **글 만들기** 한 번 → Paseo가 Claude 에이전트를 실행 → **제미나이**가 유튜브 조회수 상위 영상을 분석해 같은 스타일로 초안(15분 유튜브대본 · 노래가사 · 쇼츠대본 · 블로그글)을 쓰고 → Claude가 **content-research-writer** 스킬로 자료를 조사·인용해 → 개선된 **블로그글 · 유튜브대본 · 노래가사 · 쇼츠대본** 4종 + 대본 장면에 맞춘 **모션그래픽 프롬프트**. 상세 화면의 **저장**을 누르면 구글 드라이브 `writebetter` 폴더에 들어간다.

makeshort(버튼 → Paseo → Claude, 진행 상황 · 목록 · 상세 화면) 형식을 그대로 따랐다.

## 실행
`start.bat` 더블클릭 (또는 `python server.py`) → http://localhost:8775

필요한 것: Python 3.10+, Node + Paseo CLI(`npm i -g @getpaseo/cli`, 데몬 실행 중), 제미나이 CLI(`npm i -g @google/gemini-cli`, 환경변수 `GEMINI_API_KEY`), 구글 드라이브 데스크톱 앱(G: 드라이브), `~/.claude/skills/content-research-writer`.

| 환경변수 | 기본값 | 설명 |
|---|---|---|
| `WRITEBETTER_PORT` | 8775 | |
| `WRITEBETTER_HOST` | 127.0.0.1 | `0.0.0.0` 이면 폰(Tailscale)에서 접속. 버튼이 에이전트를 실행하므로 신뢰하는 망에서만 |
| `WRITEBETTER_PROVIDER` | claude | Paseo provider |
| `WRITEBETTER_MODE` | auto | `default` 면 에이전트가 명령마다 Paseo 앱에서 허가를 묻는다 |
| `WRITEBETTER_DRIVE` | `G:/내 드라이브/writebetter` | 저장 폴더 |

## 파일 넣기
주제 칸 옆 **📎 파일**, 끌어다 놓기, **Ctrl+V**(복사한 파일·캡처 이미지)로 자료를 넣을 수 있다. 주제 칸에 여러 줄 글이나 200자 넘는 글을 붙여넣으면 `붙여넣은 글 N.md/txt` 파일로 들어간다. 탐색기에서 복사(Ctrl+C)한 파일은 브라우저가 내용을 주지 않아서, 붙여넣으면 파일 고르기 창이 열린다 (끌어다 놓기는 화면 어디든 된다).
- 받는 형식: txt · md · markdown · csv · json · srt · html · pdf · docx · pptx · xlsx · png · jpg · webp · gif (한 번에 10개, 파일당 20MB)
- 주제를 비우면 에이전트가 파일을 읽고 주제를 정한다. 둘 다 있으면 주제 중심 + 파일을 1차 자료로.
- 파일은 `data/input-<작업ID>/` 에 저장되고, 에이전트가 `posts/<slug>/research/input/` 으로 복사해 `input_summary.md` 로 요약한다.

## 저장
상세 화면에서 탭(블로그글 · 유튜브대본 · 노래가사 · 쇼츠대본 · 모션그래픽)마다 **💾 저장**, 또는 **모두 저장**.
「✏️ 고치기」로 고친 내용은 저장할 때 이 PC의 원본에도 반영된다. 드라이브 파일 이름: `날짜_주제_블로그글.md` 처럼.
「🔍 제미나이 원본」으로 제미나이 첫 초안과 비교할 수 있다.

## 구조
```
index.html / post.html     메인(글 만들기·진행 상황·목록) / 상세(글 4종 탭·고치기·저장)
assets/                    style.css, common.js(작은 마크다운 렌더러 포함), app.js, post.js
server.py                  정적 서버 + API (/api/make → paseo run · /api/save → 구글 드라이브 복사)
prompts/make_writing.md    제작 에이전트 지시서 ← 흐름을 바꾸려면 여기를 고친다
docs/WRITING_RULES.md      글쓰기 규칙 (분량·구성·인용·평가)
docs/POST_SCHEMA.md        post.json 형식
tools/ask_gemini.py        제미나이 CLI 호출 (웹검색 포함) → 답을 md 로 저장
tools/ask_meta_ai.py       Meta AI(쓰레드·인스타) — 리눅스: claude -p --chrome 으로 크롬의 meta.ai 에 질문 → md 저장
                           윈도우: 에이전트가 ego 브라우저로 직접 (AGENT_BROWSER · META_AI_BACKEND 로 바꿀 수 있음)
tools/job.py · build_index.py
posts/<slug>/              post.json, blog.md, youtube.md, lyrics.md, shorts.md, motion.md, research/
data/jobs.json             작업 상태 (git 제외)
```
