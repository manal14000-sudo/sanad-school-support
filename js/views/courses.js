// الدورات والورش التزامنية: تضيفها مشرفة الدعم أو المديرة، وتجيب المعلمة عن أسئلتها فتصدر شهادة حضورها،
// ثم تعتمدها المديرة بتوقيعها وختم المدرسة (أو تطبعها وتختمها بيدها). مقدمة الدورة يمينًا والمديرة يسارًا دائمًا
import { h, raw, ic, $, tag, btn, empty, head, formBox, confirmBox, toast, modal, signPad, celebrate, fmtS, cnt, iso, today } from '../ui.js';
import { all, get, can, S, api, mine, viewing, school } from '../store.js';
import { courseCert, certHtml, hnum } from '../pdf.js';
import { quizOf, passed } from './quiz.js';
import { mySig } from './ftools.js';
import { mayStamp, stampCfg, stampPng } from '../stamp.js';
import { safeUrl } from './community.js';
import { refresh } from './home.js';
const ui = { id: null };
const TYPE = { workshop: 'ورشة عمل', course: 'دورة تدريبية' };
const ended = c => (c.end || c.start) <= iso(today());
const certOf = (c, u = S.me.id) => get('course_certs', `${c.id}_${u}`);
const certs = c => all('course_certs').filter(x => x.course === c.id && x.kind === 'att');
const thanksOf = c => get('course_certs', `${c.id}_thanks`);
const pending = () => all('course_certs').filter(x => x.kind === 'att' && x.status === 'pending');
const editor = c => can('supervisor') || (can('principal') && mine(c));
const ST = { pending: ['بانتظار اعتماد المديرة', 'gold'], approved: ['معتمدة', 'g'], returned: ['أعيدت للمراجعة', 'bad'] };
export const coursesBadge = () => can('principal') ? pending().length : can('teacher') ? all('course_certs').filter(x => x.toId === S.me.id && x.status === 'returned').length : 0;
const when = c => c.type === 'course' && c.end !== c.start ? `من ${fmtS(c.start)} إلى ${fmtS(c.end)}` : fmtS(c.start);
const meta = c => h`<div class="csmeta"><span>${ic('cal')}${when(c)}</span>${c.type === 'course' ? h`<span>${cnt(c.days, 'يوم واحد', 'يومان', 'أيام', 'يومًا')}</span>` : ''}${c.hours ? h`<span>${ic('clock')}${cnt(+c.hours, 'ساعة', 'ساعتان', 'ساعات', 'ساعة')}</span>` : ''}<span>${ic('users')}${c.presenter}</span></div>`;
// ما يظهر للمعلمة على بطاقة الدورة
function myState(c) {
  const x = certOf(c), q = quizOf('courses', c.id);
  if (x) return tag(...ST[x.status]);
  if (q) return passed('courses', c.id) ? tag('اجتزتِ الأسئلة', 'g') : tag('أسئلة الدورة بانتظارك', 'gold');
  return ended(c) ? tag('اطلبي شهادتك', 'gold') : tag('قادمة');
}
const card = c => h`<button class="cscard hov" data-act="csOpen" data-id="${c.id}"><div class="row">${tag(TYPE[c.type], c.type === 'course' ? '' : 'gold')}${can('teacher') ? myState(c) : can('principal', 'supervisor') ? (n => n ? tag(cnt(n, 'شهادة بانتظار الاعتماد', 'شهادتان بانتظار الاعتماد', 'شهادات بانتظار الاعتماد', 'شهادة بانتظار الاعتماد'), 'gold') : '')(certs(c).filter(x => x.status === 'pending').length) : ''}</div><h3>${c.title}</h3>${meta(c)}</button>`;
function html() {
  const c = get('courses', ui.id); if (c) return course(c);
  const C = all('courses').filter(x => !x.hidden).sort((a, b) => (b.start || '').localeCompare(a.start || '')), P = can('principal') ? pending() : [];
  const M = can('teacher') ? all('course_certs').filter(x => x.toId === S.me.id) : can('supervisor') ? all('course_certs').filter(x => x.kind === 'thanks' && x.toId === S.me.id) : [];
  return h`${head('الدورات والورش التزامنية', can('teacher') ? 'بعد حضورك الدورة أجيبي عن أسئلتها، فتصدر شهادة حضورك وتصل إلى مديرة المدرسة لاعتمادها.' : can('principal') ? 'اعتمدي شهادات الحضور بتوقيعك وختم المدرسة، وأصدري شهادة الشكر لمقدمة الدورة.' : 'الدورات والورش المباشرة، وشهادات الحضور التي تعتمدها مديرة المدرسة.', can('supervisor', 'principal') && !viewing() ? btn('csNew', 'دورة أو ورشة جديدة', 'plus') : '')}
  ${P.length ? h`<section class="card"><header>${ic('award')}<h2>شهادات بانتظار اعتمادك</h2><span class="tag gold sp">${P.length}</span></header>${P.map(x => h`<div class="csrow"><span><b>${x.toName}</b><br><small class="mut">${x.title}، ${x.type === 'course' ? 'دورة' : 'ورشة'} ${hnum(x.start)}</small></span><span class="row">${btn('csView', 'معاينة', 'eye', { id: x.id, cls: 'ghost mini' })}${btn('csApprove', 'اعتماد', 'check', { id: x.id, cls: 'mini' })}${btn('csReturn', 'إعادة', 'back', { id: x.id, cls: 'ghost mini' })}</span></div>`)}${P.length > 1 ? h`<div class="acts">${btn('csApprove', `اعتماد الكل (${P.length})`, 'check', { id: '*', cls: 'gold' })}</div>` : ''}</section>` : ''}
  ${M.length ? h`<section class="card"><header>${ic('award')}<h2>شهاداتي</h2></header>${M.map(x => h`<div class="csrow"><span><b>${x.title}</b><br><small class="mut">${x.kind === 'thanks' ? 'شهادة شكر وتقدير' : 'شهادة حضور'}</small></span><span class="row">${tag(...ST[x.status])}${x.status === 'approved' ? btn('csCert', 'تحميل', 'down', { id: x.id, cls: 'gold mini' }) : ''}</span></div>`)}</section>` : ''}
  ${C.length ? h`<div class="csg">${C.map(card)}</div>` : empty('award', 'لا توجد دورات بعد', can('supervisor', 'principal') ? 'أضيفي دورة أو ورشة، ثم أسئلتها، لتصدر شهادات الحضور.' : 'ستظهر الدورات والورش هنا فور إضافتها.')}`;
}
function course(c) {
  const ed = editor(c) && !viewing(), q = quizOf('courses', c.id), x = can('teacher') && certOf(c), L = certs(c), th = thanksOf(c);
  const teacher = () => {
    if (x) return h`<div class="row">${tag(...ST[x.status])}${x.status === 'approved' ? h`${btn('csCert', 'تحميل الشهادة', 'down', { id: x.id, cls: 'gold' })}${btn('csCert', 'طباعة', 'print', { id: x.id, data: 'print', cls: 'ghost' })}` : btn('csView', 'معاينة الشهادة', 'eye', { id: x.id, cls: 'ghost' })}</div>${x.status === 'returned' ? h`<p class="err">${x.note ? h`<b>ملاحظة المديرة:</b> ${x.note}` : 'أعادت المديرة الشهادة.'}</p>${btn('csAgain', 'إعادة الطلب', 'go', { id: c.id })}` : ''}`;
    if (q) return passed('courses', c.id) ? btn('csReq', 'إرسال شهادتي للاعتماد', 'award', { id: c.id, cls: 'gold' }) : h`<p>أجيبي عن أسئلة الدورة، وبعد اجتيازها تصدر شهادتك وتصل إلى المديرة.</p>${btn('quizTake', 'أسئلة الدورة', 'star', { id: c.id, data: 'courses', cls: 'gold' })}`;
    return ended(c) ? btn('csReq', 'طلب شهادة الحضور', 'award', { id: c.id, cls: 'gold' }) : h`<p class="mut">تُطلب الشهادة بعد انتهاء الدورة.</p>`;
  };
  return h`<header class="vh"><div class="row"><button class="btn bk" data-act="csOpen" data-id="">${ic('back')}الدورات</button><h1>${c.title}</h1>${tag(TYPE[c.type], c.type === 'course' ? '' : 'gold')}</div><div class="acts">${ed ? h`${btn('csEdit', 'تعديل', 'edit', { id: c.id, cls: 'ghost' })}${btn('csDel', 'حذف', 'trash', { id: c.id, cls: 'ghost' })}` : ''}</div></header>
  <div class="g21"><div class="stackg"><section class="card">${meta(c)}${c.desc ? h`<p class="pre">${c.desc}</p>` : ''}${c.link ? h`<a class="btn ghost" href="${safeUrl(c.link)}" target="_blank" rel="noopener noreferrer">${ic('go')}رابط الدورة</a>` : ''}</section>
  ${can('teacher') ? h`<section class="card"><header>${ic('award')}<h2>شهادة الحضور</h2></header>${teacher()}</section>` : ''}
  ${can('supervisor', 'principal') ? h`<section class="card"><header>${ic('users')}<h2>شهادات الحضور</h2><span class="tag sp">${L.length}</span></header>${L.length ? L.sort((a, b) => (a.toName || '').localeCompare(b.toName || '', 'ar')).map(y => h`<div class="csrow"><span><b>${y.toName}</b>${y.note && y.status === 'returned' ? h`<br><small class="mut">${y.note}</small>` : ''}</span><span class="row">${tag(...ST[y.status])}${btn('csView', 'معاينة', 'eye', { id: y.id, cls: 'ghost mini' })}${can('principal') && !viewing() && y.status !== 'approved' ? btn('csApprove', 'اعتماد', 'check', { id: y.id, cls: 'mini' }) : ''}${can('principal') && !viewing() && y.status === 'pending' ? btn('csReturn', 'إعادة', 'back', { id: y.id, cls: 'ghost mini' }) : ''}</span></div>`) : h`<p class="mut">لم تصدر شهادات بعد. تصدر لكل معلمة بعد اجتيازها أسئلة الدورة${q ? '' : '، أو بعد انتهاء الدورة إن لم تُضف أسئلة'}.</p>`}</section>` : ''}</div>
  <aside class="stackg">${ed ? h`<section class="card"><header>${ic('star')}<h2>أسئلة الدورة</h2></header><p class="mut sm">تنجح المعلمة بإجابة 70% فأكثر، فتصدر شهادتها تلقائيًا.</p><div class="row">${btn('quizEdit', q ? `تعديل الأسئلة (${q.questions.length})` : 'إضافة أسئلة', 'edit', { id: c.id, data: 'courses', cls: 'ghost' })}${q ? btn('quizTake', 'معاينة', 'eye', { id: c.id, data: 'courses', cls: 'ghost' }) : ''}</div></section>
  <section class="card"><header>${ic('check')}<h2>توقيع مقدمة الدورة</h2></header><p class="mut sm">يظهر يمين الشهادة باسم ${c.presenter}.</p>${c.psign ? h`<div class="stv"><img src="${c.psign}" alt="توقيع مقدمة الدورة" style="max-height:70px"></div>` : ''}<div class="row">${btn('csSign', c.psign ? 'تغيير التوقيع' : 'إضافة التوقيع', 'edit', { id: c.id, cls: 'ghost' })}${c.psign ? btn('csUnsign', 'إزالة', 'trash', { id: c.id, cls: 'ghost' }) : ''}</div></section>` : ''}
  ${can('principal') && !viewing() || th ? h`<section class="card"><header>${ic('heart')}<h2>شهادة شكر لمقدمة الدورة</h2></header>${th ? h`<div class="row">${tag('صدرت', 'g')}${btn('csCert', 'تحميل', 'down', { id: th.id, cls: 'gold mini' })}${btn('csView', 'معاينة', 'eye', { id: th.id, cls: 'ghost mini' })}</div>` : h`<p class="mut sm">شهادة شكر وتقدير باسم ${c.presenter}، بتوقيعك وختم المدرسة.</p>${btn('csThanks', 'إصدار شهادة الشكر', 'award', { id: c.id, cls: 'gold' })}`}</section>` : ''}</aside></div>`;
}
const fields = c => [
  { k: 'type', label: 'النوع', type: 'select', options: [['workshop', 'ورشة عمل (يوم واحد)'], ['course', 'دورة تدريبية (أكثر من يوم)']], value: c?.type || 'workshop' },
  { k: 'title', label: 'العنوان', req: 1, full: 1, value: c?.title },
  { k: 'presenter', label: 'مقدمة الدورة', req: 1, value: c?.presenter ?? (can('supervisor') ? 'أ. ' + S.me.name : ''), hint: 'كما تريدين أن يظهر في الشهادة.' },
  { k: 'mine', label: 'أنا مقدمة هذه الدورة', type: 'checkbox', value: c ? c.presenterId === S.me.id : can('supervisor') },
  { k: 'start', label: 'التاريخ (أو تاريخ البداية)', type: 'date', req: 1, value: c?.start },
  { k: 'end', label: 'تاريخ النهاية (للدورة فقط)', type: 'date', value: c?.type === 'course' ? c.end : '' },
  { k: 'hours', label: 'عدد الساعات التدريبية', type: 'number', value: c?.hours, attr: { min: 0, step: 'any' }, hint: 'اتركيه فارغًا ليُحسب اليوم التدريبي بخمس ساعات.' },
  { k: 'link', label: 'رابط الحضور (اختياري)', type: 'url', value: c?.link, full: 1 },
  { k: 'desc', label: 'وصف مختصر (اختياري)', type: 'textarea', rows: 2, value: c?.desc },
];
const clean = (v, c) => { const { mine: me, ...d } = v; if (d.type === 'course' && !d.end) throw new Error('اختاري تاريخ نهاية الدورة'); if (d.type === 'course' && d.end < d.start) throw new Error('تاريخ النهاية قبل تاريخ البداية'); const end = d.type === 'course' ? d.end : d.start, days = Math.round((Date.parse(end) - Date.parse(d.start)) / 864e5) + 1; return { ...d, hours: d.hours ?? days * 5, end, presenterId: me ? S.me.id : (c?.presenterId === S.me.id ? null : c?.presenterId ?? null), psign: c?.psign || null }; };
// اليوم التدريبي = خمس ساعات تدريبية (قاعدة مشرفة الدعم)، ما لم تُكتب الساعات
// تصغير صورة التوقيع أو الختم حتى يقبلها الخادم
async function fit(u, max = 170000) {
  if (!u || u.length <= max) return u || null; const im = new Image(); await new Promise((r, j) => { im.onload = r; im.onerror = j; im.src = u; });
  for (let k = .8; k > .15; k *= .8) { const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); const o = c.toDataURL('image/png'); if (o.length <= max) return o; }
  return null;
}
// المديرة تختار: توقيعها الإلكتروني وختم المدرسة، أو تطبع الشهادة وتوقّع وتختم بيدها
function approveBox(n) {
  return new Promise(done => {
    let out = null; const st = mayStamp() && (stampCfg().mode === 'auto' || stampCfg().img);
    const m = modal(n > 1 ? `اعتماد ${cnt(n, 'شهادة', 'شهادتين', 'شهادات', 'شهادة')}` : 'اعتماد الشهادة', h`<p class="lead">كيف تعتمدين ${n > 1 ? 'الشهادات' : 'الشهادة'}؟ توقيعك يظهر يسار الشهادة، والختم في الوسط بينك وبين مقدمة الدورة.</p>
      <div class="list"><button class="pk" type="button" data-k="e" style="text-align:start;width:100%"><span><b>توقيعي الإلكتروني وختم المدرسة</b><small>${st ? 'تصل الشهادة للمعلمة جاهزة.' : 'لم تحددي ختم المدرسة بعد، فتظهر الشهادة بتوقيعك وبلا ختم. حدديه من «الحساب والتفضيلات».'}</small></span>${ic('check')}</button>
      <button class="pk" type="button" data-k="p" style="text-align:start;width:100%"><span><b>أطبعها وأوقّع وأختم بيدي</b><small>تصل الشهادة معتمدة، وتبقى خانة توقيعك ومكان الختم فارغة للطباعة.</small></span>${ic('print')}</button></div>
      <div class="acts"><button class="btn ghost" type="button" data-x>إلغاء</button></div>`, { onClose: () => done(out) });
    m.el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { out = b.dataset.k; m.close(); });
  });
}
async function myApproval(k) {
  if (k === 'p') return { paper: true, ssign: null, stamp: null };
  let s = mySig(); if (!s) { s = await signPad('توقيعك على الشهادات', 'يظهر يسار الشهادة فوق اسمك. يُحفظ في هذا الجهاز لتستخدميه مرة أخرى.'); if (!s) return null; try { localStorage.setItem(`sanad-sig-${S.me.id}`, s); } catch { /* لا يمنع الاعتماد */ } }
  const stp = mayStamp() ? await stampPng().catch(() => null) : null;
  return { paper: false, ssign: await fit(s), stamp: await fit(stp) };
}
const req = async id => { await api.put('course_certs', { course: id }); celebrate(); toast('صدرت شهادتك، وأُرسلت إلى مديرة المدرسة لاعتمادها'); refresh(); };
// بعد اجتياز أسئلة الدورة تصدر الشهادة تلقائيًا
addEventListener('sanad:qpass', e => { const q = e.detail; if (q?.of !== 'courses' || !can('teacher')) return; const c = get('courses', q.ref); if (c && !certOf(c)) req(c.id).catch(x => toast(x.message || 'تعذر إصدار الشهادة', 'bad')); });
export const views = { courses: { html } };
export const acts = {
  csOpen: e => { ui.id = e.dataset.id || null; refresh(); scrollTo(0, 0); },
  csNew: () => formBox('دورة أو ورشة جديدة', fields(), async v => { const r = await api.put('courses', clean(v)); ui.id = r.id; toast('أُضيفت. أضيفي أسئلتها لتصدر الشهادات بعد اجتيازها.'); refresh(); }, { wide: true, ok: 'إضافة' }),
  csEdit: e => { const c = get('courses', e.dataset.id); formBox('تعديل الدورة', fields(c), async v => { await api.patch('courses', c.id, clean(v, c)); toast('حُفظ التعديل'); refresh(); }, { wide: true }); },
  csDel: async e => { const c = get('courses', e.dataset.id); if (!await confirmBox('حذف الدورة', `ستُحذف «${c.title}» وأسئلتها. الشهادات الصادرة تبقى عند أصحابها.`, 'حذف')) return; await api.del('courses', c.id); if (quizOf('courses', c.id)) { await api.del('quizzes', 'courses_' + c.id).catch(() => {}); await api.del('quizkeys', 'courses_' + c.id).catch(() => {}); } ui.id = null; toast('حُذفت الدورة'); refresh(); },
  csSign: async e => { const c = get('courses', e.dataset.id), own = c.presenterId === S.me.id && mySig(); let s = null;
    if (own && await confirmBox('توقيع مقدمة الدورة', 'أستخدم توقيعك المحفوظ في هذا الجهاز؟', 'استخدام توقيعي المحفوظ', false)) s = mySig(); else s = await signPad('توقيع مقدمة الدورة', `وقّعي باسم ${c.presenter}، أو ارفعي صورة توقيعها على ورقة بيضاء.`);
    if (!s) return; const f = await fit(s); if (!f) throw new Error('صورة التوقيع كبيرة جدًا'); await api.patch('courses', c.id, { psign: f }); toast('حُفظ توقيع مقدمة الدورة'); refresh(); },
  csUnsign: async e => { await api.patch('courses', e.dataset.id, { psign: null }); refresh(); },
  csReq: e => req(e.dataset.id),
  csAgain: async e => { const c = get('courses', e.dataset.id), x = certOf(c); if (x) await api.del('course_certs', x.id); await req(c.id); },
  csApprove: async e => {
    const L = e.dataset.id === '*' ? pending() : [get('course_certs', e.dataset.id)]; const k = await approveBox(L.length); if (!k) return; const a = await myApproval(k); if (!a) return;
    for (const [i, x] of L.entries()) { if (L.length > 1) toast(`اعتماد ${i + 1} من ${L.length}`); await api.patch('course_certs', x.id, { status: 'approved', note: '', ...a }); }
    celebrate(); toast(L.length > 1 ? 'اعتُمدت الشهادات ووصلت إلى المعلمات' : 'اعتُمدت الشهادة ووصلت إلى المعلمة'); refresh();
  },
  csReturn: e => { const x = get('course_certs', e.dataset.id); formBox('إعادة الشهادة', [{ k: 'note', label: `سبب الإعادة إلى ${x.toName}`, type: 'textarea', rows: 2, req: 1 }], async v => { await api.patch('course_certs', x.id, { status: 'returned', note: v.note, ssign: null, stamp: null }); toast('أُعيدت الشهادة'); refresh(); }, { ok: 'إعادة' }); },
  csThanks: async e => { const c = get('courses', e.dataset.id), k = await approveBox(1); if (!k) return; const a = await myApproval(k); if (!a) return; await api.put('course_certs', { kind: 'thanks', course: c.id, ...a }); celebrate(); toast('صدرت شهادة الشكر والتقدير'); refresh(); },
  csCert: async e => { const x = get('course_certs', e.dataset.id); if (!e.dataset.v) toast('جارٍ تجهيز الشهادة…'); await courseCert(x, !!e.dataset.v); },
  csView: e => { const x = get('course_certs', e.dataset.id); modal(x.kind === 'thanks' ? 'شهادة الشكر والتقدير' : `شهادة ${x.toName}`, h`<div class="csprev">${certHtml(x)}</div>${x.status === 'approved' ? h`<div class="acts">${btn('csCert', 'تحميل PDF', 'down', { id: x.id, cls: 'gold' })}</div>` : h`<p class="mut sm">تظهر خانة توقيع المديرة والختم بعد الاعتماد.</p>`}`, { wide: true }); },
};
