// المفضلة: نجمة على ملفات المكتبة الإثرائية والمواقع الإثرائية، لكل مستخدمة نجماتها وحدها،
// وصفحة «المفضلة» تحت التنظيم تجمع ما اختارته.
import { h, raw, ic, head, empty, toast, ago } from '../ui.js';
import { all, get, S, api, can } from '../store.js';
import { areaName } from '../data.js';
import { refresh } from './home.js';

const fid = (k, id) => `${S.me.id}_${k}_${id}`;
export const isFav = (k, id) => !!get('favs', fid(k, id));
export const star = (k, id, t = '') => { const on = isFav(k, id); return h`<button class="icb fav${on ? ' on' : ''}" data-act="favT" data-id="${id}" data-v="${k}" aria-pressed="${String(on)}" aria-label="${on ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}${t ? ': ' + t : ''}" title="${on ? 'في مفضلتك' : 'أضيفي إلى المفضلة'}">${ic('star')}</button>`; };
const mine = k => all('favs').filter(f => f.owner === S.me.id && f.kind === k).sort((a, b) => (b.created || '').localeCompare(a.created || ''));

function page() {
  const B = mine('bulletins').map(f => get('bulletins', f.ref)).filter(Boolean), L = mine('links').map(f => get('links', f.ref)).filter(Boolean);
  if (!B.length && !L.length) return h`${head('المفضلة', 'ما اخترتِه بالنجمة من المكتبة والمواقع الإثرائية، لترجعي له بسرعة.')}${empty('star', 'لا شيء في المفضلة بعد', 'اضغطي النجمة بجانب أي ملف في المكتبة الإثرائية أو أي موقع، فيظهر هنا.')}`;
  return h`${head('المفضلة', 'ما اخترتِه بالنجمة من المكتبة والمواقع الإثرائية، لترجعي له بسرعة.')}
  ${B.length ? h`<section class="card"><header>${ic('docs')}<h2>من المكتبة الإثرائية</h2><span class="tag">${B.length}</span></header><div class="list libl">${B.map(b => h`<div class="it lbr"><span class="tpi">${ic('docs')}</span><button class="lnk t" data-act="bulOpen" data-id="${b.id}"><b>${b.title}</b><small class="mut">${areaName(b.area)}، ${ago(b.created)}</small></button>${star('bulletins', b.id, b.title)}</div>`)}</div></section>` : ''}
  ${L.length ? h`<section class="card"><header>${ic('link')}<h2>من المواقع الإثرائية</h2><span class="tag">${L.length}</span></header><div class="list libl">${L.map(x => h`<div class="it lbr"><span class="tpi">${ic('compass')}</span><a class="lnk t" href="${/^https?:\/\//i.test(x.url) ? x.url : '#'}" target="_blank" rel="noopener noreferrer"><b>${x.title}</b><small class="mut">${x.subject || ''}${x.desc ? '، ' + x.desc.slice(0, 80) : ''}</small></a>${star('links', x.id, x.title)}</div>`)}</div></section>` : ''}`;
}
export const views = { favs: { html: page } };
export const acts = {
  favT: async e => { const k = e.dataset.v, id = e.dataset.id, f = get('favs', fid(k, id));
    try { if (f) { await api.del('favs', f.id); toast('أُزيل من المفضلة'); } else { await api.put('favs', { kind: k, ref: id }, fid(k, id)); toast('أُضيف إلى المفضلة'); } }
    catch (x) { return toast(/relation|does not exist|schema cache/i.test(x.message || '') ? 'المفضلة تحتاج تحديث قاعدة البيانات أولًا' : 'تعذر الحفظ، حاولي مرة أخرى'); }
    refresh(); },
};
