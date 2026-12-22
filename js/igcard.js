// إنفوجرافيك عام بتصميم إنفوجرافيك سوات نفسه: أقسام ملونة بعباراتها، بخط موحد يتكيف مع الكمية ولا يقص شيئًا.
// يُستخدم لتوصيات الاجتماعات والورش وأهدافها ومحاورها، ويُعرض على الشاشة ويُصدَّر PDF أو صورة.
import { h, raw, ic, toast, LOGO, $ } from './ui.js';
import { exportNode, logoOn } from './pdf.js';
import { present } from './present.js';

const G = { deck: null, pages: null, page: 0, dark: false };
const MIN = 15, MAX = 24;
const sz = L => L.reduce((a, x) => a + Math.max(1, Math.ceil(String(x.text).length / 70)) + (x.sub ? 1 : 0), 0);
const sec = (s, cols, part = '') => h`<section class="igq" style="--qc:${s.c};--qr:${s.rgb};--ql:${s.lt || s.c}"><span class="igw">${ic(s.icon || 'grid')}</span><header><span class="igB">${ic(s.icon || 'grid')}</span><div><h2>${s.t}${part ? h`<em>${part}</em>` : ''}</h2>${s.sub ? h`<small>${s.sub}</small>` : ''}</div><span class="ign">${s.total ?? s.items.length}</span></header>
  <ul class="c${cols} num">${s.items.map((x, i) => h`<li><span class="igc"><b>${(s.start || 0) + i + 1}</b></span><span>${x.text}${x.sub ? h`<small class="igsub">${x.sub}</small>` : ''}</span></li>`)}</ul></section>`;
function page(p, i, n) {
  const d = G.deck;
  return h`<div class="igs${G.dark ? ' dk' : ''} k-${p.kind}" style="--fs:${p.fs || 18}px">
    <header class="igh"><div class="igt"><small>${d.kicker || d.school || ''}</small><h1>${d.title}</h1>${d.sub ? h`<p>${d.sub}</p>` : ''}</div>${logoOn() ? h`<div class="igl">${LOGO}<b>سَنَد</b></div>` : ''}</header>
    <div class="igg" style="${p.gc ? `grid-template-columns:${p.gc};` : ''}${p.gr ? `grid-template-rows:${p.gr}` : ''}">${p.secs.map(s => sec(s, p.cols?.[s.t] || 1, s.part))}</div>
    <footer class="igf"><span>${d.foot || ''}${n > 1 ? ` · صفحة ${i + 1} من ${n}` : ''}</span><span>أُعد عبر منصة سَنَد للدعم المدرسي</span></footer></div>`;
}
function probe() { let m = $('#igprobe'); if (!m) { m = document.createElement('div'); m.id = 'igprobe'; m.setAttribute('aria-hidden', 'true'); document.body.append(m); } return m; }
const over = el => [...el.querySelectorAll('.igq ul')].some(u => u.scrollHeight > u.clientHeight + 1);
function best(P) { const m = probe(); let lo = MIN - 3, hi = MAX, ok = null;
  const fits = fs => P.every((p, i) => { m.innerHTML = String(page({ ...p, fs }, i, P.length)); return !over(m.firstElementChild); });
  for (let k = 0; k < 9 && hi - lo > .25; k++) { const mid = (lo + hi) / 2; if (fits(mid)) { ok = mid; lo = mid; } else hi = mid; }
  m.innerHTML = ''; return ok && Math.floor(ok * 2) / 2; }
const fr = L => L.map(s => `${Math.sqrt(Math.max(2, sz(s.items))).toFixed(3)}fr`).join(' ');
async function plan() {
  try { await document.fonts?.ready; } catch {}
  const S = G.deck.sections.filter(s => s.items.length), n = S.length;
  // ١) كل الأقسام في صفحة: صف واحد إذا كانت ثلاثة فأقل، وإلا شبكة من عمودين
  const one = n <= 3 ? { kind: 'row', secs: S, gc: fr(S), cols: Object.fromEntries(S.map(s => [s.t, n === 1 && s.items.length > 4 ? 2 : 1])) }
    : { kind: 'grid', secs: S, gc: '1fr 1fr', gr: [0, 2].map(i => `${Math.sqrt(Math.max(2, ...S.slice(i, i + 2).map(s => sz(s.items)))).toFixed(3)}fr`).join(' '), cols: {} };
  let fs = best([one]); if (fs >= MIN) return [{ ...one, fs }];
  // ٢) صفحة لكل قسم، ويتوزع القسم الطويل على أكثر من صفحة
  const m = probe(), P = [], F = 18;
  for (const s of S) { const chunks = []; let cur = [];
    for (const x of s.items) { const t = [...cur, x]; m.innerHTML = String(page({ kind: 'row', fs: F, secs: [{ ...s, items: t }], cols: { [s.t]: t.length > 4 ? 2 : 1 } }, 0, 2)); if (cur.length && over(m.firstElementChild)) { chunks.push(cur); cur = [x]; } else cur = t; }
    chunks.push(cur); if (chunks.length > 1) { const per = Math.ceil(s.items.length / chunks.length); chunks.length = 0; for (let i = 0; i < s.items.length; i += per) chunks.push(s.items.slice(i, i + per)); }
    let start = 0; chunks.forEach((ch, i) => { P.push({ kind: 'row', fs: F, secs: [{ ...s, items: ch, start, total: s.items.length, part: chunks.length > 1 ? `${i + 1} من ${chunks.length}` : '' }], cols: { [s.t]: ch.length > 4 ? 2 : 1 } }); start += ch.length; }); }
  m.innerHTML = ''; return P;
}
function draw() { const box = $('#igx .igbox'); if (!box) return; box.innerHTML = String(page(G.pages[G.page], G.page, G.pages.length)); scale(); const n = G.pages.length, pg = $('#igx .igpg'); if (pg) { pg.hidden = n < 2; pg.querySelector('span').textContent = `${G.page + 1} من ${n}`; } }
function scale() { const box = $('#igx .igbox'), s = box?.firstElementChild; if (!s) return; const k = Math.min(box.clientWidth / 1600, box.clientHeight / 1000); s.style.transform = `scale(${k})`; s.style.marginLeft = `${(box.clientWidth - 1600 * k) / 2}px`; }
const turn = d => { const p = Math.min(G.pages.length - 1, Math.max(0, G.page + d)); if (p !== G.page) { G.page = p; draw(); } };
const key = e => { if (!$('#igx') || $('#pvx')) return; if (e.key === 'Escape' && !document.fullscreenElement) close(); else if (['ArrowLeft', 'PageDown'].includes(e.key)) { e.preventDefault(); turn(1); } else if (['ArrowRight', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); } };
function close() { $('#igx')?.remove(); removeEventListener('keydown', key); removeEventListener('resize', scale); if (document.fullscreenElement) document.exitFullscreen?.(); }
const bar = () => h`<div class="igbar"><b>${ic('image')}إنفوجرافيك ${G.deck.short || G.deck.title}</b><span class="igpg" hidden><button class="icb" data-act="gcPg" data-v="-1" aria-label="الصفحة السابقة">${ic('back')}</button><span></span><button class="icb flip" data-act="gcPg" data-v="1" aria-label="الصفحة التالية">${ic('back')}</button></span><span class="sp"></span>
  <button class="btn ghost mini" data-act="gcFull">${ic('tv')}ملء الشاشة</button><button class="btn ghost mini" data-act="gcShow">${ic('play')}عرض تقديمي</button>
  <button class="btn ghost mini" data-act="gcDark" aria-pressed="${String(G.dark)}">${ic(G.dark ? 'sun' : 'moon')}${G.dark ? 'فاتح' : 'داكن'}</button>
  <button class="btn mini" data-act="gcPdf" data-v="pdf">${ic('down')}PDF</button><button class="btn ghost mini" data-act="gcPdf" data-v="image">${ic('image')}صورة</button>
  <button class="icb" data-act="gcClose" aria-label="إغلاق">${ic('x')}</button></div>`;
/** يفتح الإنفوجرافيك. deck بالشكل نفسه الذي يأخذه العرض التقديمي */
export async function infographic(deck) {
  if (!deck.sections.some(s => s.items.length)) return toast('لا يوجد محتوى للإنفوجرافيك بعد');
  close(); G.deck = deck; G.page = 0;
  document.body.insertAdjacentHTML('beforeend', `<div id="igx" role="dialog" aria-modal="true" aria-label="إنفوجرافيك">${bar()}<div class="igbox"></div></div>`);
  G.pages = await plan(); draw(); addEventListener('keydown', key); addEventListener('resize', scale);
}
export const acts = {
  gcClose: close, gcPg: e => turn(+e.dataset.v), gcShow: () => present(G.deck),
  gcFull: async () => { const x = $('#igx'); try { if (document.fullscreenElement) await document.exitFullscreen(); else await x.requestFullscreen(); } catch { toast('المتصفح لم يسمح بملء الشاشة'); } setTimeout(scale, 250); },
  gcDark: () => { G.dark = !G.dark; $('#igx .igbar').outerHTML = String(bar()); draw(); },
  gcPdf: async e => { toast('جارٍ إعداد الملف…'); const d = document.createElement('div'); d.innerHTML = G.pages.map((p, i) => String(page(p, i, G.pages.length))).join(''); [...d.children].forEach(c => c.classList.add('x')); $('#paper').append(d);
    try { await exportNode([...d.children], `إنفوجرافيك ${G.deck.short || G.deck.title}`, { fmt: e.dataset.v, bg: G.dark ? '#0c2230' : '#f6f3ea' }); } finally { d.remove(); } },
};
// ألوان الأقسام بالترتيب
export const PAL = [['#0d7a60', '13,122,96', '#7fd1b6'], ['#1f6fa8', '31,111,168', '#8cc4ec'], ['#c47a1e', '196,122,30', '#f0bd78'], ['#7a4fb0', '122,79,176', '#c6a8ef'], ['#b2434b', '178,67,75', '#f0a0a6'], ['#2a8a9a', '42,138,154', '#8ed6e0']];
export const tint = (s, i) => { const [c, rgb, lt] = PAL[i % PAL.length]; return { c, rgb, lt, ...s }; };
