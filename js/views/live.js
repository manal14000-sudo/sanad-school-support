// البث المباشر: الاجتماعات والحلقات والورش التي لها رابط زوم أو تيمز، مع أهدافها ومحاورها وكلمة المرور وزر الانضمام
import { h, ic, tag, btn, empty, head, fmt, wd } from '../ui.js';
import { can } from '../store.js';
import { sessions, startOf, endOf, until, tm, safeLink, passBox } from '../remind.js';
import { refresh } from './home.js';

const ui = { past: false };
const state = (e, now) => now >= +startOf(e) && now <= +endOf(e) ? 'on' : now < +startOf(e) ? 'soon' : 'past';
const list = (t, L) => L?.length ? h`<div><b class="lvh">${t}</b><ol class="mtl">${L.map(x => h`<li>${x}</li>`)}</ol></div>` : '';
const card = (e, now) => {
  const s = state(e, now), st = s === 'on' ? tag('يوجد بث مباشر الآن', 'r') : s === 'soon' ? tag('يبدأ ' + until(startOf(e), now), 'gold') : tag('انتهى');
  return h`<article class="card lvc ${s}"><header>${ic('play')}<h2>${e.title}</h2><span class="sp">${st}</span></header>
  <p class="mut">${wd(e.start)} ${fmt(e.start)}، ${tm(e.at)}${e.endAt ? ' إلى ' + tm(e.endAt) : ''}</p>
  ${list('الأهداف', e.goals)}${list('المحاور', e.axes)}
  <div class="row">${s !== 'past' ? h`<a class="btn ${s === 'on' ? 'gold' : ''}" href="${safeLink(e.link)}" target="_blank" rel="noopener noreferrer">${ic('play')}${s === 'on' ? (can('observer') ? 'انضم الآن' : 'انضمي الآن') : 'رابط الانضمام'}</a>` : ''}${passBox(e.pass)}${e.mid ? h`<a class="btn ghost mini" href="#meetings" data-act="mtOpen" data-id="${e.mid}">التفاصيل والحضور</a>` : ''}</div></article>`;
};
function page() {
  const now = Date.now(), A = sessions().sort((a, b) => startOf(a) - startOf(b)), up = A.filter(e => state(e, now) !== 'past'), past = A.filter(e => state(e, now) === 'past').reverse();
  return h`${head('البث المباشر', 'الاجتماعات والحلقات والورش عن بُعد: موعدها وأهدافها ومحاورها ورابط الانضمام وكلمة المرور.', can('supervisor', 'principal', 'observer') ? btn('mtNew', 'بث مباشر جديد', 'plus') : '')}
  ${up.length ? h`<div class="g2">${up.map(e => card(e, now))}</div>` : empty('play', 'لا بث قادم الآن', can('observer') ? 'اضغط «بث مباشر جديد»، وضع رابط زوم أو تيمز ووقت البداية، واختر المدعوين، فيظهر هنا وفي تقويمهم.' : can('supervisor', 'principal') ? 'اضغطي «بث مباشر جديد»، وضعي رابط زوم أو تيمز ووقت البداية، واختاري المدعوين، فيظهر هنا وفي تقويمهم.' : 'تظهر هنا الجلسات عن بُعد فور جدولتها، مع رابط الانضمام.')}
  ${past.length ? h`<div class="acts">${btn('lvPast', ui.past ? 'إخفاء الجلسات السابقة' : `الجلسات السابقة (${past.length})`, 'clock', { cls: 'ghost mini' })}</div>${ui.past ? h`<div class="g2">${past.map(e => card(e, now))}</div>` : ''}` : ''}`;
}
export const views = { live: { html: page } };
export const acts = { lvPast: () => { ui.past = !ui.past; refresh(); } };
