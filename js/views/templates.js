// القوالب: مكان واحد تنزّل منه المدرسة قوالب سَنَد وتعبّئها ثم ترفعها، فتقرأها المنصة لأنها على ترتيب القالب نفسه.
// كل زر هنا يستخدم أداة التحميل والقراءة نفسها الموجودة في صفحتها.
import { h, raw, ic, head, toast, cnt } from '../ui.js';
import { can } from '../store.js';
import { PLAN } from '../data.js';
import { template } from '../tpl.js';
import { TYPES } from './meetings.js';
import { roster, rosterTemplate, rosterUp, rosterEdit } from './roster.js';
import { refresh } from './home.js';

const tile = ({ t, sub, icon, color, dl, up, note }) => h`<article class="tpc" style="--tc:${color || '#0d7a60'}"><header><span class="tpi">${ic(icon)}</span><div><b>${t}</b>${sub ? h`<small>${sub}</small>` : ''}</div></header>
  <div class="tpa">${dl ? h`<button class="btn mini" ${dl}>${ic('down')}تحميل القالب</button>` : ''}${up ? h`<button class="btn ghost mini" ${up}>${ic('up')}رفع المعبّأ</button>` : ''}</div>${note ? h`<p class="mut sm">${note}</p>` : ''}</article>`;
const a = (act, v = '') => raw(`data-act="${act}" data-v="${v}" data-id=""`);
const row = (n, title, sub, tiles) => h`<section class="card tpr"><header><span class="tpn">${n}</span><div><h2>${title}</h2><p class="mut">${sub}</p></div></header><div class="tpg">${tiles}</div></section>`;
const MT = ['meeting', 'workshop', 'discuss', 'training', 'reading', 'plc', 'meet'];
function page() {
  if (!can('supervisor')) return h`${head('القوالب', 'قوالب سَنَد للتعبئة والرفع.')}<p class="mut">هذه الصفحة لمشرفة الدعم المدرسي.</p>`;
  return h`${head('القوالب', 'نزّلي القالب، وعبّئيه في Word دون تغيير عناوينه وجداوله، ثم ارفعيه هنا، فتقرأه المنصة وتعرضه عليك للمراجعة قبل الحفظ.')}
  ${row(1, 'الاجتماعات واللقاءات', 'محضر كل نوع بأهدافه ومحاوره وموجهاته وتوصياته، ويُرفع فيُنشأ الاجتماع تلقائيًا.', MT.filter(k => TYPES[k]).map(k => tile({ t: TYPES[k][0], sub: TYPES[k][1], icon: TYPES[k][2], color: TYPES[k][5], dl: a('tplMt', k), up: a('mtUp') })))}
  ${row(2, 'الخطط', 'إجراءات الخطة بمجالها ومؤشرها ومسؤوليتها وفترتها ومستهدفها، وتُرفع فتُنشأ الخطة لتراجعيها.', [['improve', 'trend', '#0d7a60'], ['support', 'support', '#1f6fa8'], ['operational', 'cal', '#b9861f']].map(([k, icon, color]) => tile({ t: `إعداد ${PLAN[k]}`, sub: 'قالب Word', icon, color, dl: a('planTpl', k), up: a('planSheet', k) })))}
  ${row(3, 'تحليل سوات للمدرسة', 'نقاط القوة والضعف والفرص والتحديات، كل عبارة في صف تحت قسمها.', [tile({ t: 'نقاط تحليل سوات', sub: 'قالب Word بأربعة أقسام', icon: 'grid', color: '#127f88', dl: a('swotTpl'), up: a('swotUp') })])}
  ${row(4, 'قوالب أخرى', 'لما لا يصل في تقرير PDF جاهز.', [tile({ t: 'مؤشرات تقرير التقويم', sub: 'إدخال المؤشرات ودرجاتها يدويًا', icon: 'chart', color: '#6b5da8', dl: a('repTpl'), up: a('repUp') }), tile({ t: 'أهداف ميثاق الأداء', sub: 'الأهداف وأوزانها ومقاييسها', icon: 'target', color: '#a7566f', dl: a('goalSheet'), up: a('goalUp') })])}
  ${row(5, 'كشف أسماء المعلمات', 'أسماء المعلمات وتخصصاتهن وصفاتهن، لتظهر في «قائمة المدعوات» وبيان الحضور حتى من لم تسجّل في سَنَد.', [tile({ t: 'الكشف بصيغة Word', sub: 'جدول الاسم والتخصص والصفة', icon: 'docs', color: '#2a659f', dl: a('rosTpl', 'w'), up: a('rosUp') }), tile({ t: 'الكشف بصيغة Excel', sub: 'يصلح أي جدول فيه عمود «الاسم»', icon: 'grid', color: '#0d7a60', dl: a('rosTpl', 'x'), up: a('rosUp') }), h`<article class="tpc" style="--tc:#b9861f"><header><span class="tpi">${ic('users')}</span><div><b>الكشف الحالي</b><small>${roster().length ? `في الكشف ${cnt(roster().length, 'اسم واحد', 'اسمان', 'أسماء', 'اسمًا')}` : 'لا أسماء بعد'}</small></div></header><div class="tpa"><button class="btn mini" data-act="rosEdit" data-id="">${ic('edit')}عرض وتعديل</button></div><p class="mut sm">${ic('lock')} الاسم والتخصص والصفة فقط، دون جوالات أو هويات.</p></article>`])}
  <section class="card tpr tpinfo"><header><span class="tpn">${ic('award')}</span><div><h2>تقارير جاهزة من المنصات الرسمية</h2><p class="mut">التقويم الخارجي والتقويم الذاتي وبطاقة نافس لا تحتاج قالبًا: ارفعي ملف PDF كما نزل من منصته، فتقرأ سَنَد المؤشرات والدرجات والمجالات منه مباشرة.</p></div></header><div class="tpa"><button class="btn gold" data-act="reportUpload" data-id="" data-v="">${ic('up')}رفع تقرير PDF</button><a class="btn ghost" href="#reports">${ic('chart')}تقارير التقويم</a></div></section>`;
}
export const views = { templates: { html: page } };
export const acts = {
  rosTpl: async e => { toast('جارٍ تجهيز القالب…'); await rosterTemplate(e.dataset.v); toast('جهز القالب'); },
  rosUp: () => rosterUp(refresh),
  rosEdit: () => rosterEdit(refresh),
  tplMt: async e => { toast('جارٍ تجهيز القالب…'); await template(e.dataset.v, TYPES); toast('جهز القالب'); },
};
