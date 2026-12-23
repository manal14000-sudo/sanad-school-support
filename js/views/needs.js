// الاحتياج التدريبي: تبني المشرفة استبانة ببرامج تدريبية، وتعبئها المعلمات مرة واحدة باسمهن أو دون اسم،
// وتظهر النتائج للمشرفة مرتبة من الأكثر طلبًا إلى الأقل، مجمّعة حتى لا تُعرف معلمة من تخصصها وخبرتها
import { h, ic, tag, btn, bar, empty, head, formBox, confirmBox, toast, fmt, today, hparts, cnt, $, expBtns } from '../ui.js';
import { all, get, can, S, api, uid } from '../store.js';
import { exportPdf } from '../pdf.js';
import { refresh } from './home.js';

const LEVELS = ['لا يوجد احتياج', 'احتياج منخفض', 'احتياج متوسط', 'احتياج عالٍ', 'احتياج عالٍ جدًا'];
export const SPECS = ['لغة عربية', 'رياضيات', 'علوم', 'دراسات إسلامية', 'لغة إنجليزية', 'مهارات رقمية', 'دراسات اجتماعية', 'تربية فنية', 'تربية بدنية', 'مهارات حياتية وأسرية', 'صفوف أولية', 'تخصص آخر'];
const GRADES = ['الصف الأول', 'الصف الثاني', 'الصف الثالث', 'الصف الرابع', 'الصف الخامس', 'الصف السادس'];
const YEARS = ['من سنة إلى 3 سنوات', 'من 4 إلى 7 سنوات', 'من 8 إلى 10 سنوات', 'أكثر من 10 سنوات'];
const QUALS = ['دبلوم', 'بكالوريوس', 'دبلوم عالٍ', 'ماجستير', 'دكتوراه'];
const MIN = 3; // أقل عدد ردود لعرض نتائج تخصص وحده، حتى لا تُعرف المعلمة من تخصصها
// برامج مقترحة للبداية، تعدّلها المشرفة أو تحذف منها
export const STARTER = [
  ['التخطيط الفعال للدروس', 'التخطيط والتدريس'], ['استراتيجيات التدريس الحديثة', 'التخطيط والتدريس'], ['التعلم النشط', 'التخطيط والتدريس'], ['تنويع أساليب التدريس وفق الفروق الفردية', 'التخطيط والتدريس'],
  ['إدارة الصف والتعامل مع السلوكيات', 'البيئة الصفية'], ['تعزيز الدافعية لدى الطالبات', 'البيئة الصفية'], ['التعامل مع الطالبات ذوات الاحتياجات التعليمية المختلفة', 'البيئة الصفية'],
  ['أساليب التقويم الحديثة', 'التقويم'], ['بناء الاختبارات والأسئلة الجيدة', 'التقويم'], ['تحليل نتائج الطالبات ووضع خطط التحسين', 'التقويم'], ['علاج الفاقد التعليمي', 'التقويم'],
  ['توظيف التقنية في التعليم', 'التقنية والذكاء الاصطناعي'], ['استخدام الذكاء الاصطناعي في التعليم', 'التقنية والذكاء الاصطناعي'], ['كتابة الأوامر للذكاء الاصطناعي في إعداد الدروس والأنشطة', 'التقنية والذكاء الاصطناعي'], ['تصميم عروض وأنشطة تعليمية رقمية', 'التقنية والذكاء الاصطناعي'], ['استخدام المنصات والأدوات التعليمية الرقمية', 'التقنية والذكاء الاصطناعي'],
  ['تنمية مهارات التفكير العليا', 'مهارات الطالبات'], ['تنمية مهارات القراءة والفهم', 'مهارات الطالبات'],
];
const ui = { id: null, tab: 'res', spec: '' };
let mine = null; // الاستبانات التي سلّمتها المعلمة
const loadMine = () => { if (mine || !S.me) return; mine = []; api.needsMine().then(x => { mine = x || []; refresh(); }).catch(() => {}); };
// تصمم الاستبانة مشرفة الدعم أو المديرة وتطّلعان على نتائجها، ويطّلع مشرف التنفيذ على النتائج
const staff = () => can('supervisor', 'principal', 'observer');
const surveys = () => all('needs').filter(s => s.kind === 'survey').sort((a, b) => (b.created || '').localeCompare(a.created || ''));
const answers = id => all('needs_ans').filter(a => a.survey === id);
const done = id => (mine || []).includes(id);
export const needsBadge = () => { if (!can('teacher')) return 0; loadMine(); return mine ? surveys().filter(s => s.open && !done(s.id)).length : 0; };

// ترتيب البرامج: متوسط الاحتياج من 4، ونسبة من اختارت عالٍ أو عالٍ جدًا
function rank(s, A) {
  return (s.programs || []).map(p => {
    const v = A.map(a => a.r?.[p.id]).filter(x => Number.isInteger(x)), n = v.length, hi = v.filter(x => x >= 3).length;
    return { ...p, n, hi, score: n ? Math.round(100 * v.reduce((t, x) => t + x, 0) / (4 * n)) : 0, dist: [0, 1, 2, 3, 4].map(k => v.filter(x => x === k).length) };
  }).sort((a, b) => b.score - a.score || b.hi - a.hi);
}
const count = (A, k) => { const m = {}; A.forEach(a => [].concat(a[k] || []).forEach(x => { m[x] = (m[x] || 0) + 1; })); return Object.entries(m).sort((a, b) => b[1] - a[1]); };

const card = s => { const n = answers(s.id).length; return h`<button class="card hov ini ndc" data-act="ndOpen" data-id="${s.id}"><span class="row"><span class="mti" style="--k:#0f8a6d">${ic('target')}</span>${s.open ? tag('مفتوحة للتعبئة', 'gold') : tag('مغلقة')}${!staff() && done(s.id) ? tag('سلّمتِها', 'g') : ''}</span><b class="t">${s.title}</b><small class="mut">${cnt((s.programs || []).length, 'برنامج واحد', 'برنامجان', 'برامج', 'برنامجًا')}${staff() ? `، ${cnt(n, 'رد واحد', 'ردان', 'ردود', 'ردًا')}` : ''}</small>${!staff() && s.open && !done(s.id) ? h`<span class="tag r" style="justify-self:start">${ic('edit')}بانتظار تعبئتك</span>` : ''}</button>`; };

function list() {
  const L = surveys().filter(s => staff() || s.open || done(s.id));
  return h`${head('الاحتياج التدريبي', staff() ? 'استبانات تحديد احتياج المعلمات من البرامج التدريبية، ونتائجها مرتبة من الأكثر طلبًا إلى الأقل لتخطيط الورش والدورات.' : 'شاركي احتياجك من البرامج التدريبية، لتُبنى الورش والدورات على ما تحتاجينه فعلًا.', staff() ? [btn('ndNew', 'استبانة جديدة', 'plus')] : [])}
  ${L.length ? h`<div class="g3">${L.map(card)}</div>` : empty('target', staff() ? 'لا استبانات بعد' : 'لا استبانة مفتوحة الآن', staff() ? 'أنشئي استبانة، وستجدين فيها برامج مقترحة تعدّلين عليها، ثم افتحيها للمعلمات.' : 'تظهر هنا استبانة الاحتياج التدريبي متى فتحتها مشرفة الدعم.', staff() ? btn('ndNew', 'استبانة جديدة', 'plus') : '')}`;
}

// ───── المشرفة ─────
function results(s) {
  const A0 = answers(s.id), specs = count(A0, 'spec'), okSpec = specs.filter(([, n]) => n >= MIN).map(([k]) => k), sp = okSpec.includes(ui.spec) ? ui.spec : '';
  const A = sp ? A0.filter(a => a.spec === sp) : A0, R = rank(s, A), named = A0.filter(a => a.name);
  if (!A0.length) return h`<section class="card">${empty('users', 'لا ردود بعد', s.open ? 'الاستبانة مفتوحة، وستظهر النتائج هنا مع أول رد. اضغطي «تحديث النتائج» لرؤية الجديد.' : 'افتحي الاستبانة للمعلمات من «فتح الاستبانة» ليبدأ وصول الردود.')}</section>`;
  return h`<section class="card"><header>${ic('chart')}<h2>البرامج من الأكثر طلبًا إلى الأقل</h2><span class="sp">${tag(cnt(A.length, 'رد واحد', 'ردان', 'ردود', 'ردًا'), 'b')}</span></header>
    ${okSpec.length ? h`<div class="seg wrap"><button data-act="ndSpec" data-id="" aria-pressed="${String(!sp)}">كل التخصصات</button>${okSpec.map(k => h`<button data-act="ndSpec" data-id="${k}" aria-pressed="${String(sp === k)}">${k}</button>`)}</div>` : ''}
    <p class="mut sm">النسبة متوسط مستوى الاحتياج (لا يوجد احتياج 0، منخفض 1، متوسط 2، عالٍ 3، عالٍ جدًا 4). ويظهر التخصص وحده متى وصلت ردوده ${MIN} فأكثر، حتى لا تُعرف معلمة من تخصصها.</p>
    <ol class="ndr">${R.map((p, i) => h`<li class="${i < 3 && p.score >= 50 ? 'top' : ''}"><span class="num">${i + 1}</span><span class="nm"><b>${p.name}</b>${p.cat ? h`<small class="mut">${p.cat}</small>` : ''}</span><span class="pr two">${bar(p.score, p.score >= 70 ? 'ok' : '')}<b class="num">${p.score}%</b></span><small class="mut">${p.hi} من ${p.n} احتياجهن عالٍ${i < 3 && p.score >= 50 ? '، من الأكثر طلبًا' : ''}</small></li>`)}</ol></section>
  <div class="g2"><section class="card"><header>${ic('users')}<h2>من أجاب</h2></header>
    ${[['التخصص', specs], ['سنوات الخبرة', count(A0, 'years')], ['المؤهل العلمي', count(A0, 'qual')], ['الصفوف', count(A0, 'grades')]].map(([t, L]) => L.length ? h`<div class="ndd"><b>${t}</b><div class="row">${L.map(([k, n]) => tag(`${k}: ${n}`))}</div></div>` : '')}</section>
    <section class="card"><header>${ic('eye')}<h2>الأسماء</h2></header><p class="mut">${cnt(named.length, 'معلمة واحدة أظهرت اسمها', 'معلمتان أظهرتا اسميهما', 'معلمات أظهرن أسماءهن', 'معلمة أظهرن أسماءهن')}، و${cnt(A0.length - named.length, 'رد واحد', 'ردان', 'ردود', 'ردًا')} دون اسم.</p>
    ${named.length ? h`<ul class="ndn">${named.map(a => h`<li><b>${a.name}</b><small class="mut">${[a.spec, a.years].filter(Boolean).join('، ')}</small></li>`)}</ul>` : ''}</section></div>`;
}
function setup(s) {
  const P = s.programs || [], cats = [...new Set(P.map(p => p.cat || ''))];
  return h`<section class="card"><header>${ic('docs')}<h2>البرامج في الاستبانة</h2><span class="sp row">${btn('ndProg', 'إضافة برنامج', 'plus', { id: s.id, cls: 'mini' })}${btn('ndStarter', 'إضافة البرامج المقترحة', 'bulb', { id: s.id, cls: 'ghost mini' })}</span></header>
    ${P.length ? cats.map(c => h`${c ? h`<h3 class="ndh">${c}</h3>` : ''}<ul class="ndp">${P.filter(p => (p.cat || '') === c).map(p => h`<li><span>${p.name}</span><span class="row"><button class="icb" data-act="ndProgEdit" data-id="${s.id}|${p.id}" aria-label="تعديل ${p.name}">${ic('edit')}</button><button class="icb" data-act="ndProgDel" data-id="${s.id}|${p.id}" aria-label="حذف ${p.name}">${ic('trash')}</button></span></li>`)}</ul>`) : h`<p class="mut">لا برامج بعد. أضيفي برنامجًا، أو أضيفي البرامج المقترحة ثم عدّلي عليها.</p>`}</section>`;
}
function detail(s) {
  const n = answers(s.id).length;
  return h`<div class="acts">${btn('ndBack', 'جميع الاستبانات', 'back', { cls: 'bk' })}</div>
  ${head(s.title, s.intro || 'استبانة تحديد الاحتياج التدريبي للمعلمات', [btn('ndToggle', s.open ? 'إغلاق الاستبانة' : 'فتح الاستبانة للمعلمات', s.open ? 'lock' : 'check', { id: s.id, cls: s.open ? 'ghost' : 'gold' }), btn('ndPreview', 'معاينة كما تراها المعلمة', 'eye', { id: s.id, cls: 'ghost' }), n ? expBtns('ndPdf', 'تقرير النتائج', { id: s.id }) : '', btn('ndReload', 'تحديث النتائج', 'refresh', { id: s.id, cls: 'ghost' })])}
  <div class="row">${s.open ? tag('مفتوحة للتعبئة', 'gold') : tag('مغلقة')}${tag(cnt(n, 'رد واحد', 'ردان', 'ردود', 'ردًا'), 'b')}<span class="sp row">${btn('ndEdit', 'تعديل العنوان والمقدمة والهدف', 'edit', { id: s.id, cls: 'ghost mini' })}<button class="icb" data-act="ndDel" data-id="${s.id}" aria-label="حذف الاستبانة">${ic('trash')}</button></span></div>
  ${s.goal ? h`<p class="mut"><b>الهدف:</b> ${s.goal}</p>` : ''}
  <div class="seg"><button data-act="ndTab" data-id="res" aria-pressed="${String(ui.tab === 'res')}">${ic('chart')}النتائج</button><button data-act="ndTab" data-id="set" aria-pressed="${String(ui.tab === 'set')}">${ic('docs')}البرامج</button></div>
  ${ui.tab === 'set' ? setup(s) : results(s)}`;
}

// ───── المعلمة ─────
const NOTE = 'إذا اخترتِ «لا»: لا يُحفظ اسمك مع إجاباتك، ولا يُربط ردك بحسابك، ولا ترى المشرفة إلا مجموع إجابات المعلمات. يُسجَّل فقط أنك سلّمتِ، حتى لا تتكرر التعبئة.';
const radios = (k, L, v = '') => h`<div class="ndo">${L.map(x => h`<label><input type="radio" name="${k}" value="${x}" ${x === v ? 'checked' : ''}><span>${x}</span></label>`)}</div>`;
function fill(s, preview) {
  const P = s.programs || [], cats = [...new Set(P.map(p => p.cat || ''))];
  return h`<div class="acts">${btn(preview ? 'ndClosePv' : 'ndBack', preview ? 'رجوع إلى الاستبانة' : 'جميع الاستبانات', 'back', { cls: 'bk' })}</div>
  ${head(s.title, s.intro || 'حرصًا على تطوير الأداء المهني وتقديم برامج تدريبية توافق احتياجك الفعلي، نأمل تعبئة هذه الاستبانة بموضوعية.')}
  ${preview ? h`<p class="okm">هذه معاينة لما تراه المعلمة، ولا يُحفظ منها شيء.</p>` : ''}
  ${s.goal ? h`<section class="card ndg"><b>هدف الاستبانة</b><p>${s.goal}</p><small class="mut">${ic('eye')} يمكنك إخفاء اسمك، ونتائج الاستبانة تُعرض مجمّعة.</small></section>` : h`<p class="mut">${ic('eye')} يمكنك إخفاء اسمك، ونتائج الاستبانة تُعرض مجمّعة.</p>`}
  <form class="ndf" data-sub="${preview ? 'ndNoop' : 'ndSend'}" data-id="${s.id}" novalidate>
    <section class="card"><header>${ic('users')}<h2>أولًا: البيانات العامة</h2></header>
      <div class="fld"><b>هل ترغبين بإظهار اسمك مع إجاباتك؟</b>${radios('show', ['لا', 'نعم'], 'لا')}<small class="mut">${NOTE}</small><small class="mut">اسمك في المنصة: ${S.me.name}</small></div>
      <div class="fld"><b>التخصص</b>${radios('spec', SPECS)}</div>
      <div class="fld"><b>الصفوف التي تدرّسينها</b><div class="ndo">${GRADES.map(g => h`<label><input type="checkbox" name="grades" value="${g}"><span>${g}</span></label>`)}</div></div>
      <div class="fld"><b>سنوات الخبرة</b>${radios('years', YEARS)}</div>
      <div class="fld"><b>المؤهل العلمي</b>${radios('qual', QUALS)}</div></section>
    <section class="card"><header>${ic('target')}<h2>ثانيًا: تحديد الاحتياج التدريبي</h2></header><p class="mut">حددي مستوى احتياجك أمام كل برنامج.</p>
      ${cats.map(c => h`${c ? h`<h3 class="ndh">${c}</h3>` : ''}${P.filter(p => (p.cat || '') === c).map((p) => h`<div class="ndq"><b>${P.indexOf(p) + 1}. ${p.name}</b><div class="ndo lv">${LEVELS.map((l, i) => h`<label><input type="radio" name="r_${p.id}" value="${i}"><span>${l}</span></label>`).reverse()}</div></div>`)}`)}</section>
    <div class="err" role="alert" hidden></div>
    <div class="acts"><button class="btn gold" type="submit">${ic('check')}إرسال الاستبانة</button></div></form>`;
}
const page = () => {
  loadMine();
  const s = ui.id && get('needs', ui.id);
  if (!s) return list();
  if (staff()) return ui.pv ? fill(s, true) : detail(s);
  if (done(s.id)) return h`<div class="acts">${btn('ndBack', 'جميع الاستبانات', 'back', { cls: 'bk' })}</div><section class="card ndok">${ic('check')}<h2>سلّمتِ استبانة «${s.title}»، شكرًا لك</h2><p class="mut">تُبنى الورش والدورات على احتياج المعلمات.</p></section>`;
  if (!s.open) return h`<div class="acts">${btn('ndBack', 'جميع الاستبانات', 'back', { cls: 'bk' })}</div><section class="card"><p class="lead">هذه الاستبانة مغلقة الآن.</p></section>`;
  return fill(s);
};

const prog = (s, p = {}) => formBox(p.id ? 'تعديل البرنامج' : 'إضافة برنامج', [
  { k: 'name', label: 'اسم البرنامج', req: 1, value: p.name, full: 1, ph: 'مثل: استخدام الذكاء الاصطناعي في التعليم' },
  { k: 'cat', label: 'المجال (اختياري)', value: p.cat, ph: 'مثل: التقنية والذكاء الاصطناعي'}], async v => {
  const P = [...(s.programs || [])], x = { id: p.id || uid(), name: v.name.trim(), cat: (v.cat || '').trim() };
  const i = P.findIndex(q => q.id === x.id); if (i >= 0) P[i] = x; else P.push(x);
  await api.patch('needs', s.id, { programs: P }); toast(p.id ? 'عُدّل البرنامج' : 'أُضيف البرنامج'); refresh();
});
const pair = e => { const [sid, pid] = e.dataset.id.split('|'); const s = get('needs', sid); return [s, (s.programs || []).find(p => p.id === pid)]; };

export const views = { needs: { html: page } };
export const acts = {
  ndOpen: e => { ui.id = e.dataset.id; ui.tab = 'res'; ui.spec = ''; ui.pv = false; if (location.hash !== '#needs') location.hash = 'needs'; else { refresh(); scrollTo(0, 0); } },
  ndBack: () => { ui.id = null; ui.pv = false; refresh(); },
  ndTab: e => { ui.tab = e.dataset.id; refresh(); },
  ndSpec: e => { ui.spec = e.dataset.id; refresh(); },
  ndPreview: () => { ui.pv = true; refresh(); scrollTo(0, 0); },
  ndClosePv: () => { ui.pv = false; refresh(); },
  ndNoop: () => toast('هذه معاينة، ولا يُحفظ منها شيء'),
  ndReload: async () => { await api.reload('needs_ans'); toast('حُدّثت النتائج'); refresh(); },
  ndNew: () => formBox('استبانة احتياج تدريبي جديدة', [
    { k: 'title', label: 'عنوان الاستبانة', req: 1, full: 1, value: 'استبانة تحديد الاحتياج التدريبي للمعلمات' },
    { k: 'intro', label: 'المقدمة', type: 'textarea', rows: 3, value: 'حرصًا على دعمك وتطوير أدائك المهني، نسعد بمشاركتك في هذه الاستبانة. إجاباتك تساعدنا نصمم ورشًا ودورات تلبي احتياجك الفعلي في الميدان.' },
    { k: 'goal', label: 'هدف الاستبانة', type: 'textarea', rows: 2, value: `التعرف على أولويات الاحتياج التدريبي لدى المعلمات، لبناء خطة الورش والبرامج التدريبية للعام الدراسي ${hparts(today()).y}هـ.` },
    { k: 'starter', label: 'إضافة البرامج المقترحة الآن (تعدّلينها بعد ذلك)', type: 'checkbox', value: true }], async v => {
    const programs = v.starter ? STARTER.map(([name, cat]) => ({ id: uid(), name, cat })) : [];
    const s = await api.put('needs', { kind: 'survey', title: v.title.trim(), intro: v.intro.trim(), goal: (v.goal || '').trim(), programs, open: false });
    ui.id = s.id; ui.tab = 'set'; toast('أُنشئت الاستبانة. راجعي البرامج ثم افتحيها للمعلمات.'); refresh();
  }),
  ndEdit: e => { const s = get('needs', e.dataset.id); formBox('تعديل الاستبانة', [{ k: 'title', label: 'العنوان', req: 1, full: 1, value: s.title }, { k: 'intro', label: 'المقدمة', type: 'textarea', rows: 3, value: s.intro }, { k: 'goal', label: 'هدف الاستبانة', type: 'textarea', rows: 2, value: s.goal }], async v => { await api.patch('needs', s.id, { title: v.title.trim(), intro: v.intro.trim(), goal: (v.goal || '').trim() }); refresh(); }); },
  ndDel: async e => { const s = get('needs', e.dataset.id); if (!await confirmBox('حذف الاستبانة', `ستُحذف «${s.title}» وجميع ردودها (${answers(s.id).length}) نهائيًا.`, 'حذف نهائي')) return; await api.del('needs', s.id); await api.reload('needs_ans').catch(() => {}); ui.id = null; toast('حُذفت الاستبانة وردودها'); refresh(); },
  ndToggle: async e => { const s = get('needs', e.dataset.id); if (!s.open && !(s.programs || []).length) return toast('أضيفي برنامجًا واحدًا على الأقل قبل فتح الاستبانة', 'bad'); if (!s.open && !await confirmBox('فتح الاستبانة', 'ستظهر الاستبانة للمعلمات، ويصلهن إشعار بأنها مفتوحة لتعبئتها.', 'فتح الاستبانة', false)) return; await api.patch('needs', s.id, { open: !s.open }); toast(s.open ? 'أُغلقت الاستبانة' : 'فُتحت الاستبانة، ووصل إشعار للمعلمات'); refresh(); },
  ndProg: e => prog(get('needs', e.dataset.id)),
  ndProgEdit: e => { const [s, p] = pair(e); prog(s, p); },
  ndProgDel: async e => { const [s, p] = pair(e); if (!await confirmBox('حذف البرنامج', `سيُحذف «${p.name}» من الاستبانة${answers(s.id).length ? '، ولن يظهر في النتائج' : ''}.`, 'حذف')) return; await api.patch('needs', s.id, { programs: (s.programs || []).filter(q => q.id !== p.id) }); refresh(); },
  ndStarter: async e => { const s = get('needs', e.dataset.id), have = new Set((s.programs || []).map(p => p.name)); const add = STARTER.filter(([n]) => !have.has(n)).map(([name, cat]) => ({ id: uid(), name, cat })); if (!add.length) return toast('البرامج المقترحة موجودة كلها'); await api.patch('needs', s.id, { programs: [...(s.programs || []), ...add] }); toast(`أُضيف ${cnt(add.length, 'برنامج واحد', 'برنامجان', 'برامج', 'برنامجًا')}`); refresh(); },
  ndSend: async f => {
    const s = get('needs', f.dataset.id), fd = new FormData(f), er = $('.err', f), r = {};
    (s.programs || []).forEach(p => { const v = fd.get('r_' + p.id); if (v !== null) r[p.id] = +v; });
    const miss = (s.programs || []).filter(p => !(p.id in r)).length;
    const fail = m => { er.hidden = false; er.textContent = m; er.scrollIntoView?.({ block: 'center' }); };
    if (!fd.get('spec') || !fd.get('years') || !fd.get('qual')) return fail('اختاري التخصص وسنوات الخبرة والمؤهل العلمي.');
    if (miss) return fail(`بقي ${cnt(miss, 'برنامج واحد', 'برنامجان', 'برامج', 'برنامجًا')} لم تحددي مستوى احتياجك فيه.`);
    try { await api.needsSubmit({ survey: s.id, show: fd.get('show') === 'نعم', spec: fd.get('spec'), grades: fd.getAll('grades'), years: fd.get('years'), qual: fd.get('qual'), ratings: r }); }
    catch (x) { return fail(x.message || 'تعذر الإرسال، أعيدي المحاولة.'); }
    mine = [...(mine || []), s.id]; toast('شكرًا لك، وصلت استبانتك'); refresh(); scrollTo(0, 0);
  },
  ndPdf: async e => {
    const s = get('needs', e.dataset.id), A = answers(s.id), R = rank(s, A); toast('جارٍ إعداد تقرير النتائج…');
    await exportPdf({ title: s.title, sub: `نتائج الاحتياج التدريبي، ${cnt(A.length, 'رد واحد', 'ردان', 'ردود', 'ردًا')}، ${fmt(today())}`, portrait: true, name: `نتائج ${s.title}`, parts: [
      h`<div class="mini blk"><div><b>${A.length}</b>عدد الردود</div><div><b>${(s.programs || []).length}</b>البرامج</div><div><b>${R[0]?.name || '—'}</b>الأكثر طلبًا</div></div>`,
      { head: ['الترتيب', 'البرنامج', 'المجال', 'نسبة الاحتياج', 'احتياج عالٍ', 'عالٍ جدًا', 'عالٍ', 'متوسط', 'منخفض', 'لا يوجد'], w: [7, 30, 15, 9, 9, 6, 6, 6, 6, 6], rows: R.map((p, i) => [i + 1, p.name, p.cat || '', `${p.score}%`, `${p.hi} من ${p.n}`, p.dist[4], p.dist[3], p.dist[2], p.dist[1], p.dist[0]]) },
      { head: ['البيان', 'التوزيع'], w: [20, 80], rows: [['التخصص', count(A, 'spec')], ['سنوات الخبرة', count(A, 'years')], ['المؤهل العلمي', count(A, 'qual')], ['الصفوف', count(A, 'grades')]].map(([t, L]) => [t, L.map(([k, n]) => `${k}: ${n}`).join('، ') || '—']) }] });
  },
};
