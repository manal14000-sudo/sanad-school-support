// تصدير الخطة: ملف PDF واحد بتصميم موحد يجمع ما تختاره المشرفة (الخطط وتحليل سوات)،
// بغلاف أمامي وخلفي، وصفحة البسملة، ومقدمة، وفهرس، وختام، وعبارة تحفيزية أسفل كل صفحة.
import { h, ic, formBox, toast, LOGO, fmt } from '../ui.js';
import { all, can, school } from '../store.js';
import { PLAN, QUADS, areaName, areaRank } from '../data.js';
import { exportBook, SIGN, logoOn } from '../pdf.js';
import { planSpec } from './plans.js';

// عبارات تحفيزية تتنوع أسفل الصفحات
const QUOTES = [
  'التحسين المستمر رحلة نخطوها معًا، وكل خطوة صغيرة تصنع فرقًا كبيرًا.',
  'الدعم الحقيقي يبدأ بالإصغاء، ويكتمل بالمتابعة.',
  'حين تؤمن المعلمة بقدرات طالبتها، تتسع أمامها آفاق التعلم.',
  'نتعلم من بياناتنا، ونبني على نقاط قوتنا، ونعالج فجواتنا بثقة.',
  'دافعية الطالبة شرارة، ورعايتها مسؤوليتنا جميعًا.',
  'التطوير المهني استثمار في المعلمة يعود أثره على كل طالبة.',
  'المدرسة المتعلمة تراجع ممارساتها وتجدد أساليبها دون توقف.',
  'الشراكة مع الأسرة جسر يصل التعلم بين البيت والمدرسة.',
  'كل نسبة إتقان خلفها طالبة تستحق فرصة أفضل.',
  'التخطيط الواضح يختصر الطريق، والعمل المشترك يضاعف الأثر.',
  'التميز ليس محطة نصل إليها، بل عادة نمارسها كل يوم.',
  'حين نحتفي بالتقدم الصغير، نصنع الإصرار على الإنجاز الكبير.',
  'بيئة آمنة ومحفزة هي أول شروط التعلم العميق.',
  'التغذية الراجعة البناءة مرآة تعكس الطريق نحو الأفضل.',
  'نعمل بروح الفريق، لأن نجاح طالباتنا مسؤولية مشتركة.',
  'التعليم رسالة، والتحسين المستمر وفاء لهذه الرسالة.',
];
const INTRO = [
  'تقوم المؤسسات الناجحة على مبدأ التحسين المستمر، إذ تراجع واقعها بصورة دورية، وتقيس أثر ممارساتها، وتبني قراراتها على البيانات والشواهد. والمدرسة بوصفها مؤسسة تربوية تعنى ببناء الإنسان، أولى المؤسسات بتبني هذا المبدأ وترسيخه في ثقافتها اليومية.',
  'ويأتي هذا الملف ثمرة لعمل تشاركي بين مشرفة الدعم المدرسي وقيادة المدرسة ومعلماتها، انطلق من تشخيص الواقع وتحليل نتائج التقويم، وانتهى إلى خطط عملية واضحة الأهداف والإجراءات والمسؤوليات، تسعى إلى تعزيز نقاط القوة، ومعالجة جوانب الاحتياج، واستثمار الفرص المتاحة.',
  'إن التطوير في التعليم ليس مهمة موسمية، بل مسار متصل يتطلب متابعة التنفيذ، وقياس الأثر، والتعلم من التجربة. ونأمل أن تكون هذه الخطط دليلًا عمليًا يوجه الجهود، ويوحد الرؤية، ويسهم في رفع جودة التعلم وتحقيق نواتج أفضل لطالباتنا.',
];
const CLOSE = 'نسأل الله أن يكتب لهذه الجهود القبول والتوفيق، وأن تكون هذه الخطط بداية لعمل متقن يلمس أثره في تعلم الطالبات ونموهن. والشكر موصول لقيادة المدرسة ومعلماتها على تعاونهن وحرصهن، فالنجاح ثمرة عمل مشترك، والتحسين طريق نمضي فيه معًا.';

const sch = () => school() || {};
const sup = () => sch().supervisor || 'أ. منال محمود النمري';
const cover = (title, items, back) => h`<div class="bkcov${back ? ' back' : ''}">
  <div class="bkdeco"><i></i><i></i><i></i></div>
  ${back ? h`<div class="bkc"><div class="bklogo">${LOGO}<b>سَنَد</b><small>للدعم المدرسي</small></div><p class="bkline">${QUOTES[0]}</p><p class="bksm">أُعد عبر منصة سَنَد للدعم المدرسي</p></div>`
    : h`<div class="bkc">${logoOn() ? h`<div class="bklogo">${LOGO}<b>سَنَد</b><small>للدعم المدرسي</small></div>` : ''}<small class="bkk">${sch().name || ''}</small><h1>${title}</h1>${sch().year ? h`<p class="bky">العام الدراسي ${sch().year}</p>` : ''}
      <ul class="bkin">${items.map(t => h`<li>${t}</li>`)}</ul>
      <div class="bkby"><span>إعداد</span><b>مشرفة الدعم المدرسي</b><b>${sup()}</b>${sch().principal ? h`<span>بالشراكة مع مديرة المدرسة</span><b>${sch().principal}</b>` : ''}</div><p class="bksm">${fmt(new Date())}</p></div>`}</div>`;
const basmala = () => h`<div class="bkbas"><div class="bkorn"></div><p>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p><div class="bkorn"></div></div>`;
const intro = () => h`<div class="bktxt"><h2>المقدمة</h2>${INTRO.map(p => h`<p>${p}</p>`)}</div>`;
const closing = () => h`<div class="bktxt bkend"><h2>الختام</h2><p>${CLOSE}</p><div class="bksig">${SIGN()}</div></div>`;
const banner = (n, t, sub) => h`<div class="bksec"><span>${String(n).padStart(2, '0')}</span><div><h2>${t}</h2>${sub ? h`<p>${sub}</p>` : ''}</div></div>`;

// أقسام سوات: جدول لكل ربع، مرتبة حسب المجال
const swotParts = () => Object.entries(QUADS).flatMap(([q, [t]]) => { const Q = all('swot').filter(x => x.quad === q).sort((a, b) => areaRank(a.area) - areaRank(b.area) || (a.n || 0) - (b.n || 0));
  return Q.length ? [h`<h3>${t}</h3>`, { head: ['م', 'المجال', 'العبارة'], w: [5, 17, 78], rows: Q.map((x, i) => [i + 1, areaName(x.area), x.text]) }] : []; });
const ORDER = { improve: 1, support: 2, operational: 3 };
export const sources = () => [...all('plans').filter(p => (p.items || []).length && (p.status === 'published' || can('supervisor'))).sort((a, b) => (ORDER[a.type] || 9) - (ORDER[b.type] || 9)).map(p => ({ id: 'p:' + p.id, label: `${PLAN[p.type] || 'خطة'}: ${p.title}`, p })),
  ...(all('swot').length ? [{ id: 'swot', label: `تحليل سوات (${all('swot').length} عبارة)` }] : [])];

export async function book(pick, portrait, title) {
  const S = sources().filter(s => pick.includes(s.id)); if (!S.length) throw new Error('اختاري قسمًا واحدًا على الأقل.');
  const names = S.map(s => s.p ? PLAN[s.p.type] || s.p.title : 'تحليل سوات'), parts = [];
  S.forEach((s, i) => { const t = s.p ? s.p.title : 'تحليل سوات للمدرسة'; parts.push({ sec: t }, banner(i + 1, t, s.p ? PLAN[s.p.type] : 'نقاط القوة والضعف، والفرص والتحديات'));
    if (s.p) parts.push(...planSpec(s.p).parts.slice(0, -1)); else parts.push(...swotParts()); });
  const T = title || (S.length === 1 ? (S[0].p ? S[0].p.title : 'تحليل سوات للمدرسة') : 'الخطة المدرسية');
  await exportBook({ title: T, sub: sch().name || '', name: T, portrait, parts, book: { front: [cover(T, names), basmala(), intro()], toc: true, back: [closing(), cover(T, names, true)], quotes: QUOTES.slice(1) } });
}
export const acts = {
  bookOpen: () => { const S = sources(); if (!S.length) return toast('لا توجد خطط أو تحليل سوات للتصدير بعد');
    formBox('تصدير الخطة', [...S.map((s, i) => ({ k: 'k' + i, label: s.label, type: 'checkbox', value: 1 })),
      { k: 'or', label: 'اتجاه الصفحة', type: 'select', options: [['l', 'A4 عرضي (أنسب للجداول)'], ['p', 'A4 طولي']], value: 'l' }, { k: 'title', label: 'عنوان الملف', value: S.length === 1 ? '' : 'الخطة المدرسية', ph: 'يظهر على الغلاف', full: 1 }],
    async (v, say) => { const pick = S.filter((s, i) => v['k' + i]).map(s => s.id); say('جارٍ إعداد الملف…'); await book(pick, v.or === 'p', v.title); toast('جهز الملف'); },
    { ok: 'تصدير PDF', intro: 'اختاري الأقسام، ويطلع ملف واحد بغلاف وبسملة ومقدمة وفهرس وختام، وعبارة تحفيزية أسفل كل صفحة.' }); },
};
export const bookBtn = () => can('supervisor', 'principal') ? h`<button class="btn gold" data-act="bookOpen">${ic('docs')}تصدير الخطة</button>` : '';
