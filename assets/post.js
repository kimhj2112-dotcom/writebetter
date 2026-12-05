// 상세 화면: 글 4종 탭 · 고치기 · 복사 · 구글 드라이브 저장
const slug = new URLSearchParams(location.search).get("slug") || "";
const base = `posts/${encodeURIComponent(slug)}/`;
const text = {}, gem = {}, dirty = {};
let P = {}, cur = new URLSearchParams(location.search).get("tab") || "blog", editing = false, showGem = false;

const fetchText = async (url) => { const r = await fetch(url); return r.ok ? r.text() : ""; };
const label = (k) => KINDS.find((x) => x[0] === k)[1];
const when = (iso) => (iso || "").replace("T", " ").slice(5, 16);

async function load() {
  try { P = await (await fetch(base + "post.json")).json(); }
  catch { $("#head").innerHTML = `<div class="empty">글을 찾지 못했어요: ${esc(slug)}</div>`; observe(); return; }
  document.title = `${P.title} · writebetter`;
  await Promise.all(KINDS.map(async ([k, , f]) => {
    text[k] = await fetchText(base + f);
    gem[k] = await fetchText(base + `research/gemini_${k}.md`);
  }));
  $("#head").innerHTML = `<div class="meta"><span>${esc(P.date)}</span><span>· 주제: ${esc(P.topic)}</span></div>
    <h1 class="title">${esc(P.title)}</h1>${P.summary ? `<p class="lead">${esc(P.summary)}</p>` : ""}`;
  if (!KINDS.some(([k]) => k === cur)) cur = "blog";
  side(); tabs(); show(); observe();
}

function tabs() {
  $("#tabs").innerHTML = KINDS.map(([k, name]) => `<button class="tab" role="tab" data-k="${k}" aria-selected="${k === cur}">${name}<small>${(text[k] || "").length.toLocaleString()}자</small>${P.saved?.[k] ? `<span class="dot" title="드라이브 저장됨"></span>` : ""}${dirty[k] ? `<span class="dirty"> ●</span>` : ""}</button>`).join("");
  document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => {
    if (editing) keep();
    cur = b.dataset.k; editing = false; showGem = false;
    history.replaceState(null, "", `?slug=${encodeURIComponent(slug)}&tab=${cur}`);
    tabs(); show();
  }));
}

function show() {
  const src = showGem ? gem[cur] : text[cur];
  $("#doc").classList.toggle("gem", showGem);
  $("#view").hidden = editing; $("#editor").hidden = !editing;
  if (editing) { $("#editor").value = text[cur] || ""; $("#editor").focus(); }
  else $("#view").innerHTML = src ? md(src) : `<div class="empty">${showGem ? "제미나이 원본이 없어요" : "아직 글이 없어요"}</div>`;
  $("#btnEdit").textContent = editing ? "👀 미리보기" : "✏️ 고치기";
  $("#btnEdit").classList.toggle("on", editing);
  $("#btnGem").classList.toggle("on", showGem);
  $("#btnGem").disabled = editing || !gem[cur];
  $("#btnSave").textContent = `💾 ${label(cur)} 구글 드라이브에 저장`;
  status();
}

function status() {
  const s = P.saved?.[cur];
  $("#saveState").innerHTML = dirty[cur] ? `<span class="dirty">고친 내용이 있어요 — 저장하면 이 PC와 드라이브에 반영돼요</span>`
    : s ? `✓ ${when(s)} 드라이브에 저장됨` : "아직 드라이브에 저장 안 함";
}

function keep() {
  const v = $("#editor").value;
  if (v !== text[cur]) { text[cur] = v; dirty[cur] = true; }
}

function side() {
  const a = P.youtube_analysis || {}, src = P.sources || [], fc = P.factcheck || {}, rv = P.review || {};
  $("#side").innerHTML = `
    ${P.inputs?.length ? `<div class="panel reveal"><h4>📎 넣은 파일</h4><ul>${P.inputs.map((n) => `<li><a href="${base}research/input/${encodeURIComponent(n)}" target="_blank" rel="noopener">${esc(n)}</a></li>`).join("")}</ul></div>` : ""}
    ${a.videos?.length ? `<div class="panel reveal"><h4>📺 분석한 인기 영상 (조회순)</h4><ol>${a.videos.map((v) => `<li>${v.url ? `<a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>` : esc(v.title)}<br><span class="hint">${esc([v.channel, v.views, v.length].filter(Boolean).join(" · "))}</span></li>`).join("")}</ol></div>` : ""}
    ${a.style?.length ? `<div class="panel reveal" style="--d:1"><h4>🎯 따라 쓴 스타일</h4><ul>${a.style.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>` : ""}
    ${src.length ? `<div class="panel reveal" style="--d:2"><h4>📚 확인한 출처 ${src.length}개</h4><ol>${src.map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title || s.url)}</a>${s.publisher ? ` <span class="hint">${esc(s.publisher)}</span>` : ""}</li>`).join("")}</ol></div>` : ""}
    ${(fc.fixed?.length || fc.removed?.length) ? `<div class="panel reveal" style="--d:3"><h4>🔎 사실 확인</h4><ul>${(fc.fixed || []).map((x) => `<li>고침: ${esc(x)}</li>`).join("")}${(fc.removed || []).map((x) => `<li>뺌: ${esc(x)}</li>`).join("")}</ul></div>` : ""}
    ${Object.keys(rv).length ? `<div class="panel reveal" style="--d:4"><h4>⭐ 평가</h4><ul>${KINDS.filter(([k]) => rv[k]?.score).map(([k, n]) => `<li>${n} ${"★".repeat(rv[k].score)} — ${esc(rv[k].note || "")}</li>`).join("")}</ul></div>` : ""}
    ${P.notes?.length ? `<div class="panel reveal" style="--d:5"><h4>📝 메모</h4><ul>${P.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>` : ""}`;
}

async function save(kinds) {
  if (editing) keep();
  const contents = {};
  kinds.forEach((k) => { if (dirty[k]) contents[k] = text[k]; });
  const btns = [$("#btnSave"), $("#btnSaveAll")]; btns.forEach((b) => (b.disabled = true));
  try {
    const r = await post("api/save", { slug, kinds, contents });
    r.saved.forEach((s) => { (P.saved ||= {})[s.kind] = r.at; dirty[s.kind] = false; });
    toast(`구글 드라이브 writebetter 폴더에 저장했어요 · ${r.saved.map((s) => s.label).join(", ")}`);
  } catch (e) { toast(`저장 실패: ${e.message}`); }
  finally { btns.forEach((b) => (b.disabled = false)); tabs(); show(); }
}

$("#btnSave").addEventListener("click", (e) => { ripple(e); save([cur]); });
$("#btnSaveAll").addEventListener("click", (e) => { ripple(e); save(KINDS.map(([k]) => k)); });
$("#btnEdit").addEventListener("click", () => { if (editing) keep(); editing = !editing; showGem = false; tabs(); show(); });
$("#btnGem").addEventListener("click", () => { showGem = !showGem; show(); });
$("#btnCopy").addEventListener("click", () => { if (editing) keep(); copyText(showGem ? gem[cur] : text[cur] || ""); });
$("#editor").addEventListener("input", () => { const first = !dirty[cur]; keep(); if (first) { tabs(); status(); } });
addEventListener("beforeunload", (e) => { if (editing) keep(); if (Object.values(dirty).some(Boolean)) e.preventDefault(); });
load();
