// 공용 도우미
const $ = (s, el = document) => el.querySelector(s);
const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STEPS = ["queued", "analyzing", "drafting", "research", "writing", "reviewing", "done"];
const LABEL = { queued: "대기", analyzing: "유튜브 조회순 분석", drafting: "제미나이 초안", research: "자료조사·인용", writing: "개선본 작성", reviewing: "평가", done: "완료", failed: "실패" };
const ACTIVE = new Set(STEPS.slice(0, 6));
const KINDS = [["blog", "블로그글", "blog.md"], ["youtube", "유튜브대본", "youtube.md"], ["lyrics", "노래가사", "lyrics.md"], ["shorts", "쇼츠대본", "shorts.md"], ["motion", "모션그래픽", "motion.md"]];

function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2800);
}

async function api(path, opts) {
  const r = await fetch(path, opts);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || r.statusText), { data, status: r.status });
  return data;
}

const post = (path, body) => api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

function ripple(e) {
  if (REDUCED) return;
  const b = e.currentTarget, r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
  const span = document.createElement("span");
  span.className = "ripple";
  Object.assign(span.style, { width: s + "px", height: s + "px", left: e.clientX - r.left - s / 2 + "px", top: e.clientY - r.top - s / 2 + "px" });
  b.appendChild(span); setTimeout(() => span.remove(), 650);
}

function observe() {
  const els = document.querySelectorAll(".reveal:not(.in)");
  if (REDUCED || !("IntersectionObserver" in window)) { els.forEach((el) => el.classList.add("in")); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (e.target.classList.add("in"), io.unobserve(e.target))), { threshold: .12 });
  els.forEach((el) => io.observe(el));
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast("복사했어요"); }
  catch { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("복사했어요"); }
}

// ── 아주 작은 마크다운 → HTML (먼저 이스케이프하므로 글 속 HTML 은 실행되지 않는다) ──
function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener">$2</a>')
    .replace(/\[([^\]\d][^\]]{0,24})\]/g, '<span class="tag">[$1]</span>');
}

function md(src = "") {
  const out = [], lines = src.replace(/\r/g, "").split("\n");
  let list = null, para = [];
  const flush = () => { if (para.length) out.push(`<p>${para.map(inline).join("<br>")}</p>`); para = []; };
  const close = () => { if (list) out.push(`</${list}>`); list = null; };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    let m;
    if (!l.trim()) { flush(); close(); continue; }
    if ((m = l.match(/^(#{1,4})\s+(.*)/))) { flush(); close(); const n = Math.min(m[1].length, 3); out.push(`<h${n}>${inline(m[2])}</h${n}>`); continue; }
    if (/^(-{3,}|\*{3,})$/.test(l.trim())) { flush(); close(); out.push("<hr>"); continue; }
    if ((m = l.match(/^>\s?(.*)/))) { flush(); close(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    if (/^\|.*\|\s*$/.test(l)) {
      flush(); close();
      const rows = [];
      while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++]);
      i--;
      const cells = (r) => r.trim().slice(1, -1).split("|").map((c) => c.trim());
      const body = rows.filter((r) => !/^\|[\s:|-]+\|$/.test(r.trim()));
      out.push(`<table>${body.map((r, k) => `<tr>${cells(r).map((c) => k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`).join("")}</tr>`).join("")}</table>`);
      continue;
    }
    if ((m = l.match(/^\s*([-*]|\d+\.)\s+(.*)/))) {
      flush();
      const t = /\d/.test(m[1]) ? "ol" : "ul";
      if (list !== t) { close(); out.push(`<${t}>`); list = t; }
      out.push(`<li>${inline(m[2])}</li>`); continue;
    }
    close(); para.push(l);
  }
  flush(); close();
  return out.join("\n");
}
