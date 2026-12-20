// 메인 화면: 글 만들기 버튼 · 진행 상황 · 완성된 글
let serverOk = true;
let lastDone = null;

async function loadPosts() {
  let list = [];
  try { list = (await api("api/posts")).posts; }
  catch { serverOk = false; try { list = (await (await fetch("posts/index.json")).json()).posts; } catch {} }
  $("#count").textContent = `${list.length}묶음`;
  $("#grid").innerHTML = list.length ? list.map((p, i) => `
    <a class="card reveal" style="--d:${i}" href="post.html?slug=${encodeURIComponent(p.slug)}">
      <div class="top"></div>
      <div class="body">
        <div class="meta"><span>${esc(p.date)}</span><span>· 출처 ${p.sources || 0}개</span>${p.inputs ? `<span>· 📎 파일 ${p.inputs}개</span>` : ""}</div>
        <h3>${esc(p.title)}</h3>
        ${p.summary ? `<div class="sum">${esc(p.summary)}</div>` : ""}
        <div class="kinds">${KINDS.map(([k, label]) => `<span class="chip k ${p.saved?.[k] ? "saved" : ""}"><b>${label}</b>${(p.pieces?.[k] || 0).toLocaleString()}자${p.saved?.[k] ? " ✓" : ""}</span>`).join("")}</div>
      </div>
    </a>`).join("") : `<div class="empty">아직 완성된 글이 없어요. 위에 주제를 넣고 <b>글 만들기</b>를 눌러 보세요.</div>`;
  const first = list[0];
  if (first) {
    let intro = first.summary || "";
    try {
      const t = await (await fetch(`posts/${encodeURIComponent(first.slug)}/blog.md`)).text();
      intro = t.split("\n").filter((l) => l.trim() && !/^[#>|]/.test(l)).slice(0, 4).join(" ").replace(/\*\*|\[\d+\]/g, "");
    } catch {}
    $("#heroPaper").innerHTML = `<div class="k">최근 블로그글 · ${esc(first.date)}</div><h3>${esc(first.title)}</h3><p>${esc(intro)}<span class="caret"></span></p>`;
    $("#heroPaper").onclick = () => (location.href = `post.html?slug=${encodeURIComponent(first.slug)}`);
    $("#heroPaper").style.cursor = "pointer";
  }
  observe();
}

function jobHtml(j) {
  const st = j.status || "queued";
  const idx = STEPS.indexOf(st);
  const cls = j.stale ? "stale" : st === "done" ? "done" : st === "failed" ? "failed" : "active";
  const sub = j.stale ? `에이전트가 '${esc(j.agent_status)}' 상태로 멈췄어요 — Paseo 앱에서 확인하세요`
    : `${LABEL[st] || st}${j.agent_id ? ` · Paseo ${esc(j.agent_id.slice(0, 7))}` : ""} · ${esc((j.updated || j.created || "").replace("T", " "))}`;
  const log = (j.log || []).slice(-1).map((l) => `<div class="s">${esc(l)}</div>`).join("");
  const link = st === "done" && j.slug ? `<a class="btn" href="post.html?slug=${encodeURIComponent(j.slug)}">보기</a>` : "";
  return `<div class="job ${cls}"><span class="pulse"></span>
    <div><div class="t">글 제작 · ${esc(j.topic || "")}</div><div class="s">${sub}</div>${log}
    <div class="steps-bar">${STEPS.slice(0, -1).map((_, i) => `<i class="${i <= idx ? "on" : ""}"></i>`).join("")}</div></div>${link}</div>`;
}

async function loadJobs() {
  if (!serverOk) { $("#makeHint").textContent = "서버 없이 열려 있어요 — start.bat 으로 실행하면 글 만들기가 켜집니다"; $("#btnMake").disabled = true; return; }
  const { jobs } = await api("api/jobs");
  const active = jobs.filter((j) => ACTIVE.has(j.status) && !j.stale);
  const recentFail = jobs.find((j) => j.status === "failed" && !dismissed.has(j.id) && Date.now() - new Date(j.updated || j.created) < 30 * 60e3);
  shownFail = active.length ? null : recentFail?.id || null;
  $("#jobs").innerHTML = [...active, ...(active.length || !recentFail ? [] : [recentFail])].map(jobHtml).join("");
  const running = active.length > 0;
  $("#btnMake").classList.toggle("busy", running);
  $("#makeHint").textContent = running ? "Claude가 쓰는 중이에요. 진행 상황이 아래에 실시간으로 보입니다." : "누르면 Paseo에서 Claude 에이전트가 시작됩니다 (15~30분)";
  const cur = active[0]?.status;
  document.querySelectorAll("#pipeline li").forEach((li) => li.classList.toggle("on", li.dataset.s === cur));
  const done = new Set(jobs.filter((j) => j.status === "done").map((j) => j.id));
  if (lastDone && [...done].some((id) => !lastDone.has(id))) { toast("글이 완성됐어요!"); loadPosts(); }
  lastDone = done;
  clearTimeout(loadJobs.t); loadJobs.t = setTimeout(() => loadJobs().catch(() => {}), running ? 4000 : 15000);
}

// ── 파일 넣기: 📎 버튼 · 끌어다 놓기 · Ctrl+V (파일·이미지·긴 글) ──
const EXTS = ["txt", "md", "markdown", "csv", "json", "srt", "html", "htm", "pdf", "docx", "pptx", "xlsx", "png", "jpg", "jpeg", "webp", "gif"];
const MAX_FILES = 10, MAX_MB = 20, LONG_TEXT = 200;
let attached = [], pasteN = 0;
const kb = (n) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))}KB` : `${(n / 1048576).toFixed(1)}MB`);

function addFiles(list) {
  for (let f of list) {
    const ext = (f.name.split(".").pop() || "").toLowerCase();
    if (!EXTS.includes(ext)) { toast(`읽을 수 없는 형식이에요: ${f.name}`); continue; }
    if (f.size > MAX_MB * 1048576) { toast(`${f.name} 이(가) ${MAX_MB}MB 보다 커요`); continue; }
    if (attached.length >= MAX_FILES) { toast(`파일은 ${MAX_FILES}개까지 넣을 수 있어요`); break; }
    // 클립보드 이미지는 이름이 모두 image.png 라 번호를 붙인다
    if (/^image\.(png|jpe?g|gif|webp)$/i.test(f.name)) f = new File([f], `붙여넣은 이미지 ${++pasteN}.${ext}`, { type: f.type });
    if (attached.some((a) => a.name === f.name && a.size === f.size)) continue;
    attached.push(f);
  }
  drawFiles();
}

function drawFiles() {
  $("#files").innerHTML = attached.map((f, i) => `<span class="file">📄 ${esc(f.name)} <small>${kb(f.size)}</small><button type="button" data-i="${i}" aria-label="${esc(f.name)} 빼기">✕</button></span>`).join("");
  document.querySelectorAll("#files button").forEach((b) => b.addEventListener("click", () => { attached.splice(+b.dataset.i, 1); drawFiles(); }));
  $("#topic").placeholder = attached.length ? "주제 (비우면 파일을 읽고 정해요)" : "주제를 입력하거나 파일을 붙여넣으세요 (Ctrl+V · 끌어다 놓기)";
}

const toBase64 = (f) => new Promise((ok, bad) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = () => bad(new Error(`${f.name} 을(를) 읽지 못했어요`));
  r.readAsDataURL(f);
});

$("#btnAttach").addEventListener("click", () => $("#fileIn").click());
$("#fileIn").addEventListener("change", (e) => { addFiles(e.target.files); e.target.value = ""; });
const zone = $("#dropZone");
const hasFiles = (e) => [...(e.dataTransfer?.types || [])].includes("Files");
// 화면 어디에 놓아도 받는다 (입력 칸 밖에 놓으면 브라우저가 md 파일을 새 탭으로 열어 버리던 문제)
["dragenter", "dragover"].forEach((t) => document.addEventListener(t, (e) => { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; zone.classList.add("over"); } }));
document.addEventListener("dragleave", (e) => { if (!e.relatedTarget) zone.classList.remove("over"); });
document.addEventListener("drop", (e) => { zone.classList.remove("over"); if (!hasFiles(e)) return; e.preventDefault(); addFiles(e.dataTransfer.files); toast(`파일 ${e.dataTransfer.files.length}개를 넣었어요`); });

const PATH_RE = /^\s*(?:file:\/\/\/?|[a-zA-Z]:\\|\\\\)\S.*\.[a-z0-9]{1,8}\s*$/i;
const LINES = (t) => t.split(/\r?\n/);
document.addEventListener("paste", (e) => {
  const cd = e.clipboardData; if (!cd) return;
  // 파일은 files 에 없고 items 에만 있을 때가 있다
  let files = [...(cd.files || [])];
  if (!files.length) files = [...(cd.items || [])].filter((i) => i.kind === "file").map((i) => i.getAsFile()).filter(Boolean);
  if (files.length) { e.preventDefault(); addFiles(files); toast(`파일 ${files.length}개를 넣었어요`); return; }
  const t = cd.getData("text/plain") || "";
  // 탐색기에서 복사(Ctrl+C)한 파일은 Edge·크롬이 내용을 넘겨주지 않는다 → 파일 고르기 창을 대신 연다
  const pathOnly = t.trim() && LINES(t.trim()).every((l) => PATH_RE.test(l));
  if (pathOnly || (!t.trim() && [...(cd.types || [])].includes("Files"))) {
    e.preventDefault();
    toast("탐색기에서 복사한 파일은 브라우저가 못 읽어요 — 파일 고르기 창을 열게요 (끌어다 놓아도 돼요)");
    $("#fileIn").click();
    return;
  }
  // 주제 칸에 여러 줄 글(md 내용 등)이나 긴 글을 붙여넣으면 글 파일로 넣는다 (주제 칸은 한 줄·200자라 줄바꿈이 사라짐)
  if (e.target === $("#topic") && t.trim() && (t.trim().length > LONG_TEXT || LINES(t.trim()).length > 1)) {
    e.preventDefault();
    const md = /^\s*(#|[-*] |\d+\. |>)/m.test(t);
    addFiles([new File([t], `붙여넣은 글 ${++pasteN}.${md ? "md" : "txt"}`, { type: "text/plain" })]);
    toast(`붙여넣은 글(${t.trim().length.toLocaleString()}자)을 파일로 넣었어요`);
  }
});

const OLD_SERVER = "예전 서버가 떠 있어 파일을 못 읽었어요. 검은 서버 창을 모두 닫고 start.bat 을 다시 실행해 주세요";

async function make(force = false) {
  const topic = $("#topic").value.trim();
  if (!topic && !attached.length) { $("#topic").focus(); return toast("주제를 입력하거나 파일을 넣어 주세요"); }
  const btn = $("#btnMake"); btn.disabled = true;
  try {
    if (attached.length) {
      // 파일 기능이 없는 예전 서버가 같은 포트에 떠 있으면 파일이 버려진다 → 미리 알린다
      const h = await api("api/health").catch(() => ({}));
      if (!(h.features || []).includes("files")) throw new Error(OLD_SERVER);
    }
    const files = await Promise.all(attached.map(async (f) => ({ name: f.name, data: await toBase64(f) })));
    const job = await post("api/make", { topic, force, files });
    if (files.length && !(job.inputs || []).length) throw new Error(OLD_SERVER);
    toast(`시작했어요 · ${topic || `파일 ${files.length}개`}`);
    $("#topic").value = ""; attached = []; drawFiles();
  } catch (e) {
    if (e.status === 409 && confirm("이미 쓰고 있는 글이 있어요. 하나 더 시작할까요?")) return make(true);
    toast(`실패: ${e.message}`);
  } finally { btn.disabled = false; loadJobs().catch(() => {}); }
}

// ── 초기화: 주제 칸 · 넣은 파일 · 실패 알림을 지운다 (쓰는 중인 작업은 건드리지 않는다) ──
const dismissed = new Set(JSON.parse(localStorage.getItem("wb-dismissed") || "[]"));
let shownFail = null;
function resetForm() {
  const had = $("#topic").value.trim() || attached.length || shownFail;
  $("#topic").value = ""; attached = []; pasteN = 0; drawFiles();
  if (shownFail) { dismissed.add(shownFail); localStorage.setItem("wb-dismissed", JSON.stringify([...dismissed].slice(-50))); }
  loadJobs().catch(() => {});
  $("#topic").focus();
  toast(had ? "초기화했어요 — 새 주제를 넣어 주세요" : "이미 비어 있어요");
}
$("#btnReset").addEventListener("click", resetForm);

$("#btnMake").addEventListener("click", (e) => { ripple(e); make(); });
$("#topic").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) make(); });
(async () => {
  await loadPosts();
  loadJobs().catch((e) => ($("#makeHint").textContent = `상태 확인 실패: ${e.message}`));
  api("api/health").then((h) => { if (!h.drive_ok) toast("구글 드라이브(G:)가 안 보여요 — 저장 전에 구글 드라이브 앱을 켜 주세요"); }).catch(() => {});
})();
