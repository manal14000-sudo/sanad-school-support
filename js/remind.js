// تذكيرات المواعيد قبل وقتها، وبطاقة «يوجد بث مباشر الآن». تعمل والمنصة مفتوحة في المتصفح أو مثبتة كتطبيق
import { h, ic, $, put, sound, fmt, wd, cnt } from './ui.js';
import { all, S, viewing } from './store.js';
import { notifyState, askNotify, notifyNow } from './app.js';

export const REMS = [['r4320', 'قبل 3 أيام', 4320], ['r1440', 'قبل يوم', 1440], ['rday', 'صباح يوم الموعد', 'day'], ['r60', 'قبل ساعة', 60], ['r5', 'قبل 5 دقائق', 5], ['r1', 'قبل دقيقة', 1]];
export const AUD = { all: 'الجميع: المديرة والمعلمات وأنا', principal: 'أنا والمديرة فقط', me: 'أنا فقط' };
export const AUDS = { all: 'للجميع', principal: 'لي وللمديرة', me: 'لي فقط' };
export const tm = t => { if (!t) return ''; const [H, M] = t.split(':').map(Number); return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'صباحًا' : 'مساءً'}`; };
export const startOf = e => e?.at && e.start ? new Date(`${e.start}T${e.at}:00`) : null;
export const endOf = e => { const s = startOf(e); if (!s) return null; const x = e.endAt ? new Date(`${e.start}T${e.endAt}:00`) : null; return x && x > s ? x : new Date(+s + 90 * 6e4); };
export const safeLink = u => /^https:\/\/[^\s"'<>]+$/i.test(u || '') ? u : '';
const fireAt = (e, k) => { const s = startOf(e), r = REMS.find(x => x[0] === k); if (!s || !r) return null; if (r[2] === 'day') { const d = new Date(s); d.setHours(7, 0, 0, 0); return d < s ? d : new Date(+s - 60 * 6e4); } return new Date(+s - r[2] * 6e4); };
// المدة المتبقية بالعربية
export const until = (s, now = Date.now()) => {
  const m = Math.round((+s - now) / 6e4); if (m <= 0) return 'بدأ الآن';
  if (m < 60) return 'بعد ' + cnt(m, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة');
  if (m < 60 * 20 && new Date(s).toDateString() === new Date(now).toDateString()) { const hh = Math.round(m / 60); return `اليوم الساعة ${tm(`${String(new Date(s).getHours()).padStart(2, '0')}:${String(new Date(s).getMinutes()).padStart(2, '0')}`)}${hh ? '، بعد ' + cnt(hh, 'ساعة', 'ساعتين', 'ساعات', 'ساعة') : ''}`; }
  const d = Math.round((new Date(s).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
  return d <= 1 ? 'غدًا' : 'بعد ' + cnt(d, 'يوم', 'يومين', 'أيام', 'يومًا');
};
const timed = () => all('events').filter(e => startOf(e) && !e.hidden);
// الاجتماعات التي تخصني: المشرفة ترى الكل، وغيرها يرى ما أنشأه أو دُعي إليه، والمفتوح للجميع، والمديرة ترى اجتماعات المشرفة
export const roleOf = id => all('profiles').find(p => p.id === id)?.role;
// اجتماعات كل دور خاصة به: يراها صاحبها، ويراها المدعو في تقويمه وبثّه فقط. وعند المشاهدة بعين دور آخر تظهر اجتماعات ذلك الدور
export const ownMeet = m => viewing() ? roleOf(m.owner) === S.me?.role : m.owner === S.me?.id;
export const seesMeet = m => ownMeet(m) || (!viewing() && (m.expect || []).includes(S.me?.id));
/** اجتماعاتي في التقويم: تظهر في يومها مع رابط الانضمام، ويصل تذكير قبلها بيوم وبساعة وبخمس دقائق */
export const meetEvents = () => all('meetings').filter(m => m.date && seesMeet(m)).map(m => ({ id: 'mt-' + m.id, mid: m.id, title: (m.type === 'workshop' ? 'ورشة: ' : 'اجتماع: ') + m.title, kind: 'meet', start: m.date, at: m.from || '', endAt: m.to || '', link: m.link, pass: m.pass, rem: m.from ? ['r1440', 'r60', 'r5'] : [], route: 'meetings' }));
// الجلسات المباشرة: مواعيد التقويم والاجتماعات التي لها رابط انضمام ووقت
export const sessions = () => [...timed().filter(e => safeLink(e.link)).map(e => ({ ...e, src: 'calendar' })), ...all('meetings').filter(m => safeLink(m.link) && m.date && m.from && seesMeet(m)).map(m => ({ id: 'm' + m.id, mid: m.id, title: m.title, start: m.date, at: m.from, endAt: m.to, link: m.link, pass: m.pass, goals: m.goals, axes: m.axes, type: m.type, src: 'meetings' }))];
const key = (e, k) => `sanad-rem-${S.me?.id}-${e.id}-${e.start}-${e.at}-${k}`;
const seen = k => { try { return localStorage.getItem(k); } catch { return '1'; } }, mark = k => { try { localStorage.setItem(k, '1'); } catch { /* اختياري */ } };
/** التذكيرات المستحقة الآن: لكل موعد آخر تذكير حلّ وقته ولم يُعرض، ما دام الموعد لم ينته */
export function due(now = Date.now()) {
  const out = [];
  for (const e of [...timed(), ...meetEvents().filter(startOf)]) {
    if (now > +endOf(e)) continue;
    const D = (e.rem || []).map(k => [k, fireAt(e, k)]).filter(([, f]) => f && +f <= now).sort((a, b) => b[1] - a[1]);
    const fresh = D.filter(([k]) => !seen(key(e, k)));
    if (fresh.length) { out.push({ e, k: fresh[0][0] }); D.forEach(([k]) => mark(key(e, k))); }
  }
  return out;
}
export { notifyState, askNotify } from './app.js';
function show({ e }) {
  let box = $('#rems'); if (!box) { box = document.createElement('div'); box.id = 'rems'; box.setAttribute('role', 'alert'); document.body.append(box); }
  const s = startOf(e), link = safeLink(e.link), d = document.createElement('div'); d.className = 'rem';
  put(d, h`<span class="ri">${ic('bell')}</span><span class="rt"><b>تذكير: ${e.title}</b><small>${until(s)}، ${wd(e.start)} ${fmt(e.start)}، الساعة ${tm(e.at)}</small>${passBox(e.pass)}</span><span class="ra">${link ? h`<a class="btn gold mini" href="${link}" target="_blank" rel="noopener noreferrer">${ic('play')}${S.me?.role === 'observer' ? 'انضم' : 'انضمي'}</a>` : ''}<a class="btn ghost mini" href="#calendar">التقويم</a>${notifyState() === 'default' ? h`<button class="btn ghost mini" data-rn>تنبيهات الجهاز</button>` : ''}<button class="icb" data-rx aria-label="إغلاق التذكير">${ic('x')}</button></span>`);
  d.addEventListener('click', async ev => { if (ev.target.closest('[data-rx],a')) d.remove(); if (ev.target.closest('[data-rn]')) { await askNotify(); ev.target.closest('[data-rn]')?.remove(); } });
  box.prepend(d); sound('enter');
  notifyNow(`تذكير: ${e.title}`, `${until(s)}، الساعة ${tm(e.at)}${link ? '، وفيه رابط للانضمام' : ''}`, { tag: key(e, 'n'), route: e.mid ? 'meetings' : 'calendar' });
}
/** بطاقة الصفحة الرئيسية: موعد له رابط يبدأ خلال عشر دقائق أو جارٍ الآن */
export function liveNow(now = Date.now()) { return sessions().filter(e => now >= +startOf(e) - 10 * 6e4 && now <= +endOf(e)).sort((a, b) => startOf(a) - startOf(b)); }
export const passBox = p => p ? h`<span class="lpw">كلمة المرور: <b class="ltr">${p}</b><button type="button" class="icb" data-copy="${p}" aria-label="نسخ كلمة المرور">${ic('docs')}</button></span>` : '';
export const liveCard = () => { const L = liveNow(); return L.length ? h`<section class="live">${L.map(e => { const on = Date.now() >= +startOf(e); return h`<div><span class="dot ${on ? 'on' : ''}"></span><span><b>${on ? 'يوجد بث مباشر الآن' : 'يبدأ ' + until(startOf(e))}</b>${e.title}<small>${tm(e.at)}${e.endAt ? ' إلى ' + tm(e.endAt) : ''}</small>${passBox(e.pass)}</span><a class="btn gold" href="${safeLink(e.link)}" target="_blank" rel="noopener noreferrer">${ic('play')}${S.me?.role === 'observer' ? 'انضم' : 'انضمي'} الآن</a></div>`; })}</section>` : ''; };
// نسخ كلمة المرور بضغطة
document.addEventListener('click', async e => { const b = e.target.closest?.('[data-copy]'); if (!b) return; e.preventDefault(); try { await navigator.clipboard.writeText(b.dataset.copy); b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1500); } catch { /* المتصفح منع النسخ */ } });
let liveKey = '';
export function startReminders() {
  const tick = () => { if (!S.me) return; due().forEach(show); const k = liveNow().map(e => e.id + (Date.now() >= +startOf(e))).join(); if (k !== liveKey) { liveKey = k; dispatchEvent(new Event('sanad:render')); } };
  setTimeout(tick, 1500); setInterval(tick, 20000); addEventListener('focus', tick);
}
