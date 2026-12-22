// تحليل النتائج: مكان تحليل نتائج الطالبات في المواد الدراسية. الصفحة الآن تعرّف بالفكرة،
// والقالب والقراءة واللوحة التفاعلية تُبنى بعد مراجعة قوالب المعلمات.
import { h, ic, head } from '../ui.js';
import { can } from '../store.js';

const step = (n, i, t, d) => h`<div class="rsx"><span class="rsn">${n}</span><span class="tpi">${ic(i)}</span><div><b>${t}</b><p class="mut sm">${d}</p></div></div>`;
function page() {
  return h`${head('تحليل النتائج', can('teacher') ? 'حللي نتائج طالباتك في موادك بضغطة، وشاركي التحليل جاهزًا.' : 'تحليل نتائج الطالبات في المواد الدراسية، ترفعه المعلمة وتراه المدرسة.')}
  <section class="card rsh"><div><span class="tag gold">${ic('clock')}قريبًا</span><h2>من ملف النتائج إلى لوحة تحليل تفاعلية</h2><p>ترفع المعلمة نتائج طالباتها على قالب سَنَد، ويطلع التحليل تلقائيًا: لوحة تتغير بحسب المرحلة والصف والمادة، تُطبع PDF أو تُعرض إنفوجرافيك وعرضًا تقديميًا.</p></div><span class="rsi">${ic('chart')}</span></section>
  <section class="card"><header>${ic('layers')}<h2>كيف سيعمل؟</h2></header><div class="rsxs">
    ${step(1, 'down', 'تنزيل القالب', 'قالب موحد للنتائج، نصممه بعد الاطلاع على قوالب المعلمات الحالية.')}
    ${step(2, 'up', 'رفع النتائج', 'ترفع المعلمة الملف المعبأ لكل صف ومادة، وتراجع ما انقرأ قبل الحفظ.')}
    ${step(3, 'chart', 'لوحة تفاعلية', 'اختاري المرحلة والصف والمادة، فتتغير الرسوم: المتوسطات والإتقان والفئات والمهارات.')}
    ${step(4, 'tv', 'مشاركة التحليل', 'PDF للطباعة، أو إنفوجرافيك، أو عرض تقديمي في اجتماع القسم.')}</div></section>
  <section class="card rsd" aria-hidden="true"><header>${ic('grid')}<h2>شكل اللوحة</h2><span class="tag">معاينة</span></header>
    <div class="flt">${['المرحلة', 'الصف', 'المادة'].map(t => h`<div class="fld"><label>${t}</label><select disabled><option>${t}</option></select></div>`)}</div>
    <div class="kp">${[['ltr', '—', 'متوسط الصف'], ['ltr', '—', 'نسبة الإتقان'], ['ltr', '—', 'يحتجن خطة علاجية'], ['ltr', '—', 'أعلى مهارة']].map(([c, v, t]) => h`<div class="kpi"><span><b class="${c}">${v}</b><span>${t}</span></span></div>`)}</div>
    <div class="rsbars">${[62, 78, 54, 85, 70, 47, 90].map(v => h`<i style="height:${v}%"></i>`)}</div></section>`;
}
export const views = { results: { html: page } };
