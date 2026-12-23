// أدوات الواجهة: قوالب آمنة، أيقونات موحدة، أصوات، نوافذ، ورسوم بيانية
import { levelOf, LEVELS } from './data.js';
import { arErr, raw as backend, api, S } from './store.js';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(String(s));
const val = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(val).join('') : v instanceof Raw ? v.s : esc(v);
export const h = (p, ...v) => new Raw(p.reduce((a, s, i) => a + s + (i < v.length ? val(v[i]) : ''), ''));
export const put = (el, x) => { el.innerHTML = val(x); };

const P = {
  home: 'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', chart: 'M4 20V10M10 20V4M16 20v-7M21 20H3', board: 'M3 4h18v12H3zM8 20l4-4 4 4M8 8h5M8 12h8',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h.01', star: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z',
  heart: 'M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.5 2.400C20.5 15.6 12 20.5 12 20.500z', layers: 'm12 3 9 5-9 5-9-5zM3 13l9 5 9-5', award: 'M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM8.5 14 7 21l5-2.500L17 21l-1.5-7',
  trend: 'M3 17l6-6 4 4 8-8M15 7h6v6', rocket: 'M5 15c-1.5 1-2 5-2 5s4-.5 5-2M9 15l-3-3c1-5 5-9 14-9 0 9-4 13-9 14zM15 9h.01', alert: 'M12 4 2.5 20h19zM12 10v4M12 17h.01', shield: 'M12 3 4 6v6c0 5 3.5 7.8 8 9 4.5-1.2 8-4 8-9V6zM9 12l2 2 4-4',
  school: 'M4 21V9l8-5 8 5v12M2 21h20M10 21v-5h4v5M12 10h.01M7 13h.01M17 13h.01M7 17h.01M17 17h.01', cap: 'm12 4 10 5-10 5L2 9zM6 11.500V16c0 1.5 3 3 6 3s6-1.5 6-3v-4.500M22 9v6', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  plan: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13l2 2 4-4', support: 'M12 3v4M5 10a7 7 0 0 1 14 0M3 21c0-4 3-6 5-6l4 3 4-3c2 0 5 2 5 6M12 10a2 2 0 1 0 0 4', docs: 'M8 3h8l4 4v11H8zM4 7v14h12M12 11h4M12 14h4', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.500c.8.8 1 1.5 1 2.500h6c0-1 .2-1.7 1-2.500A6 6 0 0 0 12 3z',
  play: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM10 8.500v7l5.5-3.500z', users: 'M9 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 4.500a3.5 3.5 0 0 1 0 6.500M18 14.500c2.2.8 3.5 2.6 3.5 5.5', link: 'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
  cal: 'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01', gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', bell: 'M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0',
  tv: 'M3 5h18v12H3zM8 21h8M12 17v4', pause: 'M8 5v14M16 5v14', gift: 'M4 11.500h16V20H4zM3 7.500h18v4H3zM12 7.500V20M12 7.500C9 7.500 7 6.600 7 5.100 7 3.900 7.900 3.200 9 3.200c1.700 0 2.700 2 3 4.300zM12 7.500c3 0 5-.9 5-2.400 0-1.200-.9-1.900-2-1.900-1.700 0-2.700 2-3 4.300z', search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.8-4.8', sound: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5', moon: 'M20 14A8.5 8.5 0 0 1 10 4a8.5 8.5 0 1 0 10 10z', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.500M17.5 17.5 19 19M5 19l1.5-1.500M17.5 6.5 19 5',
  out: 'M10 4H4v16h6M14 8l-4 4 4 4M10 12h11', plus: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', check: 'm5 12.5 4.5 4.500L19 7.5', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6', up: 'M12 16V4M7 9l5-5 5 5M4 16v4h16v-4', down: 'M12 4v12M7 11l5 5 5-5M4 20h16',
  file: 'M6 3h8l5 5v13H6zM14 3v5h5', book: 'M3 5h6a3 3 0 0 1 3 3v12a2.5 2.5 0 0 0-2.5-2H3zM21 5h-6a3 3 0 0 0-3 3v12a2.5 2.5 0 0 1 2.5-2H21z', print: 'M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z', sort: 'M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4', chat: 'M4 5h16v12H10l-5 4v-4H4zM8 9h8M8 13h5', eye: 'M2 12s3.5-6.5 10-6.500S22 12 22 12s-3.5 6.5-10 6.500S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', back: 'M5 12h14M13 6l6 6-6 6', go: 'M19 12H5M11 6l-6 6 6 6',
  phone: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2', share: 'M12 15V3M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM7 7h.01M17 7h.01M7 17h.01M14 14h3v3M20 14v.01M14 20h.01M17 20h3v-3',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9h.01', refresh: 'M20 11a8 8 0 0 0-14.9-3.9L4 9M4 4v5h5M4 13a8 8 0 0 0 14.9 3.9L20 15M20 20v-5h-5',
  mic: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3M8 21h8',
  tool: 'M14.5 6.5a4 4 0 0 0 5 5L21 10l-1-1M14.5 6.5 13 8l3 3 1.5-1.5M14.5 6.5A4 4 0 0 1 19.5 3L17 5.5l1.5 1.5L21 4.5a4 4 0 0 1-3.5 5M13 8 4 17a1.5 1.5 0 0 0 3 3l9-9', table: 'M3 10h18M6 10v9M18 10v9M8 6h.01M12 5h.01M16 6h.01M9 14h6',
  menu: 'M4 7h16M4 12h16M4 17h16', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', motion: 'M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7', compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.500l-2 5-5 2 2-5z', lock: 'M6 11h12v10H6zM8.5 11V7.500a3.5 3.5 0 0 1 7 0V11M12 15v2', mail: 'M3 6h18v13H3zM3 7l9 7 9-7', pin: 'M9 3h6l-1 7 4 4H6l4-4zM12 14v7',
  ar: 'M18 8c0 5-3 8-8 8-3 0-5-1.5-5-4M14 20h.01M10 20h.01M12 5h.01', math: 'M4 7h6M7 4v6M14 7h6M5 15l4 4M9 15l-4 4M14 15h6M14 19h6', en: 'M4 18 8 6l4 12M5.5 14h5M15 18V6h3a3 3 0 0 1 0 6h-3 3.500a3 3 0 0 1 0 6z', sci: 'M9 3h6M10 3v6l-6 10a1.5 1.5 0 0 0 1.5 2h13a1.5 1.5 0 0 0 1.5-2L14 9V3M7 15h10', all: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
};
export const ic = (n, c = '') => raw(`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n] || P.file}"/></svg>`);
export const LOGO = raw('<svg class="logo" viewBox="0 0 120 120" aria-hidden="true"><path class="g1" d="M60 112C46 101 28 97 8 99V72C28 70 46 75 60 87Z"/><path class="g2" d="M60 112C74 101 92 97 112 99V72C92 70 74 75 60 87Z"/><path class="g5" d="M60 84V40"/><path transform="translate(60 70) rotate(-52) scale(0.98)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" class="g4"/><path transform="translate(60 62) rotate(52) scale(0.98)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" class="g2"/><path transform="translate(60 46) rotate(0) scale(0.92)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" class="g3"/></svg>');

// ───── التفضيلات والأصوات ─────
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('sanad-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('sanad-' + k, JSON.stringify(v)); } catch { /* التخزين المحلي غير متاح */ } } };
export const pref = { sound: store.get('sound', true), motion: store.get('motion', true), theme: store.get('theme', null) };
export function setPref(k, v) { pref[k] = v; store.set(k, v); applyPrefs(); }
export function applyPrefs() {
  const r = document.documentElement; r.classList.toggle('still', !pref.motion);
  if (pref.theme) r.dataset.theme = pref.theme;
}
export const isDark = () => (document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light')) === 'dark';
const calm = () => !pref.motion || matchMedia('(prefers-reduced-motion:reduce)').matches;
let ac;
const tone = (f, t, d, g, type = 'sine') => { const o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, ac.currentTime + t); a.gain.setValueAtTime(0, ac.currentTime + t); a.gain.linearRampToValueAtTime(g, ac.currentTime + t + .008); a.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + d); o.connect(a).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + d + .02); };
export function sound(k = 'click') {
  if (!pref.sound) return;
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    if (k === 'click') tone(740, 0, .07, .05, 'triangle');
    if (k === 'enter') { tone(440, 0, .12, .05); tone(660, .08, .2, .05); }
    if (k === 'done') { tone(523, 0, .22, .06); tone(659, .11, .24, .06); tone(784, .22, .4, .06); }
    if (k === 'err') tone(220, 0, .2, .05, 'triangle');
  } catch { /* المتصفح لا يدعم الصوت */ }
}

// ───── التاريخ والأعداد ─────
const G = new Intl.DateTimeFormat('ar-EG-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const Gs = new Intl.DateTimeFormat('ar-EG-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short' });
const H = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
const W = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' });
export const day = s => { if (s instanceof Date) return s; const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : new Date(s); };
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
// التاريخ يظهر دائمًا هجريًا وميلاديًا معًا (تقويم أم القرى)
const Hs = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long' });
export const hij = s => s ? H.format(day(s)).replace(/\s*هـ?$/, '') + ' هـ' : ''; export const wd = s => W.format(day(s));
export const greg = s => s ? G.format(day(s)) + ' م' : '';
export const fmt = s => s ? `${hij(s)}، الموافق ${greg(s)}` : '';
export const fmtS = s => s ? `${Hs.format(day(s))} (${Gs.format(day(s))})` : '';
// أجزاء التاريخ الهجري، والتحويل من الهجري إلى الميلادي بالبحث حول تقدير أولي
const HP = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
export const hparts = d => { const p = Object.fromEntries(HP.formatToParts(day(d)).filter(x => x.type !== 'literal').map(x => [x.type, x.value])); return { y: parseInt(p.year), m: +p.month, d: +p.day }; };
export const HMONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
export function fromHijri(y, m, dd) {
  const n = (y - 1) * 354.36708 + (m - 1) * 29.530588 + dd - 1, g = new Date(622, 6, 19 + Math.round(n)); g.setHours(12, 0, 0, 0);
  for (let k = 0; k < 80; k++) for (const s of k ? [k, -k] : [0]) { const t = new Date(g); t.setDate(g.getDate() + s); const p = hparts(t); if (p.y === y && p.m === m && p.d === dd) return iso(t); }
  return null;
}
export const hijDay = d => new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { day: 'numeric' }).format(d);

export const dateHint = v => v ? `الموافق ${hij(v)}، ${wd(v)}` : '';
// اختيار التاريخ من تقويم يعرض الهجري والميلادي معًا، أو بكتابة التاريخ الهجري مباشرة
export function pickDate(cur, onPick, title = 'اختيار التاريخ') {
  const t0 = cur ? day(cur) : today(); let m = new Date(t0.getFullYear(), t0.getMonth(), 1);
  const GM = new Intl.DateTimeFormat('ar-EG-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' }), HMn = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'long' });
  const hy = hparts(t0), yrs = Array.from({ length: 9 }, (_, i) => hy.y - 4 + i);
  const box = modal(title, h`<div class="dp"><header><button type="button" class="icb" data-mv="-1" aria-label="الشهر السابق">${ic('back')}</button><div><b data-gm></b><small data-hm></small></div><button type="button" class="icb" data-mv="1" aria-label="الشهر التالي">${ic('go')}</button></header><div class="dpg" data-grid></div>
  <form class="dph" data-h><span>أو اكتبي التاريخ الهجري:</span><select aria-label="اليوم الهجري" name="d">${Array.from({ length: 30 }, (_, i) => h`<option ${i + 1 === hy.d ? raw('selected') : ''}>${i + 1}</option>`)}</select><select aria-label="الشهر الهجري" name="m">${HMONTHS.map((x, i) => h`<option value="${i + 1}" ${i + 1 === hy.m ? raw('selected') : ''}>${x}</option>`)}</select><select aria-label="السنة الهجرية" name="y">${yrs.map(y => h`<option ${y === hy.y ? raw('selected') : ''}>${y}</option>`)}</select><button class="btn mini">اختيار</button></form><p class="err" data-e hidden></p></div>`);
  const el = box.el, done = v => { box.close(); onPick(v); };
  const draw = () => {
    const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), D = Array.from({ length: n }, (_, i) => new Date(m.getFullYear(), m.getMonth(), i + 1)), sel = cur && iso(day(cur)), now = iso(today());
    $('[data-gm]', el).textContent = GM.format(m) + ' م'; $('[data-hm]', el).textContent = `${[...new Set([HMn.format(D[0]), HMn.format(D[n - 1])])].join(' – ')} ${hparts(D[n - 1]).y} هـ`;
    put($('[data-grid]', el), h`${['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(x => h`<span class="d">${x}</span>`)}${Array.from({ length: m.getDay() }, () => h`<span></span>`)}${D.map(d => { const s = iso(d); return h`<button type="button" data-day="${s}" class="${s === sel ? 'on' : ''} ${s === now ? 'now' : ''}" aria-label="${wd(d)} ${fmt(d)}"><b>${d.getDate()}</b><small>${hparts(d).d}</small></button>`; })}`);
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-mv],[data-day]'); if (!b) return; if (b.dataset.day) return done(b.dataset.day); m = new Date(m.getFullYear(), m.getMonth() + +b.dataset.mv, 1); draw(); });
  $('[data-h]', el).onsubmit = e => { e.preventDefault(); const f = e.target.elements, v = fromHijri(+f.y.value, +f.m.value, +f.d.value), er = $('[data-e]', el); if (!v || hparts(v).d !== +f.d.value) { er.hidden = false; er.textContent = 'هذا الشهر الهجري لا يحتوي هذا اليوم. اختاري يومًا آخر.'; return; } done(v); };
  draw();
}
// كل حقل تاريخ: زر التقويم، وسطر يعرض المقابل الهجري
document.addEventListener('click', e => { const b = e.target.closest?.('[data-pick]'); if (!b) return; e.preventDefault(); const inp = document.getElementById(b.dataset.pick); if (!inp) return; pickDate(inp.value, v => { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); inp.focus(); }, inp.labels?.[0]?.textContent.replace('*', '').trim() || 'اختيار التاريخ'); });
document.addEventListener('input', e => { const t = e.target; if (t?.type !== 'date') return; const s = document.querySelector(`[data-hj="${t.id}"]`); if (s) s.textContent = dateHint(t.value); });
export const diff = s => Math.round((day(s) - today()) / 864e5);
export const cnt = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${few}` : `${n} ${many}`;
export const days = n => cnt(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا');
export const left = n => n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : 'تبقى ' + days(n);
export const pc = v => v == null ? '—' : `${+(+v).toFixed(3)}%`;
export const ago = s => { if (!s) return ''; const m = Math.round((Date.now() - new Date(s)) / 6e4); return m < 1 ? 'الآن' : m < 60 ? `قبل ${cnt(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}` : m < 1440 ? `قبل ${cnt(Math.round(m / 60), 'ساعة', 'ساعتين', 'ساعات', 'ساعة')}` : m < 10080 ? `قبل ${cnt(Math.round(m / 1440), 'يوم', 'يومين', 'أيام', 'يومًا')}` : fmt(s); };

// ───── رسائل ونوافذ ─────
export function toast(msg, kind = 'ok') { const t = document.createElement('div'); t.className = 'toast ' + kind; put(t, h`${ic(kind === 'ok' ? 'check' : 'alert')}<span>${msg}</span>`); $('#toasts').append(t); sound(kind === 'ok' ? 'done' : 'err'); setTimeout(() => t.classList.add('bye'), 3800); setTimeout(() => t.remove(), 4200); }
export const fail = e => { console.error(e); toast(arErr(e), 'bad'); };
let mstack = [];
export function modal(title, body, { wide, onClose } = {}) {
  const d = document.createElement('div'); d.className = 'veil'; const prev = document.activeElement;
  put(d, h`<section class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-label="${title}"><header><h2>${title}</h2><button class="icb" data-x aria-label="إغلاق">${ic('x')}</button></header><div class="mb">${body}</div></section>`);
  const close = () => { d.remove(); mstack = mstack.filter(m => m !== close); onClose?.(); prev?.focus?.(); if (!mstack.length) dispatchEvent(new Event('sanad:render')); };
  d.addEventListener('mousedown', e => { if (e.target === d) close(); }); d.addEventListener('click', e => { if (e.target.closest('[data-x]')) close(); });
  $('#layer').append(d); mstack.push(close); ($('.mb input,.mb select,.mb textarea,.mb button', d) || $('[data-x]', d)).focus();
  return { el: $('.mb', d), close };
}
addEventListener('keydown', e => { if (e.key === 'Escape') mstack.at(-1)?.(); });
export const modalOpen = () => mstack.length > 0;
export const confirmBox = (title, text, ok = 'تأكيد', danger = true) => new Promise(res => {
  let r = false; const m = modal(title, h`<p class="lead">${text}</p><div class="acts"><button class="btn ${danger ? 'danger' : ''}" data-yes>${ok}</button><button class="btn ghost" data-x>تراجع</button></div>`, { onClose: () => res(r) });
  $('[data-yes]', m.el).onclick = () => { r = true; m.close(); };
});
let fid = 0;
export const field = f => {
  const id = f.id || 'f' + (++fid), v = f.value ?? '', rq = f.req ? raw('required') : '';
  if (f.type === 'checkbox') return h`<label class="chk full" for="${id}"><input type="checkbox" id="${id}" name="${f.k}" ${f.value ? raw('checked') : ''}><span>${f.label}</span></label>`;
  let c;
  if (f.type === 'select') c = h`<select id="${id}" name="${f.k}" ${f.ch ? raw(`data-ch="${f.ch}"`) : ''} ${rq}>${f.empty ? h`<option value="">${f.empty}</option>` : ''}${f.options.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return h`<option value="${a}" ${a === v ? raw('selected') : ''}>${b}</option>`; })}</select>`;
  else if (f.type === 'textarea') c = h`<textarea id="${id}" name="${f.k}" rows="${f.rows || 4}" ${rq} placeholder="${f.ph || ''}">${v}</textarea>`;
  else if (f.type === 'file') c = h`<input type="file" id="${id}" name="${f.k}" ${f.multiple ? raw('multiple') : ''} accept="${f.accept || ''}" ${rq}>`;
  else c = h`<input type="${f.type || 'text'}" id="${id}" name="${f.k}" value="${v}" ${rq} placeholder="${f.ph || ''}" ${raw(Object.entries(f.attr || {}).map(([k, x]) => `${k}="${esc(x)}"`).join(' '))}>`;
  if (f.mic && SR()) c = h`<span class="mc2">${c}<button type="button" class="icb mic" data-mic="${id}" aria-label="إملاء ${f.label} بالصوت" title="إملاء بالصوت">${ic('mic')}</button></span>`;
  if (f.type === 'date') c = h`<span class="dt2">${c}<button type="button" class="icb" data-pick="${id}" aria-label="اختيار ${f.label} من التقويم الهجري والميلادي" title="التقويم الهجري والميلادي">${ic('cal')}</button></span><small class="hj" data-hj="${id}">${dateHint(v)}</small>`;
  return h`<div class="fld ${f.full || f.type === 'textarea' || f.type === 'file' ? 'full' : ''}"><label for="${id}">${f.label}${f.req ? raw('<i> *</i>') : ''}</label>${c}${f.hint ? h`<small>${f.hint}</small>` : ''}</div>`;
};
// التحية حسب الساعة بتوقيت السعودية: صباحًا من 4 حتى 12 ظهرًا، ثم مساءً
export const greet = (d = new Date()) => { const h = +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Riyadh' }).format(d); return h >= 4 && h < 12 ? 'صباح الخير' : 'مساء الخير'; };
export const readForm = fm => { const o = {}; for (const e of fm.elements) { if (!e.name) continue; o[e.name] = e.type === 'checkbox' ? e.checked : e.type === 'file' ? [...e.files] : e.type === 'number' ? (e.value === '' ? null : +e.value) : e.value.trim(); } return o; };
// نافذة نموذج: لا تغلق إلا بعد نجاح الحفظ
export function formBox(title, fields, submit, { ok = 'حفظ', intro, wide } = {}) {
  const m = modal(title, h`${intro ? h`<p class="lead">${intro}</p>` : ''}<form class="form" novalidate>${fields.map(field)}<div class="err full" role="alert" hidden></div><div class="acts full"><button class="btn" type="submit">${ok}</button><button class="btn ghost" type="button" data-x>إلغاء</button></div></form>`, { wide });
  const fm = $('form', m.el), er = $('.err', fm), b = $('[type=submit]', fm);
  fm.onsubmit = async e => {
    e.preventDefault(); const bad = [...fm.elements].find(x => x.willValidate && !x.checkValidity());
    if (bad) { er.hidden = false; er.textContent = `راجعي حقل «${fm.querySelector(`label[for="${bad.id}"]`)?.textContent.replace('*', '').trim()}».`; bad.focus(); sound('err'); return; }
    b.disabled = true; const t = b.textContent; b.textContent = 'جارٍ الحفظ…'; er.hidden = true;
    try { await submit(readForm(fm), s => { b.textContent = s; }); m.close(); } catch (x) { console.error(x); er.hidden = false; er.textContent = arErr(x); sound('err'); } finally { b.disabled = false; b.textContent = t; }
  };
  return m;
}

// ───── عناصر عرض ─────
export const chip = s => { const l = levelOf(s); return l ? h`<span class="lv ${l.cls}">${ic(l.icon)}${l.name}</span>` : ''; };
export const tag = (t, c = '') => h`<span class="tag ${c}">${t}</span>`;
export const empty = (icon, title, text, btn) => h`<div class="empty">${ic(icon)}<h3>${title}</h3><p>${text}</p>${btn || ''}</div>`;
export const head = (title, sub, acts) => h`<header class="vh"><div><h1>${title}</h1>${sub ? h`<p>${sub}</p>` : ''}</div>${acts ? h`<div class="acts">${acts}</div>` : ''}</header>`;
// تصدير بثلاث صيغ: Word وPDF وصورة، كلها من مواصفات ملف PDF نفسه (data-x اسم إجراء التصدير)
const FMT = { word: ['Word', 'fw'], pdf: ['PDF', 'fp'], image: ['صورة', 'fi'] };
export const expBtns = (act, label = 'تصدير', { id = '', data = '', fmts = ['word', 'pdf', 'image'] } = {}) => h`<div class="xg" role="group" aria-label="${label}"><span class="xgl">${ic('down')}${label}</span><button class="xt" data-act="expLogo" aria-pressed="${String((() => { try { return localStorage.getItem('sanad-logo') !== '0'; } catch { return true; } })())}" title="إظهار شعار سَنَد في الملف أو إخفاؤه"><i></i>شعار سَنَد</button>${fmts.map(f => h`<button class="xf ${FMT[f][1]}" data-act="exp" data-x="${act}" data-f="${f}" data-id="${id}" data-v="${data}" title="${label} ${FMT[f][0]}" aria-label="${label} ${FMT[f][0]}">${f === 'image' ? ic('image') : ''}<b>${FMT[f][0]}</b></button>`)}</div>`;
// زر رفع قالب، وتحته الصيغ المقبولة
export const upBtn = (act, label, { id = '', data = '', cls = 'ghost' } = {}) => h`<button class="btn up2 ${cls}" data-act="${act}" data-id="${id}" data-v="${data}"><span class="u1">${ic('up')}${label}</span><span class="u2"><i class="fw">Word</i><i class="fp">PDF</i></span></button>`;
export const btn = (act, label, icon, { id = '', cls = '', data = '' } = {}) => h`<button class="btn ${cls}" data-act="${act}" data-id="${id}" data-v="${data}">${icon ? ic(icon) : ''}${label}</button>`;
export const ring = (v, label, sub, size = 112) => { const r = 44, c = 2 * Math.PI * r, p = Math.max(0, Math.min(100, v ?? 0)); return h`<div class="ring" style="--s:${size}px" role="img" aria-label="${label || ''} ${pc(v)}"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" class="rt"/><circle cx="50" cy="50" r="${r}" class="rv ${levelOf(p)?.cls || ''}" stroke-dasharray="${c}" style="--c:${c};--o:${c * (1 - p / 100)}"/></svg><b>${v == null ? '—' : h`<span data-count="${+(+v).toFixed(2)}">${+(+v).toFixed(2)}</span>%`}</b>${sub ? h`<small>${sub}</small>` : ''}</div>`; };
export const bar = (v, cls = '') => h`<span class="bar ${cls}"><i style="width:${Math.max(0, Math.min(100, v || 0))}%"></i></span>`;
export function animate(root) {
  if (calm()) return;
  $$('[data-count]', root).forEach(e => { const to = +e.dataset.count, dec = (String(to).split('.')[1] || '').length, t0 = performance.now(), D = 900; const f = t => { const k = Math.min(1, (t - t0) / D), x = 1 - (1 - k) ** 3; e.textContent = (to * x).toFixed(k < 1 ? Math.min(dec, 1) : dec); if (k < 1 && e.isConnected) requestAnimationFrame(f); else e.textContent = to; }; requestAnimationFrame(f); });
}
export function celebrate() {
  if (calm()) return; const c = document.createElement('div'); c.className = 'conf'; const col = ['#0f8a6d', '#c9a24a', '#2bb5b8', '#17365c'];
  put(c, raw(Array.from({ length: 46 }, (_, i) => `<i style="--x:${Math.random() * 100}vw;--d:${(Math.random() * .6).toFixed(2)}s;--r:${Math.round(Math.random() * 720)}deg;background:${col[i % 4]}"></i>`).join(''))); document.body.append(c); setTimeout(() => c.remove(), 3200);
}
// ───── الملفات ─────
const kindOf = f => /pdf/.test(f.type) ? 'PDF' : /presentation|powerpoint/.test(f.type) || /\.pptx?$/i.test(f.name) ? 'PowerPoint' : /^image/.test(f.type) ? 'صورة' : /^video/.test(f.type) ? 'فيديو' : /word/.test(f.type) || /\.docx?$/i.test(f.name) ? 'Word' : /^audio/.test(f.type) || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name) ? 'ملف صوتي' : /\.xlsx?$/i.test(f.name) ? 'Excel' : 'ملف';
export const size = b => !b ? '' : b > 1048576 ? (b / 1048576).toFixed(1) + ' م.ب' : Math.ceil(b / 1024) + ' ك.ب';
const files = new Map(); let fn = 0;
export const fileLink = (f, label) => { if (!f?.key) return ''; const body = h`${ic('file')}<span><b>${label || f.name}</b><small>${kindOf(f)} ${size(f.size)}</small></span>`; if (S.mode === 'preview') return h`<a class="filec" href="/_blob/${encodeURIComponent(f.key)}" target="_blank" rel="noopener">${body}</a>`; const id = 'x' + (++fn); files.set(id, f); return h`<button class="filec" data-act="openFile" data-id="${id}">${body}</button>`; };
export async function openFile(id) { const f = files.get(id), w = open('', '_blank'); try { const u = await api.url(f); if (w) w.location = u; else location.href = u; } catch (e) { w?.close(); fail(e); } }
export async function saveBlob(name, blob) {
  const dl = backend()?.downloads;
  if (S.mode === 'preview') { if (!dl) throw new Error('التنزيل غير متاح هنا.'); try { await dl.save({ filename: name, data: blob }); } catch (e) { if (!/declin|cancel|denied/i.test((e.code || '') + e.message)) throw e; } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4);
}
export const csv = rows => new Blob(['\ufeff' + rows.map(r => r.map(c => { let s = String(c ?? ''); if (/^[=+\-@]/.test(s) && isNaN(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; }).join(',')).join('\r\n')], { type: 'text/csv' });
const libs = {};
export const lib = (u, g) => globalThis[g] ? Promise.resolve(globalThis[g]) : (libs[u] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = () => ok(globalThis[g]); s.onerror = () => { delete libs[u]; no(new Error('تعذر تحميل مكتبة مطلوبة. تحققي من الاتصال.')); }; document.head.append(s); }));
// ───── الإملاء بالصوت (التعرف على الكلام في Chrome وSafari، يحتاج اتصالًا بالإنترنت) ─────
const SR = () => globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
let rec = null;
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-mic]'); if (!b) return; e.preventDefault();
  if (rec) { const same = rec.btn === b; rec.stop(); if (same) return; }
  const inp = document.getElementById(b.dataset.mic), R = SR(); if (!inp || !R) return;
  const r = new R(); r.lang = 'ar-SA'; r.continuous = true; r.interimResults = false; r.btn = b; rec = r; b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
  r.onresult = ev => { for (let i = ev.resultIndex; i < ev.results.length; i++) if (ev.results[i].isFinal) { const t = ev.results[i][0].transcript.trim(); if (!t) continue; const v = inp.value; inp.value = v + (v && !/\s$/.test(v) ? (inp.tagName === 'TEXTAREA' ? '\n' : ' ') : '') + t; inp.dispatchEvent(new Event('input', { bubbles: true })); } };
  r.onerror = ev => { if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('اسمحي للمتصفح باستخدام الميكروفون لهذا الموقع.', 'bad'); else if (ev.error === 'network') toast('الإملاء يحتاج اتصالًا بالإنترنت.', 'bad'); };
  r.onend = () => { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); if (rec === r) rec = null; };
  try { r.start(); sound('enter'); } catch { r.onend(); }
});
// ───── التوقيع بالإصبع أو القلم (الجوال والآيباد) أو الفأرة ─────
export const signPad = (title, intro = '') => new Promise(res => {
  let out = null;
  const m = modal(title, h`${intro ? h`<p class="lead">${intro}</p>` : ''}<canvas class="sgp" width="900" height="360" aria-label="مساحة التوقيع: وقّعي بإصبعك أو بالقلم"></canvas><p class="mut sm">وقّعي داخل الإطار بإصبعك أو بالقلم.</p><div class="acts"><button class="btn" type="button" data-ok disabled>${ic('check')}حفظ التوقيع</button><button class="btn ghost" type="button" data-clr>مسح وإعادة</button><button class="btn ghost" type="button" data-up>${ic('up')}رفع صورة توقيع من ورقة</button><button class="btn ghost" type="button" data-x>إلغاء</button></div><p class="mut sm">لا تستطيعين التوقيع على الشاشة؟ وقّعي على ورقة وصوّريها، وتُزال خلفيتها تلقائيًا.</p>`, { wide: true, onClose: () => res(out) });
  $('[data-up]', m.el).onclick = async () => { const { pickImage, cutBox } = await import('./imgcut.js'); const f = await pickImage(); if (!f) return; const s = await cutBox(f, { title: 'توقيع من صورة', intro: 'هذا توقيعك بعد إزالة خلفية الورقة. عدّلي القوة إن احتاج، ثم احفظيه.', kind: 'sign', ok: 'حفظ التوقيع' }); if (s) { out = s; m.close(); } };
  const c = $('canvas', m.el), x = c.getContext('2d'), ok = $('[data-ok]', m.el); let on = false, last;
  const pen = () => { x.lineWidth = 5; x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#0c2a4a'; }; pen();
  const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.addEventListener('pointerdown', e => { e.preventDefault(); on = true; c.setPointerCapture?.(e.pointerId); last = pt(e); x.beginPath(); x.arc(last[0], last[1], 2.5, 0, 7); x.fill(); ok.disabled = false; });
  c.addEventListener('pointermove', e => { if (!on) return; e.preventDefault(); for (const ev of e.getCoalescedEvents?.() || [e]) { const p = pt(ev); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke(); last = p; } });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => c.addEventListener(t, () => { on = false; }));
  $('[data-clr]', m.el).onclick = () => { x.clearRect(0, 0, c.width, c.height); pen(); ok.disabled = true; };
  ok.onclick = () => {
    // قصّ الفراغ حول التوقيع وتصغيره ليبقى الملف خفيفًا
    const { data, width: W, height: H } = x.getImageData(0, 0, c.width, c.height); let a = W, b = H, r = 0, t = 0;
    for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) if (data[(y * W + i) * 4 + 3] > 20) { if (i < a) a = i; if (i > r) r = i; if (y < b) b = y; if (y > t) t = y; }
    if (r <= a) return; const p = 12, w = r - a + 2 * p, hh = t - b + 2 * p, k = Math.min(1, 520 / w, 200 / hh), o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(hh * k);
    o.getContext('2d').drawImage(c, a - p, b - p, w, hh, 0, 0, o.width, o.height); out = o.toDataURL('image/png'); m.close();
  };
});
