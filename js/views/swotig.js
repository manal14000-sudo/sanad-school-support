// إنفوجرافيك تحليل سوات: يحوّل عبارات التحليل إلى لوحة مصوّرة بأيقونة معبّرة لكل عبارة،
// تُعرض على الشاشة (ملء الشاشة، وعرض تقديمي سطرًا سطرًا) وتُصدَّر PDF أو صورة. الأيقونات مرسومة داخل الكود.
import { h, raw, ic, toast, LOGO, $ } from '../ui.js';
import { all, school } from '../store.js';
import { AREAS, areaRank, areaName, areaColor } from '../data.js';
import { exportNode, logoOn } from '../pdf.js';
import { present } from '../present.js';

// ───── أيقونات خطية (24×24) ─────
const I = {
  book: 'M3 5h6a3 3 0 0 1 3 3v12a2 2 0 0 0-2-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2 2 0 0 1 2-2h7z',
  calc: 'M5 3h14v18H5zM8 7h8M8 12h1.5M14.5 12H16M8 16h1.5M14.5 16H16',
  flask: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9',
  laptop: 'M4 5h16v10H4zM2 19h20',
  board: 'M3 4h18v11H3zM8 21l4-6 4 6M7 9h6',
  students: 'M8 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 4.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0',
  hands: 'M3 12l4-4h4l2 2M21 12l-4-4h-3l-5 5a1.5 1.5 0 0 0 2 2l2-2 4 4M3 12l6 6 2-1M21 12l-4 6',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  chart: 'M4 20V11M10 20V5M16 20v-6M2 20h20',
  up: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  down: 'M3 7l6 6 4-4 8 8M15 17h6v-6',
  building: 'M4 21V8l8-5 8 5v13M9 21v-5h6v5M8 11h2M14 11h2M2 21h20',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  cal: 'M4 6h16v15H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  heart: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  grad: 'M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6',
  coins: 'M4 7c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 7v5c0 1.7 3.6 3 8 3s8-1.3 8-3V7M4 12v5c0 1.7 3.6 3 8 3s8-1.3 8-3v-5',
  clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 3',
  chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  pulse: 'M3 12h4l2-5 4 10 2-5h6',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 13v4M8 21h8M10 17h4',
  buoy: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6',
  globe: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 1 4 10.5c-.8.8-1 1.5-1 2.5H9c0-1-.2-1.7-1-2.5A6 6 0 0 1 12 3z',
  target: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zM12 11a1 1 0 1 1 0 2 1 1 0 0 1 0-2z',
  gear: 'M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  alert: 'M12 3l10 18H2zM12 10v4M12 17v.5',
  rocket: 'M5 15c-1 2-1 4-1 5 1 0 3 0 5-1M9 15l-3-3c1-5 5-9 12-9 0 7-4 11-9 12zM14.5 8a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
  people: 'M12 4a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM5 21a7 7 0 0 1 14 0',
};
const svg = (k, cls = '') => raw(`<svg class="igi ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k] || I.star}"/></svg>`);
// اختيار الأيقونة من معنى العبارة: الموضوع أولًا، ثم الاتجاه، ثم أيقونة القسم
const RULES = [
  ['book', ['قراء', 'القرائي', 'المقروء', 'لغتي', 'اللغة العربية', 'كتاب', 'مكتب']], ['calc', ['رياضي', 'حساب', 'الأعداد', 'الهندسة']], ['flask', ['علوم', 'العلمي', 'مختبر', 'فيزياء', 'كيمياء']],
  ['laptop', ['تقني', 'رقمي', 'منصة', 'منصات', 'إلكترون', 'حاسب', 'ذكاء', 'مدرستي']], ['chart', ['نافس', 'اختبار', 'التقويم المدرسي', 'نتائج', 'تحصيل']],
  ['hands', ['أسر', 'أولياء', 'الأمهات', 'شراك', 'المجتمع', 'مجتمعي', 'الجهات', 'تعاون', 'تكامل']], ['flag', ['قياد', 'إدار', 'حوكمة', 'التخطيط التشغيلي']],
  ['grad', ['تدريب', 'مهني', 'التطوير', 'دورات', 'مجتمعات التعلم', 'ورش']], ['cal', ['انضباط', 'حضور', 'غياب', 'تأخر', 'دوام']], ['buoy', ['فروق', 'علاج', 'إثرائ', 'تدخل', 'دعم']],
  ['coins', ['موارد', 'ميزانية', 'مالي', 'تمويل', 'تكلفة']], ['trophy', ['نشاط', 'أنشطة', 'موهب', 'مسابق', 'جوائز', 'إنجاز', 'تميز']], ['clock', ['وقت', 'زمن', 'الجدول', 'نصاب', 'عبء', 'أعباء']],
  ['building', ['مبنى', 'مبان', 'مرافق', 'بيئة مدرسية', 'البيئة المدرسية', 'فصول', 'قاعات', 'تجهيز', 'صيانة']], ['shield', ['أمن', 'سلامة', 'حماية', 'مخاطر', 'طوارئ']],
  ['board', ['معلم', 'كادر', 'الكوادر', 'منسوب', 'تدريس', 'التدريسية', 'استراتيجي']], ['students', ['طالب', 'الطالبات', 'المتعلم', 'الطلاب', 'الصف']],
  ['heart', ['قيم', 'هوية', 'وطني', 'الإسلامي', 'سلوك', 'انتماء']], ['chat', ['تواصل', 'اتصال', 'إعلام', 'التوعية']], ['pulse', ['صحة', 'صحي', 'نفسي', 'إرشاد', 'رفاه']],
  ['globe', ['رؤية', 'الوزارة', 'وطنية', 'برامج', 'دولي']], ['bulb', ['ابتكار', 'مبادر', 'إبداع', 'تجديد']], ['target', ['خطة', 'خطط', 'أهداف', 'هدف']], ['gear', ['نظام', 'أنظمة', 'إجراء', 'عمليات', 'تشغيل']],
  ['chart', ['تقويم', 'نسبة', 'مؤشر', 'أداء']],
];
const norm = t => String(t || '').replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
const NR = RULES.map(([k, w]) => [k, w.map(norm)]);
export const iconFor = (text, q) => { const t = norm(text); for (const [k, w] of NR) if (w.some(x => t.includes(x))) return k; if (/انخفاض|تدني|تراجع|قله|نقص/.test(t)) return 'down'; if (/ارتفاع|تحسن|تقدم/.test(t)) return 'up'; return Q[q].i; };

const Q = {
  s: { t: 'نقاط القوة', L: 'S', sub: 'داخلية · إيجابية', i: 'star', c: '#0d7a60', rgb: '13,122,96', lt: '#7fd1b6' },
  w: { t: 'نقاط الضعف', L: 'W', sub: 'داخلية · تحتاج تحسينًا', i: 'alert', c: '#c47a1e', rgb: '196,122,30', lt: '#f0bd78' },
  o: { t: 'الفرص', L: 'O', sub: 'خارجية · يمكن استثمارها', i: 'rocket', c: '#1f6fa8', rgb: '31,111,168', lt: '#8cc4ec' },
  t: { t: 'التحديات', L: 'T', sub: 'خارجية · تحتاج تحوّطًا', i: 'shield', c: '#b2434b', rgb: '178,67,75', lt: '#f0a0a6' },
};
const ui = { area: '', page: 0, dark: false, pages: null };
const MIN = 15, MAX = 24;
// إذا اختارت المشرفة عبارات بعينها يظهر المختار بس، وإلا تظهر كل العبارات
const rows = area => { const X = all('swot').filter(x => !area || x.area === area).sort((a, b) => areaRank(a.area) - areaRank(b.area) || (a.n || 0) - (b.n || 0)), P = X.filter(x => x.pick); return P.length ? P : X; };
// وزن العمود أو الصف بحسب عدد العبارات، حتى يأخذ القسم المزدحم مساحة أكبر
const wt = n => Math.sqrt(Math.max(2, n));
const span = (a, b) => { const r = Math.min(2.4, Math.max(1 / 2.4, wt(a) / wt(b))); return `${r.toFixed(3)}fr 1fr`; };
const qsec = (k, L, cols, part = '', total = L.length) => { const q = Q[k];
  return h`<section class="igq ${k}" style="--qc:${q.c};--qr:${q.rgb};--ql:${q.lt}"><span class="igw">${svg(q.i)}</span><header>${raw(`<svg class="igL" viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" rx="16" fill="${q.c}"/><text x="29" y="40" text-anchor="middle" font-size="31" font-weight="800" fill="#fff" font-family="Segoe UI,Tahoma,Arial,sans-serif">${q.L}</text></svg>`)}<div><h2>${q.t}${part ? h`<em>${part}</em>` : ''}</h2><small>${q.sub}</small></div><span class="ign">${total}</span></header>
    ${L.length ? h`<ul class="c${cols}">${L.map(x => h`<li style="--dc:${areaColor(x.area)}"><span class="igc">${svg(iconFor(x.text, k))}</span><span>${x.text}</span></li>`)}</ul>` : h`<p class="ige">لا توجد عبارات في هذا القسم.</p>`}</section>`; };
// الدائرة في ملتقى الأقسام الأربعة بالضبط (الأعمدة والصفوف غير متساوية، والفاصل 20px)
const fr = (t, i) => { const v = String(t || '1fr 1fr').split(/\s+/).map(parseFloat); return v.length === 2 && v.every(x => x > 0) ? v[i] / (v[0] + v[1]) : .5; };
const mid = p => `left:calc((100% - 20px) * ${fr(p.gc, 1).toFixed(4)} + 10px);top:calc((100% - 20px) * ${fr(p.gr, 0).toFixed(4)} + 10px)`;
// صفحة واحدة من الإنفوجرافيك. p = { kind: 'four'|'two'|'one', parts: [[k, items, part, total]], gc, gr }
function page(p, X, i, n, area) {
  const sch = school() || {}, A = area ? areaName(area) : '';
  const cols = (k, L) => p.kind === 'one' ? (L.length >= 12 ? 3 : L.length > 3 ? 2 : 1) : L.length >= 7 && (p.wide || {})[k] ? 2 : 1;
  return h`<div class="igs${ui.dark ? ' dk' : ''} k-${p.kind}" style="--fs:${p.fs || 18}px">
    <header class="igh"><div class="igt"><small>${sch.name || ''}</small><h1>تحليل سوات للمدرسة${A ? h`<span>· ${A}</span>` : ''}</h1><p>نقاط القوة والضعف، والفرص والتحديات</p></div>${logoOn() ? h`<div class="igl">${LOGO}<b>سَنَد</b></div>` : ''}</header>
    <div class="igg" style="${p.gc ? `grid-template-columns:${p.gc};` : ''}${p.gr ? `grid-template-rows:${p.gr}` : ''}">${p.parts.map(([k, L, part, total]) => qsec(k, L, cols(k, L), part, total))}
      ${p.kind === 'four' ? h`<div class="igm" aria-hidden="true" style="${mid(p)}"><span class="s">S</span><span class="w">W</span><span class="o">O</span><span class="t">T</span></div>` : ''}</div>
    <footer class="igf"><span>${X.length} عبارة${n > 1 ? ` · صفحة ${i + 1} من ${n}` : ''}</span>${(() => { const A = AREAS.filter(a => X.some(x => (x.area || 'oth') === a.id)); return A.length > 1 ? h`<span class="igleg">${A.map(a => h`<i style="--dc:${a.c}">${a.name}</i>`)}</span>` : ''; })()}<span>أُعد عبر منصة سَنَد للدعم المدرسي</span></footer></div>`;
}
// مكان قياس خارج الشاشة بالحجم الحقيقي
function probe() { let m = $('#igprobe'); if (!m) { m = document.createElement('div'); m.id = 'igprobe'; m.setAttribute('aria-hidden', 'true'); document.body.append(m); } return m; }
const over = el => [...el.querySelectorAll('.igq')].some(q => { const u = q.querySelector('ul'); return u && u.scrollHeight > u.clientHeight + 1; }) || [...el.querySelectorAll('.igq li>span:last-child')].some(t => t.scrollWidth > t.clientWidth + 1);
// أكبر خط موحد تتسع به كل الصفحات معًا
function best(P, X, area) { const m = probe(); let lo = MIN - 3, hi = MAX, ok = null;
  const fits = fs => P.every((p, i) => { m.innerHTML = String(page({ ...p, fs }, X, i, P.length, area)); return !over(m.firstElementChild); });
  for (let k = 0; k < 9 && hi - lo > .25; k++) { const mid = (lo + hi) / 2; if (fits(mid)) { ok = mid; lo = mid; } else hi = mid; }
  m.innerHTML = ''; return ok && Math.floor(ok * 2) / 2; }
export async function plan(area = ui.area) {
  try { await document.fonts?.ready; } catch {}
  const X = rows(area), G = { s: [], w: [], o: [], t: [] }; X.forEach(x => G[x.quad]?.push(x)); const c = k => G[k].reduce((a, x) => a + Math.max(1, Math.ceil(String(x.text).length / 70)), 0); // الكثافة بعدد الأسطر التقريبي لا بعدد العبارات
  // ١) لوحة واحدة بأربعة أقسام، الأعمدة والصفوف بحسب الكثافة
  const four = [{ kind: 'four', parts: ['s', 'w', 'o', 't'].map(k => [k, G[k]]), gc: span(Math.max(c('s'), c('o')), Math.max(c('w'), c('t'))), gr: span(Math.max(c('s'), c('w')), Math.max(c('o'), c('t'))) }];
  const wr = Math.max(c('s'), c('o')) >= Math.max(c('w'), c('t')); four[0].wide = { s: wr, o: wr, w: !wr, t: !wr };
  let fs = best(four, X, area); if (fs >= MIN) return { pages: four.map(p => ({ ...p, fs })), X };
  // ٢) صفحتان: الداخلية (القوة والضعف) ثم الخارجية (الفرص والتحديات)
  const pair = (a, b) => ({ kind: 'two', parts: [[a, G[a]], [b, G[b]]], gc: span(c(a), c(b)), wide: { [a]: c(a) >= c(b) || c(a) >= 15, [b]: c(b) > c(a) || c(b) >= 15 } });
  const two = [pair('s', 'w'), pair('o', 't')]; fs = best(two, X, area); if (fs >= MIN) return { pages: two.map(p => ({ ...p, fs })), X };
  // ٣) القسم الأكثر عبارات في صفحة لحاله، والثلاثة الباقية معًا في صفحة
  const big = ['s', 'w', 'o', 't'].reduce((a, k) => c(k) > c(a) ? k : a, 's'), rest = ['s', 'w', 'o', 't'].filter(k => k !== big);
  const three = [{ kind: 'one', parts: [[big, G[big]]] }, { kind: 'three', parts: rest.map(k => [k, G[k]]), gc: rest.map(k => `${wt(c(k)).toFixed(3)}fr`).join(' '), wide: Object.fromEntries(rest.map(k => [k, c(k) >= 14])) }];
  fs = best(three, X, area); if (fs >= MIN) return { pages: three.map(p => ({ ...p, fs })), X };
  // ٤) صفحة لكل قسم، وإذا طال القسم يتوزع على أكثر من صفحة بالخط نفسه
  const m = probe(), P = [], F = 17;
  for (const k of ['s', 'w', 'o', 't']) { const L = G[k], chunks = []; let cur = [];
    for (const x of L) { const t = [...cur, x]; m.innerHTML = String(page({ kind: 'one', parts: [[k, t]], fs: F }, X, 0, 2, area)); if (cur.length && over(m.firstElementChild)) { chunks.push(cur); cur = [x]; } else cur = t; }
    chunks.push(cur); if (chunks.length > 1) { const per = Math.ceil(L.length / chunks.length); chunks.length = 0; for (let i = 0; i < L.length; i += per) chunks.push(L.slice(i, i + per)); } chunks.forEach((ch, i) => P.push({ kind: 'one', fs: F, parts: [[k, ch, chunks.length > 1 ? `${i + 1} من ${chunks.length}` : '', L.length]] })); }
  m.innerHTML = ''; return { pages: P, X };
}
// للكتاب: صفحات الإنفوجرافيك بالوضع الفاتح، بالمختار من العبارات
export async function bookPages() { const d = ui.dark; ui.dark = false; try { const L = await plan(''); return L.pages.map((p, i) => String(page(p, L.X, i, L.pages.length, ''))); } finally { ui.dark = d; } }
export const picked = () => rows('');
export function stage() { const L = ui.pages; if (!L) return ''; return page(L.pages[ui.page], L.X, ui.page, L.pages.length, ui.area); }
function draw() { const box = $('#igx .igbox'); if (!box) return; box.innerHTML = String(stage()); scale(); const n = ui.pages.pages.length, pg = $('#igx .igpg'); if (pg) { pg.hidden = n < 2; pg.querySelector('span').textContent = `${ui.page + 1} من ${n}`; } }
function scale() { const box = $('#igx .igbox'), s = box?.firstElementChild; if (!s) return; const k = Math.min(box.clientWidth / 1600, box.clientHeight / 1000); s.style.transform = `scale(${k})`; s.style.marginLeft = `${(box.clientWidth - 1600 * k) / 2}px`; }
const turn = d => { const n = ui.pages.pages.length, p = Math.min(n - 1, Math.max(0, ui.page + d)); if (p !== ui.page) { ui.page = p; draw(); } };
const key = e => { if (!$('#igx') || $('#pvx')) return; if (e.key === 'Escape' && !document.fullscreenElement) close(); else if (['ArrowLeft', 'PageDown'].includes(e.key)) { e.preventDefault(); turn(1); } else if (['ArrowRight', 'PageUp'].includes(e.key)) { e.preventDefault(); turn(-1); } };
function close() { $('#igx')?.remove(); removeEventListener('keydown', key); removeEventListener('resize', scale); if (document.fullscreenElement) document.exitFullscreen?.(); }
const bar = () => h`<div class="igbar"><b>${ic('grid')}إنفوجرافيك تحليل سوات</b><span class="igpg" hidden><button class="icb" data-act="igPg" data-v="-1" aria-label="الصفحة السابقة">${ic('back')}</button><span></span><button class="icb flip" data-act="igPg" data-v="1" aria-label="الصفحة التالية">${ic('back')}</button></span><span class="sp"></span>
  <button class="btn ghost mini" data-act="igFull">${ic('tv')}ملء الشاشة</button>
  <button class="btn ghost mini" data-act="swShow" title="كل قسم شريحة، والعبارات تظهر سطرًا سطرًا">${ic('play')}عرض تقديمي</button>
  <button class="btn ghost mini" data-act="igDark" aria-pressed="${String(ui.dark)}">${ic(ui.dark ? 'sun' : 'moon')}${ui.dark ? 'فاتح' : 'داكن'}</button>
  <button class="btn mini" data-act="igPdf" data-v="pdf">${ic('down')}PDF</button><button class="btn ghost mini" data-act="igPdf" data-v="image">${ic('image')}صورة</button>
  <button class="icb" data-act="igClose" aria-label="إغلاق">${ic('x')}</button></div>`;
// شرائح العرض التقديمي لتحليل سوات
export function deck(area = ui.area) {
  const X = rows(area), sch = school() || {};
  return { title: 'تحليل سوات للمدرسة' + (area ? ` · ${areaName(area)}` : ''), sub: 'نقاط القوة والضعف، والفرص والتحديات', school: sch.name || '', logo: logoOn(), endTitle: 'شكرًا لكن', endSub: 'نتحاور في هذه النقاط ونبني عليها خطة التحسين.',
    sections: Object.entries(Q).map(([k, q]) => ({ t: q.t, sub: q.sub, c: q.c, rgb: q.rgb, lt: q.lt, letter: q.L, items: X.filter(x => x.quad === k).map(x => ({ text: x.text, tag: areaName(x.area), gid: x.area || 'oth', gc: areaColor(x.area), svg: String(svg(iconFor(x.text, k))) })) })),
    groups: area ? null : AREAS.map(a => ({ id: a.id, name: a.name, c: a.c })) };
}

export const acts = {
  swIg: async e => { ui.area = e.dataset.id || ''; ui.page = 0; if (!all('swot').length) return toast('أدخلي عبارات التحليل أولًا'); close();
    document.body.insertAdjacentHTML('beforeend', `<div id="igx" role="dialog" aria-modal="true" aria-label="إنفوجرافيك تحليل سوات">${bar()}<div class="igbox"></div></div>`);
    ui.pages = await plan(); draw(); addEventListener('keydown', key); addEventListener('resize', scale); },
  swShow: e => { const a = e.dataset.id !== undefined && !$('#igx') ? e.dataset.id : ui.area; present(deck(''), a); },
  igClose: close,
  igPg: e => turn(+e.dataset.v),
  igFull: async () => { const x = $('#igx'); try { if (document.fullscreenElement) await document.exitFullscreen(); else await x.requestFullscreen(); } catch { toast('المتصفح لم يسمح بملء الشاشة'); } setTimeout(scale, 250); },
  igDark: () => { ui.dark = !ui.dark; $('#igx .igbar').outerHTML = String(bar()); draw(); },
  igPdf: async e => { const fmt = e.dataset.v; toast('جارٍ إعداد الملف…'); const p = $('#paper'), L = ui.pages, d = document.createElement('div');
    d.innerHTML = L.pages.map((pg, i) => String(page(pg, L.X, i, L.pages.length, ui.area))).join(''); [...d.children].forEach(c => c.classList.add('x')); p.append(d);
    try { await exportNode([...d.children], `إنفوجرافيك تحليل سوات${ui.area ? ' - ' + areaName(ui.area) : ''}`, { fmt, bg: ui.dark ? '#0c2230' : '#f6f3ea' }); } finally { d.remove(); } },
};
