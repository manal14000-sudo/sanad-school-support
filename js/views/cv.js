// السيرة الذاتية لكل مستخدم في سَنَد: البيانات وسنوات الخدمة والمهارات والخبرات، وملفات منظمة في أقسام
// (المؤهلات، الشهادات، شهادات الدورات، الحقائب والدورات المصممة، المبادرات). يكتبها صاحبها وحده،
// وتقرؤها مشرفة الدعم، وملفاتها في مجلد cv/ لا يقرؤه غيرهما. للمعلمة عمود «شواهد الأداء» (قريبًا).
import { h, raw, ic, tag, btn, empty, formBox, confirmBox, toast, fmt, fileLink, expBtns, cnt } from '../ui.js';
import { get, all, can, S, api, uid, school } from '../store.js';
import { ROLES } from '../data.js';
import { exportPdf } from '../pdf.js';
import { refresh } from './home.js';

// ───── الصور الكرتونية: تُبدَّل من هنا أو من «تعديل البيانات» ─────
export const AVATARS = {
  girl: { name: 'معلمة بحجاب', svg: '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="cvg1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2bd6a"/><stop offset="1" stop-color="#c9a24a"/></linearGradient></defs><circle cx="60" cy="60" r="58" fill="url(#cvg1)"/><path d="M18 112c6-24 22-34 42-34s36 10 42 34a58 58 0 0 1-84 0z" fill="#0c3b43"/><path d="M30 64c0-22 13-38 30-38s30 16 30 38c0 10-3 18-7 24H37c-4-6-7-14-7-24z" fill="#0d7a60"/><ellipse cx="60" cy="62" rx="20" ry="23" fill="#f3d2b3"/><path d="M38 56c2-15 11-24 22-24s20 9 22 24c-6-7-13-11-22-11s-16 4-22 11z" fill="#0d7a60"/><circle cx="52" cy="62" r="2.6" fill="#2b2b2b"/><circle cx="68" cy="62" r="2.6" fill="#2b2b2b"/><path d="M48 56q4-3 8 0M64 56q4-3 8 0" stroke="#5a3b2a" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M53 73q7 6 14 0" stroke="#b9584f" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="47" cy="69" r="3.4" fill="#f2a7a0" opacity=".55"/><circle cx="73" cy="69" r="3.4" fill="#f2a7a0" opacity=".55"/><path d="M44 98l16 8 16-8" stroke="#e2bd6a" stroke-width="2" fill="none"/></svg>' },
  man: { name: 'رجل بشماغ', svg: '<svg viewBox="0 0 120 120" aria-hidden="true"><defs><pattern id="cvsh" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><path d="M0 0h4v4H0zM4 4h4v4H4z" fill="#c0392b"/></pattern><linearGradient id="cvg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fc8b4"/><stop offset="1" stop-color="#0d7a60"/></linearGradient></defs><circle cx="60" cy="60" r="58" fill="url(#cvg2)"/><path d="M18 112c6-24 22-34 42-34s36 10 42 34a58 58 0 0 1-84 0z" fill="#fdfdfd"/><path d="M26 92c2-34 14-62 34-62s32 28 34 62c-8-6-14-8-18-8H44c-4 0-10 2-18 8z" fill="url(#cvsh)"/><ellipse cx="60" cy="62" rx="19" ry="22" fill="#e9c29f"/><path d="M41 60q19 30 38 0v8q-4 20-19 22-15-2-19-22z" fill="#3b2a20"/><path d="M52 75q8 4 16 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="52" cy="60" r="2.6" fill="#2b2b2b"/><circle cx="68" cy="60" r="2.6" fill="#2b2b2b"/><path d="M47 54q5-3 10 0M63 54q5-3 10 0" stroke="#3b2a20" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M36 42q24-14 48 0" stroke="#111" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M36 48q24-14 48 0" stroke="#111" stroke-width="4" fill="none" stroke-linecap="round"/></svg>' },
};
const DEF_AVATAR = 'girl';
const SECS = [
  { k: 'exp', t: 'الخبرات العملية', i: 'trend', f: [['role', 'المسمى الوظيفي', 1], ['org', 'جهة العمل'], ['from', 'من (سنة)'], ['to', 'إلى (سنة أو «حتى الآن»)'], ['desc', 'أبرز المهام', 'long']] },
  { k: 'quals', t: 'المؤهلات العلمية', i: 'school', f: [['title', 'المؤهل', 1], ['org', 'الجامعة أو الجهة'], ['major', 'التخصص'], ['year', 'سنة التخرج']], file: 1 },
  { k: 'certs', t: 'الشهادات', i: 'award', f: [['title', 'الشهادة', 1], ['org', 'الجهة المانحة'], ['date', 'التاريخ', 'date']], file: 1, many: 1 },
  { k: 'courses', t: 'شهادات الدورات', i: 'play', f: [['title', 'الدورة', 1], ['org', 'الجهة المقدّمة'], ['hours', 'عدد الساعات'], ['date', 'التاريخ', 'date']], file: 1, many: 1 },
  { k: 'bags', t: 'الحقائب التدريبية التي صممتها', i: 'docs', f: [['title', 'اسم الحقيبة', 1], ['target', 'الفئة المستهدفة'], ['year', 'السنة'], ['desc', 'نبذة', 'long']], file: 1, many: 1 },
  { k: 'designed', t: 'الدورات التي صممتها وقدّمتها', i: 'board', f: [['title', 'اسم الدورة', 1], ['hours', 'عدد الساعات'], ['target', 'المستفيدون'], ['year', 'السنة'], ['desc', 'نبذة', 'long']], file: 1, many: 1 },
  { k: 'inits', t: 'المبادرات', i: 'bulb', f: [['title', 'المبادرة', 1], ['year', 'السنة'], ['desc', 'نبذة وأثرها', 'long']], file: 1, many: 1 },
];
const ui = { who: null };
const cvId = () => S.me.id;
const cv = (id = ui.who || S.me.id) => get('cvs', id) || {};
const mine = () => !ui.who || ui.who === S.me.id;
const roleOf = c => c.authorRole || (mine() ? S.me.role : '');
const SECOND = { supervisor: 'سنوات الخدمة في الإشراف', observer: 'سنوات الخدمة في الإشراف', principal: 'سنوات الخدمة في الإدارة المدرسية', teacher: 'سنوات الخدمة في المدرسة الحالية' };
const deftitle = r => ROLES[r] || '';
export const avatar = (k = (get('cvs', S.me?.id) || {}).avatar || DEF_AVATAR) => raw((AVATARS[k] || AVATARS[DEF_AVATAR]).svg);
const yrs = v => v === '' || v == null ? '—' : String(v);
const total = c => c.total !== '' && c.total != null ? c.total : (+c.teach || 0) + (+c.super || 0) || '';
const shown = (f, v) => f[2] === 'date' ? (v ? fmt(v) : '') : v || '';

function page() {
  const c = cv(), me = mine(), role = roleOf(c), name = c.name || (me ? S.me.name : c.author) || '', skills = (c.skills || '').split(/\n|،|,/).map(x => x.trim()).filter(Boolean);
  const files = SECS.reduce((n, s) => n + (c[s.k] || []).filter(x => x.file).length, 0), ed = me;
  const others = can('supervisor') ? all('cvs').filter(x => x.id !== S.me.id).sort((a, b) => (a.name || a.author || '').localeCompare(b.name || b.author || '', 'ar')) : [];
  const main = h`${!me ? h`<p class="tlo calm">${ic('eye')}سيرة ${name} للاطلاع فقط. <button class="btn ghost mini" data-act="cvWho" data-id="">عودة إلى سيرتي</button></p>` : ''}
  <section class="card cvh"><div class="cvav">${avatar(c.avatar || DEF_AVATAR)}</div><div class="cvid"><small class="mut">السيرة الذاتية · CV</small><h1>${name}</h1><p class="cvt">${c.title || deftitle(role)}</p>${c.bio ? h`<p class="cvb">${c.bio}</p>` : ''}${c.email || c.phone ? h`<p class="mut sm">${[c.email, c.phone].filter(Boolean).join(' · ')}</p>` : ''}</div>
    <div class="cva2">${expBtns('cvPdf', 'تصدير', { fmts: ['word', 'pdf'], id: ui.who || '' })}${ed ? btn('cvEdit', 'تعديل البيانات', 'edit', { cls: 'ghost mini' }) : ''}</div></section>
  <div class="cvy">${[['سنوات الخدمة في التعليم', c.teach, 'board'], [SECOND[role] || SECOND.supervisor, c.super, 'shield'], ['إجمالي سنوات الخدمة', total(c), 'award']].map(([l, v, i]) => h`<div class="card"><span class="tli">${ic(i)}</span><b class="num">${yrs(v)}</b><small>${l}</small></div>`)}<div class="card"><span class="tli">${ic('file')}</span><b class="num">${files}</b><small>ملفًا مرفوعًا</small></div></div>
  <section class="card"><header>${ic('star')}<h2>المهارات</h2>${ed ? h`<span class="sp">${btn('cvSkills', 'تعديل', 'edit', { cls: 'ghost mini' })}</span>` : ''}</header>${skills.length ? h`<div class="cvsk">${skills.map(s => h`<span>${s}</span>`)}</div>` : h`<p class="mut">${ed ? 'أضيفي مهاراتك، كل مهارة في سطر.' : 'لم تُضف مهارات بعد.'}</p>`}</section>
  ${SECS.map(s => { const L = c[s.k] || []; if (!ed && !L.length) return '';
    return h`<section class="card cvs"><header>${ic(s.i)}<h2>${s.t}</h2>${L.length ? tag(L.length) : ''}${ed ? h`<span class="sp row">${s.many ? btn('cvMany', 'رفع عدة ملفات', 'up', { data: s.k, cls: 'ghost mini' }) : ''}${btn('cvAdd', 'إضافة', 'plus', { data: s.k, cls: 'mini' })}</span>` : ''}</header>
    ${L.length ? h`<ul class="cvl">${L.map(x => h`<li><div class="grow"><b>${x[s.f[0][0]] || '—'}</b><small class="mut">${s.f.slice(1).filter(f => f[2] !== 'long').map(f => shown(f, x[f[0]])).filter(Boolean).join(' · ')}</small>${s.f.filter(f => f[2] === 'long' && x[f[0]]).map(f => h`<p>${x[f[0]]}</p>`)}${x.link ? h`<a class="cvlk" href="${x.link}" target="_blank" rel="noopener">${ic('link')}الرابط</a>` : ''}</div>${x.file ? fileLink(x.file) : ''}${ed ? h`<span class="row"><button class="icb" data-act="cvItemEdit" data-id="${s.k}" data-v="${x.id}" aria-label="تعديل">${ic('edit')}</button><button class="icb" data-act="cvItemDel" data-id="${s.k}" data-v="${x.id}" aria-label="حذف">${ic('trash')}</button></span>` : ''}</li>`)}</ul>`
      : h`<p class="mut">${s.file ? 'أضيفي العنصر وارفعي ملفه (PDF أو صورة أو Word أو PowerPoint)' : 'أضيفي خبراتك من الأحدث إلى الأقدم'}.</p>`}</section>`; })}`;
  // العمود الجانبي: شواهد الأداء للمعلمة (قريبًا)، وسير المنسوبات لمشرفة الدعم
  const side = role === 'teacher' ? h`<aside class="card cvside"><header>${ic('docs')}<h2>شواهد الأداء</h2>${tag('قريبًا', 'gold')}</header><p class="mut">هنا توثّق المعلمة شواهد أدائها لكل عنصر من عناصر الأداء الوظيفي، مرتبطة بسيرتها الذاتية.</p></aside>`
    : can('supervisor') && me ? h`<aside class="card cvside"><header>${ic('users')}<h2>سير المنسوبات</h2>${others.length ? tag(others.length) : ''}</header>${others.length ? h`<div class="cvo">${others.map(o => h`<button class="cvoi" data-act="cvWho" data-id="${o.id}"><span class="cvca">${avatar(o.avatar || DEF_AVATAR)}</span><span><b>${o.name || o.author || ''}</b><small>${o.title || deftitle(o.authorRole)}</small></span></button>`)}</div>` : h`<p class="mut">تظهر هنا السير الذاتية للمعلمات ومديرة المدرسة بعد أن يضفنها.</p>`}</aside>` : '';
  return side ? h`<div class="cvgrid"><div class="cvmain">${main}</div>${side}</div>` : main;
}
export const views = { cv: { html: page } };

const save = async part => { const id = cvId(), c = get('cvs', id); if (c) await api.patch('cvs', id, part); else await api.put('cvs', part, id); refresh(); };
const fields = (s, x = {}) => [...s.f.map(([k, l, t]) => t === 'long' ? { k, label: l, type: 'textarea', rows: 3, value: x[k] || '', mic: 1 } : t === 'date' ? { k, label: l, type: 'date', value: x[k] || '' } : { k, label: l, value: x[k] || '', req: t === 1 ? 1 : 0 }), { k: 'link', label: 'رابط (اختياري)', type: 'url', value: x.link || '', ph: 'https://' }, ...(s.file ? [{ k: 'f', label: x.file ? `استبدال الملف (الحالي: ${x.file.name})` : 'الملف (اختياري)', type: 'file' }] : [])];
const clean = v => { const { f, ...r } = v; if (r.link && !/^https?:\/\//.test(r.link)) throw new Error('اكتبي الرابط كاملًا يبدأ بـ https://'); return r; };
function spec() {
  const c = cv(), role = roleOf(c), skills = (c.skills || '').split(/\n|،|,/).map(x => x.trim()).filter(Boolean), parts = [];
  parts.push({ head: ['البيان', 'القيمة', 'البيان', 'القيمة'], w: [24, 26, 24, 26], rows: [['الاسم', c.name || (mine() ? S.me.name : c.author) || '', 'المسمى', c.title || deftitle(role)], ['سنوات الخدمة في التعليم', yrs(c.teach), SECOND[role] || SECOND.supervisor, yrs(c.super)], ['إجمالي سنوات الخدمة', yrs(total(c)), 'التواصل', [c.email, c.phone].filter(Boolean).join(' · ')]] });
  if (c.bio) parts.push(h`<h3>نبذة</h3><p>${c.bio}</p>`);
  if (skills.length) parts.push(h`<h3>المهارات</h3><p>${skills.join('، ')}</p>`);
  for (const s of SECS) { const L = c[s.k] || []; if (!L.length) continue; parts.push(h`<h3>${s.t}</h3>`, { head: ['م', ...s.f.map(f => f[1])], w: [5, ...s.f.map(f => f[2] === 'long' ? 34 : 61 / Math.max(1, s.f.filter(g => g[2] !== 'long').length))], rows: L.map((x, i) => [i + 1, ...s.f.map(f => shown(f, x[f[0]]))]) }); }
  const nm = c.name || (mine() ? S.me.name : c.author) || ''; return { title: `السيرة الذاتية: ${nm}`, sub: c.title || deftitle(role), portrait: true, name: `السيرة الذاتية - ${nm}`, parts };
}
export const acts = {
  cvWho: e => { ui.who = e.dataset.id || null; refresh(); scrollTo(0, 0); },
  cvEdit: () => { const c = cv(S.me.id); formBox('بيانات السيرة الذاتية', [{ k: 'name', label: 'الاسم', value: c.name || S.me.name || '', req: 1 }, { k: 'title', label: 'المسمى الوظيفي', value: c.title || deftitle(S.me.role) }, { k: 'teach', label: 'سنوات الخدمة في التعليم', type: 'number', value: c.teach ?? '', attr: { min: 0, max: 60 } }, { k: 'super', label: SECOND[S.me.role] || SECOND.supervisor, type: 'number', value: c.super ?? '', attr: { min: 0, max: 60 } }, { k: 'total', label: 'إجمالي سنوات الخدمة (اتركيه فارغًا ليُجمع تلقائيًا)', type: 'number', value: c.total ?? '', attr: { min: 0, max: 60 } }, { k: 'email', label: 'البريد للتواصل (اختياري)', type: 'email', value: c.email || '' }, { k: 'phone', label: 'الجوال (اختياري)', value: c.phone || '' }, { k: 'avatar', label: 'الصورة', type: 'select', options: Object.entries(AVATARS).map(([k, v]) => [k, v.name]), value: c.avatar || DEF_AVATAR }, { k: 'bio', label: 'نبذة مختصرة عنك', type: 'textarea', rows: 4, value: c.bio || '', mic: 1 }], v => save(v), { wide: true }); },
  cvSkills: () => formBox('المهارات', [{ k: 'skills', label: 'مهاراتك، كل مهارة في سطر', type: 'textarea', rows: 9, value: cv(S.me.id).skills || '', mic: 1 }], v => save(v)),
  cvAdd: e => { const s = SECS.find(x => x.k === e.dataset.v); formBox(`إضافة: ${s.t}`, fields(s), async (v, say) => { let file; if (v.f?.[0]) { say('جارٍ رفع الملف…'); file = await api.upload(v.f[0], 'cv'); } await save({ [s.k]: [...(cv(S.me.id)[s.k] || []), { id: uid(), ...clean(v), ...(file ? { file } : {}) }] }); toast('أُضيف'); }, { wide: true }); },
  cvMany: e => { const s = SECS.find(x => x.k === e.dataset.v); formBox(`رفع عدة ملفات: ${s.t}`, [{ k: 'f', label: 'اختاري الملفات (يُنشأ عنصر لكل ملف باسمه، وتعدّلين بياناته بعدها)', type: 'file', multiple: 1, req: 1 }], async (v, say) => { const N = []; for (const [i, f] of v.f.entries()) { say(`رفع ${i + 1} من ${v.f.length}…`); N.push({ id: uid(), [s.f[0][0]]: f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '), file: await api.upload(f, 'cv') }); } await save({ [s.k]: [...(cv(S.me.id)[s.k] || []), ...N] }); toast(`أُضيف ${cnt(N.length, 'ملف واحد', 'ملفان', 'ملفات', 'ملفًا')}`); }, { ok: 'رفع' }); },
  cvItemEdit: e => { const s = SECS.find(x => x.k === e.dataset.id), x = (cv(S.me.id)[s.k] || []).find(y => y.id === e.dataset.v); formBox(`تعديل: ${s.t}`, fields(s, x), async (v, say) => { let file = x.file; if (v.f?.[0]) { say('جارٍ رفع الملف…'); file = await api.upload(v.f[0], 'cv'); if (x.file) api.removeFile(x.file); } await save({ [s.k]: cv(S.me.id)[s.k].map(y => y.id === x.id ? { ...y, ...clean(v), ...(file ? { file } : {}) } : y) }); toast('حُفظ'); }, { wide: true }); },
  cvItemDel: async e => { const s = SECS.find(x => x.k === e.dataset.id), x = (cv(S.me.id)[s.k] || []).find(y => y.id === e.dataset.v); if (!await confirmBox('حذف العنصر', `سيُحذف «${x[s.f[0][0]] || ''}»${x.file ? ' وملفه' : ''} من سيرتك الذاتية.`, 'حذف')) return; await save({ [s.k]: cv(S.me.id)[s.k].filter(y => y.id !== x.id) }); if (x.file) api.removeFile(x.file); },
  cvPdf: async e => { ui.who = e?.dataset?.id || ui.who; toast('جارٍ إعداد الملف…'); await exportPdf(spec()); },
};
