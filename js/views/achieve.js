// منجزات المنصة: صفحة اطلاع فقط لمشرف التنفيذ. أرقام مجمّعة من الخادم دون فتح السجلات نفسها
import { h, ic, ring, bar, btn, tag, empty, ago, hij, fmt, pc, toast } from '../ui.js';
import { all, S, api, school } from '../store.js';
import { SCENE } from '../gate.js';
import { plant, stageOf, STAGES, compute, tierOf } from './honor.js';
import { refresh } from './home.js';
// نسخة مطابقة لدالة achievements في قاعدة البيانات، لنسخة المعاينة
export function local() {
  const ok = t => all(t).filter(x => x.status === 'approved'), P = all('plans').filter(p => p.status === 'published' && p.items?.length), avg = a => Math.round(a.reduce((s, x) => s + x, 0) / a.length), now = new Date(), B = compute(new Date(now.getFullYear(), now.getMonth(), 1)), A = compute(null);
  return {
    school: school().name || '', plans: P.map(p => ({ title: p.title, type: p.type, total: p.items.length, done: p.items.filter(i => i.progress >= 100).length, pct: avg(p.items.map(i => i.progress || 0)) })),
    impact: P.flatMap(p => p.items.filter(i => i.after != null && i.score != null && i.after > i.score).map(i => ({ indicator: i.indicator, before: i.score, after: i.after }))).sort((a, b) => (b.after - b.before) - (a.after - a.before)).slice(0, 8),
    n: { gold: A.filter(r => tierOf(r) === 2).length, diamond: A.filter(r => tierOf(r) === 3).length, initiatives: all('initiatives').length, teachers: A.length, ideas: ok('proposals').length, workshops: ok('programs').filter(p => p.kind === 'workshop').length, programs: ok('programs').length, certificates: all('certificates').length, communities: all('communities').length, posts: all('posts').length, bulletins: all('bulletins').length, contribs: all('contribs').length, resources: all('posts').filter(p => p.files?.length || p.url).length + all('links').length, practices: all('comments').filter(c => c.kind === 'doc' && c.authorRole === 'supervisor').length, awards: all('awards').length },
    inits: all('initiatives').map(x => ({ title: x.title, lead: x.lead || x.author, status: x.status, progress: x.progress || 0 })).sort((a, b) => b.progress - a.progress).slice(0, 12),
    stars: B.filter(r => r.points > 0).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'ar')).slice(0, 3).map(r => ({ name: r.name, subject: r.subject, points: A.find(x => x.id === r.id).points })),
    awards: all('awards').sort((a, b) => b.created.localeCompare(a.created)).slice(0, 6).map(a => ({ kind: a.kind, name: a.toName, text: a.text, created: a.created })),
  };
}
const AW = { star: 'نجمة الشهر', lead: 'مبادرة ملهمة', post: 'مشاركة متميزة', sheet: 'ورقة عمل متميزة', impact: 'أثر في نواتج التعلم', thanks: 'رسالة شكر' };
const TYPE = { improve: 'خطة تحسين', support: 'خطة دعم', operational: 'خطة تشغيلية' };
const num = (v, l, i) => h`<div class="kpi"><span class="ib">${ic(i)}</span><span><b><span data-count="${v}" style="color:inherit;font:inherit;display:inline">${v}</span></b><span>${l}</span></span></div>`;
let loading = false, failed = false;
export function achievements() {
  const D = S.mode === 'preview' ? local() : S.ach;
  if (!D && !loading && !failed) { loading = true; api.achievements().catch(() => { failed = true; }).finally(() => { loading = false; refresh(); }); return empty('award', 'جارٍ تحميل المنجزات…', ''); } // تُحمَّل عند أول فتح، ومنها المشاهدة بعين مشرف التنفيذ من حساب المشرفة
  if (!D) return empty('award', 'تعذر تحميل المنجزات', 'أعد تحميل الصفحة.');
  const n = D.n, av = D.plans.length ? Math.round(D.plans.reduce((s, p) => s + p.pct, 0) / D.plans.length) : null, d = new Date(), none = !D.plans.length && !Object.entries(n).some(([k, v]) => v && !['teachers', 'communities'].includes(k));
  return h`<section class="hero">${SCENE}<div><h1>منجزات المنصة</h1><p>${D.school}<br>${fmt(d)}</p><div class="row">${btn('achRefresh', 'تحديث الأرقام', 'trend', { cls: 'gold mini' })}</div></div>${av != null ? h`<div class="rings">${ring(av, 'متوسط تنفيذ الخطط', 'تنفيذ الخطط', 120)}</div>` : ''}</section>
  <p class="okm">صفحة للاطلاع فقط. تتحدث أرقامها من عمل المدرسة المسجل في المنصة.</p>
  ${none ? empty('award', 'البداية قريبة', 'تظهر المنجزات هنا فور نشر الخطط وبدء مشاركات المعلمات.') : ''}
  <section class="kp">${num(n.teachers, 'معلمات مسجلات', 'users')}${num(n.initiatives, 'مبادرات مدرسية', 'bulb')}${num(n.ideas, 'مقترحات معتمدة', 'edit')}${num(n.programs, 'برامج تدريبية وورش منشورة', 'play')}${num(n.certificates, 'شهادات تدريب صدرت', 'award')}${num(n.communities, 'مجتمعات تعلم مهنية', 'users')}${num(n.posts, 'مشاركات في المجتمعات', 'chat')}${num(n.resources, 'أوراق عمل وموارد', 'file')}${num(n.contribs, 'مساهمات موثقة', 'layers')}${num(n.bulletins, 'إثراءات في المكتبة', 'docs')}${num(n.practices, 'ممارسات موثقة', 'docs')}${num(n.gold, 'عضويات ذهبية', 'star')}${num(n.diamond, 'عضويات ماسية', 'award')}</section>
  <section class="g2"><div class="card"><header>${ic('plan')}<h2>إنجاز الخطط</h2></header>${D.plans.length ? D.plans.map(p => h`<div class="list"><span class="row"><b>${p.title}</b>${TYPE[p.type] ? tag(TYPE[p.type], '') : ''}<b class="num ltr sp">${p.pct}%</b></span>${bar(p.pct)}<small class="mut">المكتمل ${p.done} من ${p.total}</small></div>`) : h`<p class="mut">لم تُنشر خطة تفصيلية بعد.</p>`}</div>
  <div class="card"><header>${ic('trend')}<h2>الأثر المتحقق</h2></header>${D.impact.length ? h`<div class="list">${D.impact.map(i => h`<div class="pk" style="cursor:default"><span>${i.indicator}<small>من ${pc(i.before)} إلى ${pc(i.after)}</small></span><b class="num ltr">+${+(i.after - i.before).toFixed(2)}</b></div>`)}</div>` : h`<p class="mut">يظهر التحسن هنا بعد قياس الدرجات عقب تنفيذ الخطط.</p>`}</div></section>
  ${D.inits.length ? h`<section class="card"><header>${ic('bulb')}<h2>المبادرات</h2></header><div class="list">${D.inits.map(x => h`<div class="pr" style="grid-template-columns:minmax(0,1fr) 120px auto"><span><b>${x.title}</b><br><small class="mut">${x.lead || ''}</small></span>${bar(x.progress)}${tag(...({ idea: ['فكرة', 'b'], run: ['قيد التنفيذ', 'gold'], done: ['مكتملة', 'g'], hold: ['متوقفة مؤقتًا', ''] }[x.status] || ['فكرة', 'b']))}</div>`)}</div></section>` : ''}
  ${D.stars.length ? h`<section class="stackg"><h2>معلمات متميزات هذا الشهر</h2><div class="g3">${D.stars.map(r => h`<article class="card" style="justify-items:center;text-align:center">${plant(stageOf(r.points), 88)}<b>أ. ${r.name}</b><small class="mut">${r.subject || ''}</small>${tag(STAGES[stageOf(r.points)][0], 'g')}</article>`)}</div></section>` : ''}
  ${D.awards.length ? h`<section class="stackg"><h2>آخر التكريمات</h2><div class="g3">${D.awards.map(a => h`<article class="card aw"><header><span class="med">${ic('star')}</span><div><h3>${AW[a.kind] || 'تكريم'}</h3><small class="mut">${ago(a.created)}</small></div></header><b>أ. ${a.name}</b><p class="pre">${a.text}</p></article>`)}</div></section>` : ''}`;
}
export const acts = { achRefresh: async () => { if (S.mode !== 'preview') await api.achievements(); refresh(); toast('حُدّثت الأرقام'); } };
