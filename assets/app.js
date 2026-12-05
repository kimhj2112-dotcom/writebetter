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
        <div class="meta"><span>${esc(p.date)}</span><span>· 출처 ${p.sources || 0}개</span></div>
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
  const recentFail = jobs.find((j) => j.status === "failed" && Date.now() - new Date(j.updated || j.created) < 30 * 60e3);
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

async function make(force = false) {
  const topic = $("#topic").value.trim();
  if (!topic) { $("#topic").focus(); return toast("주제를 먼저 입력해 주세요"); }
  const btn = $("#btnMake"); btn.disabled = true;
  try {
    await post("api/make", { topic, force });
    toast(`시작했어요 · ${topic}`);
    $("#topic").value = "";
  } catch (e) {
    if (e.status === 409 && confirm("이미 쓰고 있는 글이 있어요. 하나 더 시작할까요?")) return make(true);
    toast(`실패: ${e.message}`);
  } finally { btn.disabled = false; loadJobs().catch(() => {}); }
}

$("#btnMake").addEventListener("click", (e) => { ripple(e); make(); });
$("#topic").addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.isComposing) make(); });
(async () => {
  await loadPosts();
  loadJobs().catch((e) => ($("#makeHint").textContent = `상태 확인 실패: ${e.message}`));
  api("api/health").then((h) => { if (!h.drive_ok) toast("구글 드라이브(G:)가 안 보여요 — 저장 전에 구글 드라이브 앱을 켜 주세요"); }).catch(() => {});
})();
