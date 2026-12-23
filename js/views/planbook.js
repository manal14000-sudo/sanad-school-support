// تصدير الخطة: صفحة تحت التنظيم تختار منها المشرفة الأقسام (التقويمات ونافس والترتيب وسوات والأولويات والخطط)، فيطلع ملف PDF واحد بتصميم موحد،
// بغلاف أمامي وخلفي، وصفحة البسملة، ومقدمة، وفهرس، وختام، وعبارة تحفيزية أسفل كل صفحة.
import { h, raw, ic, toast, LOGO, fmt, head, btn, cnt, hparts, put, modal, empty } from '../ui.js';
import { all, can, school, get, api } from '../store.js';
import { PLAN, QUADS, AREAS, areaName, areaColor, levelOf, gradeName } from '../data.js';
import { exportBook, SIGN, logoOn } from '../pdf.js';
import { planSpec } from './plans.js';
import { pairs, avg, refresh, latest } from './home.js';
import { bookSlides, bookPrios, bookHas } from './screen.js';
import { bookPages, picked } from './swotig.js';
import { KINDS as TK, spec as toolSpec } from './tools.js';
import { PDFJS } from './ftools.js';
import { docBlocks, docParts, isDocx } from './plandoc.js';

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
// نصوص الملف المقترحة: مقدمة ورؤية ورسالة وختام لمدرسة متميزة في فئة «التقدم»، وتعدّلها كل مدرسة من صفحة التصدير
export const TXT = {
  intro: 'الحمد لله الذي جعل العلم نورًا، والصلاة والسلام على معلم البشرية. تأتي هذه الخطة امتدادًا لمسيرة مدرستنا في فئة التقدم، وثمرةً لقراءة واعية لنتائج التقويم الذاتي والخارجي ونافس. ننطلق فيها من قناعة بأن الوصول إلى التميز إنجاز، والمحافظة عليه مسؤولية أكبر، فبنيناها على تحليل دقيق لواقعنا، واستثمار نقاط قوتنا، ومعالجة فجواتنا بأمانة، سعيًا لتعلم أعمق لطالباتنا، وإسهامًا في تحقيق رؤية المملكة 2030.',
  vision: 'تعلّم متميز مستدام، لطالبات واثقات مبدعات.',
  mission: 'نقدم تعليمًا نوعيًا في بيئة محفزة وآمنة، بكوادر مهنية تستثمر التقنية والاستراتيجيات الحديثة، وشراكة فاعلة مع الأسرة والمجتمع، لنعزز القيم ونبني مهارات المستقبل.',
  close: 'نضع هذه الخطة بين أيدي منسوبات المدرسة عهدًا مشتركًا، فنجاحها مرهون بتكاتفنا والتزامنا بمتابعة مؤشراتها وتقييمها باستمرار. نسأل الله أن تكون خطوة نحو تعلم أعمق وأثر أبقى في طالباتنا، وأن يبارك في الجهود ويكتب لها التوفيق.',
};
const TXF = [['intro', 'المقدمة', 6], ['vision', 'رؤية المدرسة', 2], ['mission', 'رسالة المدرسة', 3], ['close', 'الخاتمة', 4]];
// نص المدرسة المحفوظ، وإلا النص المقترح
export const txt = () => { const v = get('settings', 'book') || {}; return Object.fromEntries(Object.keys(TXT).map(k => [k, (v[k] || '').trim() || TXT[k]])); };
const paras = t => t.split(/\n\s*\n|\n/).map(x => x.trim()).filter(Boolean);
const sch = () => school() || {};
const sup = () => sch().supervisor || 'أ. منال محمود النمري';
// ───── الغلافان: الأمامي والخلفي لوحة واحدة ممتدة، إذا فُتح الكتاب التقت خطوطهما الذهبية عند الكعب ─────
const STAR = 'M24 24H56V56H24ZM40 17.4L62.6 40L40 62.6L17.4 40Z';
// رسم اللوحة الممتدة بعرض صفحتين: الخلفي يأخذ نصفها الأيسر، والأمامي نصفها الأيمن
function spread(W, H, k, pat = 1) {
  const S = 2 * W, L = [];
  for (let i = 0; i < 7; i++) { const o = .7 - i * .045; L.push(`<path d="M0 ${H * (.88 - i * .035)} C${S * .28} ${H * (1.02 - i * .05)} ${S * .36} ${H * (.18 + i * .03)} ${W} ${H * (.5 + (i - 3) * .028)} S${S * .78} ${H * (.02 + i * .04)} ${S} ${H * (.1 + i * .035)}" fill="none" stroke="url(#gl${k})" stroke-width="${i === 3 ? 2.6 : 1.1}" opacity="${o.toFixed(2)}"/>`); }
  const R = [.36, .44, .52, .6].map((r, i) => `<circle cx="${W}" cy="${H / 2}" r="${H * r}" fill="none" stroke="#e2bd6a" stroke-width="${i === 1 ? 1.6 : .8}" opacity="${[.35, .5, .22, .14][i]}" ${i === 2 ? 'stroke-dasharray="2 10"' : ''}/>`);
  return `<defs><linearGradient id="gl${k}" x1="0" x2="1"><stop offset="0" stop-color="#b8892e" stop-opacity=".2"/><stop offset=".5" stop-color="#f3d68c"/><stop offset="1" stop-color="#b8892e" stop-opacity=".25"/></linearGradient>
    <radialGradient id="gw${k}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#1c9c7b" stop-opacity=".55"/><stop offset="1" stop-color="#1c9c7b" stop-opacity="0"/></radialGradient>
    <pattern id="st${k}" width="80" height="80" patternUnits="userSpaceOnUse"><path d="${STAR}" fill="none" stroke="#e2bd6a" stroke-width=".9"/><circle cx="40" cy="40" r="3" fill="#e2bd6a"/><path d="M0 40H17M63 40H80M40 0V17M40 63V80" stroke="#e2bd6a" stroke-width=".6"/></pattern></defs>
    ${pat ? `<rect width="${S}" height="${H}" fill="url(#st${k})" opacity=".07"/>` : ''}<circle cx="${W}" cy="${H / 2}" r="${H * .7}" fill="url(#gw${k})"/>${R.join('')}${L.join('')}`;
}
const corner = (c = '#c9a24a') => `<svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke="${c}"><path d="M6 6H96M6 6V96" stroke-width="2.2"/><path d="M14 14H70M14 14V70" stroke-width="1"/><path d="M6 40Q40 40 40 6" stroke-width="1.2"/><path d="M6 62Q62 62 62 6" stroke-width=".7" opacity=".7"/><path d="M96 6q8 0 12 -0M6 96q0 8 0 12" stroke-width="2.2"/></g><path d="M24 24l7 -7 7 7 -7 7z" fill="${c}"/><circle cx="96" cy="6" r="3" fill="${c}"/><circle cx="6" cy="96" r="3" fill="${c}"/></svg>`;
const corners = c => raw(`<div class="bkcn">${[0, 1, 2, 3].map(() => `<i>${corner(c)}</i>`).join('')}</div>`);
const years = () => { const d = new Date(); return [`${hparts(d).y} هـ`, `${d.getFullYear()} م`]; };
const dims = port => port ? [794, 1123] : [1123, 794];
// الغلاف الأمامي: تصميم تحريري عصري، المحتوى في جهة البداية، والدوائر والخطوط الذهبية تمتد من الخلفي عند الكعب، ولمسة رؤية 2030
const classicFront = (title, port) => { const [W, H] = dims(port), [hy, gy] = years(), s = sch();
  return h`<div class="bkcov cvf${port ? ' port' : ''}">${raw(`<svg class="bkart" viewBox="${W} 0 ${W} ${H}" preserveAspectRatio="none">${spread(W, H, 'f', 0)}</svg>`)}
    <div class="cv30" aria-hidden="true"><b>2030</b></div>
    <div class="cvx">${logoOn() ? h`<div class="cvlg">${LOGO}<span><b>سَنَد</b><small>للدعم المدرسي</small></span></div>` : ''}
      ${s.name ? h`<p class="cvsch">${s.name}</p>` : ''}<h1>${title}</h1><i class="cvbar"></i>
      <div class="cvyr"><span>${hy}</span><b></b><span>${gy}</span></div>
      <div class="cvby"><div><small>إعداد مشرفة الدعم المدرسي</small><b>${sup()}</b></div>${s.principal ? h`<div><small>مديرة المدرسة</small><b>${s.principal}</b></div>` : ''}</div>
      <div class="cvv"><span>رؤية</span><b>2030</b><small>نحو مستهدفات رؤية المملكة</small></div></div></div>`; };
// الغلافان بالصور (تصميم المشرفة بألوان سَنَد) للصفحة العرضية، والنصوص تُكتب فوقهما من بيانات المدرسة
const frontCover = (title, port, style) => { if (port || style === 'classic') return classicFront(title, port); const [hy, gy] = years(), s = sch();
  return h`<div class="bkcov cvph"><img class="cvbg" src="icons/cover-front.jpg" alt="">
    <div class="cvp"><p class="cvp-sch">${s.name || ''}</p><div class="cvp-orn"><i></i><b></b><i></i></div><h1 class="cvp-t" style="${title.length > 15 ? `font-size:${Math.max(40, Math.round(80 * 15 / title.length))}px` : ''}">${title}</h1>
      <i class="cvp-r1"></i><div class="cvp-yr"><span>${hy}</span><b>|</b><span>${gy}</span></div><i class="cvp-r2"></i>
      <div class="cvp-by"><div><small>إعداد مشرفة الدعم المدرسي</small><b>${sup()}</b></div><i></i><div><small>مديرة المدرسة</small><b>${s.principal || ''}</b></div></div></div></div>`; };
const backCover = (port, style) => port || style === 'classic' ? darkBack(port) : h`<div class="bkcov cvph cvbk"><img class="cvbg" src="icons/cover-back.jpg" alt="رؤية المملكة 2030"></div>`;
const darkBack = port => { const [W, H] = dims(port), s = sch();
  return h`<div class="bkcov cvb${port ? ' port' : ''}">${raw(`<svg class="bkart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${spread(W, H, 'b')}</svg>`)}${corners('#e2bd6a')}
    <div class="bkc"><div class="bkmed">${raw(`<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="none" stroke="#e2bd6a" stroke-width="2"/><circle cx="100" cy="100" r="86" fill="rgba(4,32,38,.45)" stroke="#e2bd6a" stroke-width=".8" stroke-dasharray="2 6"/><path transform="translate(60 60)" d="${STAR}" fill="none" stroke="#e2bd6a" stroke-width="1.2" opacity=".55"/></svg>`)}${logoOn() ? LOGO : ''}</div>
      <p class="bkline">${QUOTES[0]}</p><div class="bkrule"><i></i><b></b><i></i></div>${s.name ? h`<p class="bksch">${s.name}</p>` : ''}<img class="cvv30t" src="icons/vision2030-t.png" alt="رؤية المملكة 2030"><p class="bksm">أُعد عبر منصة سَنَد للدعم المدرسي</p></div></div>`; };
// زخرفة الصفحات الداخلية: زوايا ذهبية وشعار شفاف أسفل الصفحة
export const pageDeco = () => raw(`<div class="bkpd">${[0, 1, 2, 3].map(() => `<i>${corner()}</i>`).join('')}<span class="bkwm">${LOGO}</span></div>`);
const basmala = () => h`<div class="bkbas"><div class="bkorn"></div><p>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p><div class="bkorn"></div></div>`;
const intro = () => h`<div class="bktxt"><h2>المقدمة</h2>${paras(txt().intro).map(p => h`<p>${p}</p>`)}</div>`;
// صفحة رؤية المدرسة ورسالتها
const schoolVM = () => { const t = txt(); return h`<div class="bkvm"><h2>الرؤية والرسالة</h2><div class="bkvmg">${[['eye', 'رؤيتنا', t.vision], ['compass', 'رسالتنا', t.mission]].map(([i, k, v]) => h`<section><span class="bkvi">${ic(i)}</span><h3>${k}</h3><div class="bkrule"><i></i><b></b><i></i></div><p>${v}</p></section>`)}</div></div>`; };
const closing = () => h`<div class="bktxt bkend"><h2>الخاتمة</h2>${paras(txt().close).map(p => h`<p>${p}</p>`)}<div class="bksig">${SIGN()}</div></div>`;
const banner = (n, t, sub) => h`<div class="bksec"><span>${String(n).padStart(2, '0')}</span><div><h2>${t}</h2>${sub ? h`<p>${sub}</p>` : ''}</div></div>`;

// أقسام سوات جدولًا: جدول لكل ربع، مرتبة حسب المجال، بالعبارات المختارة إن وُجدت
const swotParts = () => { const X = picked(); return Object.entries(QUADS).flatMap(([q, [t]]) => { const Q = X.filter(x => x.quad === q);
  return Q.length ? [h`<h3>${t}</h3>`, { head: ['م', 'المجال', 'العبارة'], w: [5, 17, 78], rows: Q.map((x, i) => [i + 1, areaName(x.area), x.text]) }] : []; }); };
// شريحة من شاشة العرض داخل صفحة الكتاب
const slide = s => ({ fig: h`<div class="scr in-page lt"><header>${LOGO}<div><h1>${s.ic ? ic(s.ic) : ''}${s.sec}${s.sub ? h`<small>${s.sub}</small>` : ''}</h1></div><h2>${s.t}</h2></header><main>${s.b}</main></div>` });

// ───── ثقافة تحليل سوات: صفحتان تسبقان التحليل في الكتاب ─────
const GQ = [
  ['s', 'نقاط القوة', 'award', '#12875a', 'داخلية، وفي يد المدرسة', 'ما نملكه ونتميز به اليوم من كوادر وموارد وممارسات.', 'معلمة حاصلة على رخصة خبير، مركز مصادر تعلم مجهز، نتائج متقدمة في القراءة.'],
  ['w', 'نقاط الضعف', 'alert', '#c4660c', 'داخلية، وفي يد المدرسة', 'ما ينقصنا أو نؤديه دون المأمول، ونقدر نعالجه بقرارنا.', 'تدني نتائج الرياضيات، قلة توظيف التقنية في الحصص، ضعف متابعة الواجبات.'],
  ['o', 'الفرص', 'rocket', '#2f6fb0', 'خارجية، في البيئة حولنا', 'ظرف أو جهة خارج المدرسة يمكن أن نستثمرها لصالحنا.', 'جامعة قريبة تقدم برامج تدريب، منصة وطنية مجانية، أسر لديها خبرات تطوعية.'],
  ['t', 'التحديات', 'shield', '#c8342f', 'خارجية، في البيئة حولنا', 'ظرف خارج المدرسة قد يعيق عملنا، فنتحوط منه ولا نملكه.', 'كثافة الحي وازدحام الطرق صباحًا، تغير المناهج، انتقال طالبات من مدارس أخرى بمستويات متفاوتة.'],
];
const swotGuide = () => [
  h`<div class="bkg"><h3>${ic('bulb')}قبل أن نقرأ التحليل: ما تحليل سوات؟</h3><p>تحليل سوات أداة نقرأ بها واقع المدرسة من أربع زوايا: ما نملكه من قوة، وما ينقصنا، وما يحيط بنا من فرص، وما قد يعيقنا من تحديات. وقيمته ليست في كتابة القوائم، بل في القرارات التي نبنيها عليها: كل قوة نستثمرها، وكل ضعف نعالجه، وكل فرصة نقتنصها، وكل تحدٍ نتحوط منه.</p></div>`,
  h`<div class="bkgq">${GQ.map(([k, t, i, c, w, d, e]) => h`<div style="--qc:${c}"><header><span>${ic(i)}</span><div><b>${t}</b><small>${w}</small></div></header><p>${d}</p><p class="ex"><b>أمثلة:</b> ${e}</p></div>`)}</div>`,
  h`<div class="bkg"><h3>${ic('search')}كيف نفرّق بينها؟</h3><p class="rule">السؤال الفاصل: <b>هل الأمر داخل المدرسة وتحت تصرفها؟</b> إذن هو قوة أو ضعف. <b>هل هو في البيئة المحيطة ولا تملكه المدرسة؟</b> إذن هو فرصة أو تحدٍ.</p></div>`,
  { head: ['', 'القوة أم الفرصة؟', 'الضعف أم التحدي؟'], w: [16, 42, 42], rows: [
    ['أين يقع؟', 'القوة داخل المدرسة، والفرصة خارجها', 'الضعف داخل المدرسة، والتحدي خارجها'],
    ['من يملكه؟', 'القوة نملكها الآن، والفرصة متاحة لنا ولا نملكها', 'الضعف نقدر نغيّره بقرارنا، والتحدي لا نملك تغييره'],
    ['ماذا نفعل؟', 'نبني على القوة، ونقتنص الفرصة قبل أن تفوت', 'نعالج الضعف بإجراء، ونتحوط من التحدي بإجراء وقائي'],
    ['مثال', 'معلمة خبيرة في المدرسة قوة، وبرنامج تدريب في جامعة قريبة فرصة', 'ضعف توظيف التقنية في الحصص ضعف، وانقطاع الإنترنت في الحي تحدٍ'],
  ] },
  h`<div class="bkg warn"><h3>${ic('alert')}نقطة القوة التي لا نستثمرها تتحول إلى نقطة ضعف</h3><p>وجود القوة وحده لا يكفي. حين نذكرها في التحليل ثم لا نوظفها في خطتنا، تصبح فرصة ضائعة داخل المدرسة، أي نقطة ضعف في الاستثمار. وكذلك الفرصة التي نكتبها ولا نتحرك نحوها تفوتنا ويستفيد منها غيرنا.</p></div>`,
  h`<div class="bkgx">${[
    ['award', 'معلمة حاصلة على شهادة خبير', 'ولم تقد مجتمع تعلم، ولم تنقل خبرتها لزميلاتها', 'تكلّف بقيادة مجتمع تعلم مهني وزيارات تبادلية'],
    ['users', 'معلمات بمؤهلات عليا', 'ولم نستفد منهن في البحث الإجرائي وتحليل النتائج', 'فريق بحث إجرائي يدرس أكبر فجوة في النتائج'],
    ['tv', 'غرفة تقنية ومركز مصادر تعلم', 'والحصص فيهما قليلة، والأجهزة لا تُستخدم', 'جدول أسبوعي للحصص فيهما ومتابعة أثرها'],
    ['rocket', 'جامعة قريبة تقدم برامج مجانية', 'ولم نتواصل معها، فبقيت فرصة على الورق', 'شراكة رسمية وخطة تدريب للمعلمات'],
  ].map(([i, a, b, c]) => h`<div><span class="i">${ic(i)}</span><b>${a}</b><p class="no">${b}</p><p class="yes">${ic('go')} الاستثمار: ${c}</p></div>`)}</div>`,
  h`<div class="bkg"><h3>${ic('target')}كيف نحوّل التحليل إلى خطة؟</h3><div class="bkgm">${[
    ['#12875a', 'قوة + فرصة', 'نمو', 'نوظف قوتنا لاقتناص الفرصة، مثل معلمة خبيرة تقود برنامج الجامعة داخل المدرسة.'],
    ['#2f6fb0', 'ضعف + فرصة', 'علاج', 'نستثمر الفرصة لمعالجة الضعف، مثل منصة مجانية لرفع نتائج الرياضيات.'],
    ['#c4660c', 'قوة + تحدٍ', 'مواجهة', 'نستخدم قوتنا لتخفيف التحدي، مثل فريق التقنية يجهز دروسًا تعمل دون إنترنت.'],
    ['#c8342f', 'ضعف + تحدٍ', 'حماية', 'نعالج الضعف أولًا حتى لا يضاعفه التحدي، ونضع إجراءً وقائيًا ومسؤولًا وموعدًا.'],
  ].map(([c, a, b, d]) => h`<div style="--qc:${c}"><small>${a}</small><b>${b}</b><p>${d}</p></div>`)}</div><p class="mut2">والقاعدة في الخطة: لكل نقطة ضعف إجراء علاجي، ولكل قوة دور واضح، ولكل فرصة خطوة محددة، ولكل تحدٍ إجراء وقائي.</p></div>`,
];

// ───── رؤية المشرفة: التحسين والاستدامة، ومناقشة الفجوات ─────
const card3 = L => h`<div class="bkgx c3">${L.map(([i, a, b]) => h`<div><span class="i">${ic(i)}</span><b>${a}</b><p>${b}</p></div>`)}</div>`;
function visionParts() {
  const P = pairs().filter(p => p.main != null), top = P.filter(p => p.main >= 90).sort((a, b) => b.main - a.main), full = top.filter(p => p.main >= 100).length;
  return [
    h`<div class="bkg"><h3>${ic('rocket')}لماذا نحسّن؟</h3><p>التحسين المستمر ليس مهمة تُنجز مرة واحدة، بل طريقة عمل تراجع بها المدرسة واقعها كل فصل، وتقيس أثر ما تفعله في تعلم طالباتها، ثم تقرر خطوتها التالية بناءً على البيانات والشواهد.</p></div>`,
    card3([
      ['users', 'عائده على الطالبات', 'تعلم أعمق، ومهارات قراءة وتفكير وحل مشكلات تبقى معهن، وثقة بأنفسهن تفتح لهن أبواب المستقبل.'],
      ['school', 'عائده على المدرسة والمعلمات', 'فريق يعرف أين يقف وإلى أين يتجه، وممارسات مهنية تتطور بالتأمل والتعاون، وسمعة تبنيها النتائج.'],
      ['shield', 'عائده على الوطن', 'رؤية المملكة 2030 جعلت بناء الإنسان في قلبها، ومن برامجها تنمية القدرات البشرية. وكل طالبة نرفع مستواها لبنة في هذا البناء.'],
    ]),
    h`<div class="bkg"><h3>${ic('tv')}التقنية في التعليم: الأثر قبل الأداة</h3><p>التقنية وسيلة لتعلم أفضل، لا غاية في ذاتها. نقيس نجاحها بما تحققه الطالبة: هل فهمت أعمق؟ هل تفاعلت أكثر؟ هل تحسنت نتيجتها؟ فالدرس الذي يستخدم أداة بسيطة بهدف واضح أنفع من عرض مزدحم بلا أثر.</p></div>`,
    h`<div class="bkg warn"><h3>${ic('award')}الوصول إلى القمة قد يكون سهلًا، والمحافظة عليها هي التحدي</h3><p>المؤشرات التي بلغت التميز (90 فأكثر) أو اكتملت 100% ليست نهاية العمل، بل أمانة نحافظ عليها. فالتميز يتراجع بهدوء حين نطمئن إليه ونترك متابعته.</p>${top.length ? h`<p><b>في مدرستنا ${cnt(top.length, 'مؤشر واحد', 'مؤشران', 'مؤشرات', 'مؤشرًا')} في مستوى التميز${full ? `، منها ${full} بلغت 100%` : ''}.</b></p><div class="bkchips">${top.slice(0, 10).map(p => h`<span style="--dc:${areaColor(p.area)}">${p.text}<b class="ltr">${p.main}%</b></span>`)}</div>` : ''}</div>`,
    h`<div class="bkg"><h3>${ic('refresh')}كيف نحافظ على التميز؟</h3><div class="bkgm">${[
      ['#12875a', '1', 'نوثق الممارسة', 'نكتب ما فعلناه حتى وصلنا، فلا يرتبط النجاح بشخص واحد.'],
      ['#2f6fb0', '2', 'ننقلها ونعممها', 'نشاركها في مجتمعات التعلم، ونُشرك فيها معلمات جددًا.'],
      ['#c4660c', '3', 'نتابعها دوريًا', 'نراجع المؤشر كل فصل، ونلتقط أي تراجع مبكرًا.'],
      ['#6d4bb3', '4', 'نجددها', 'نطور الممارسة باستمرار، فالتميز اليوم هو المتوقع غدًا.'],
    ].map(([c, n, a, d]) => h`<div style="--qc:${c}"><small>الخطوة ${n}</small><b>${a}</b><p>${d}</p></div>`)}</div><p class="sig">رؤية مشرفة الدعم المدرسي، ${sup()}</p></div>`,
  ];
}
const nafsLow = () => { const r = latest('nafs'); if (!r) return []; return r.rows.map(x => ({ ...x, king: x.king ?? (+/المملكة ([\d.]+)%/.exec(x.note || '')?.[1] || null) })).filter(x => x.king != null && x.score != null && x.score < x.king).sort((a, b) => (a.score - a.king) - (b.score - b.king)); };
function gapParts() {
  const P = pairs(), G = P.filter(p => p.ext != null && p.self != null && p.self - p.ext >= 10).sort((a, b) => (b.self - b.ext) - (a.self - a.ext)), A = (k, a) => { const L = P.filter(p => p.area === a && p[k] != null); return L.length ? r2(avg(L.map(p => p[k]))) : null; };
  const tS = A('self', 'tea'), oE = A('ext', 'out'), oS = A('self', 'out'), N = nafsLow(), clash = tS != null && tS >= 85 && ((oE != null && oE < 75) || N.length);
  const out = [
    h`<div class="bkg"><h3>${ic('search')}مناقشة الفجوات أمانة</h3><p>حين نقيّم أنفسنا، فنحن نكتب صورة مدرستنا كما نراها. وقيمة هذه الصورة في صدقها. فإذا قدّرنا طرق التدريس واستخدام التقنية والوسائل والاستراتيجيات الحديثة والتقويم بأنواعه، التشخيصي والتكويني والختامي، كلها 100%، ثم جاءت نتائج الطالبات ضعيفة، فهنا فجوة تستحق أن نقف عندها بأمانة.</p><p>لا يمكن أن تكون الممارسة مكتملة والأثر غائبًا. فإما أن الاستخدام غير سليم أو لا يصل إلى هدفه، وإما أنه موجود في التقارير والشواهد أكثر مما هو موجود في الصف.</p></div>`,
    clash ? h`<div class="bkg warn"><h3>${ic('alert')}فجوة تظهر في بيانات مدرستنا</h3><div class="bkkp">${[[tS + '%', 'التدريس في التقويم الذاتي'], ...(oE != null ? [[oE + '%', 'نواتج التعلم في التقويم الخارجي']] : []), ...(oS != null ? [[oS + '%', 'نواتج التعلم في التقويم الذاتي']] : []), ...(N.length ? [[N.length, 'نتيجة في نافس دون متوسط المملكة']] : [])].map(([v, t]) => h`<div><b class="ltr">${v}</b><span>${t}</span></div>`)}</div><p>تقديرنا لممارسات التدريس مرتفع، ونواتج تعلم الطالبات لا تعكس هذا المستوى بعد. هذه الفجوة أولى ما نناقشه معًا.</p></div>` : '',
  ];
  if (G.length) out.push(h`<h3 class="bkh3">${ic('chart')}مؤشرات قدّرناها في التقويم الذاتي أعلى من التقويم الخارجي بعشر نقاط أو أكثر</h3>`, { head: ['م', 'المؤشر', 'المجال', 'الذاتي', 'الخارجي', 'الفجوة'], w: [5, 47, 14, 11, 11, 12], rows: G.map((p, i) => [i + 1, p.text, areaName(p.area), h`<b class="ltr">${p.self}%</b>`, h`<b class="ltr">${p.ext}%</b>`, h`<b class="ltr" style="color:#c8342f">${r2(p.self - p.ext)}</b>`]) });
  if (N.length) out.push(h`<h3 class="bkh3">${ic('award')}نتائج نافس دون متوسط المملكة</h3>`, { head: ['م', 'الصف', 'المادة', 'المهارة', 'نتيجتنا', 'المملكة'], w: [5, 16, 15, 40, 12, 12], rows: N.slice(0, 12).map((x, i) => [i + 1, gradeName(x.grade) || '', x.subject || '', x.skill || '', h`<b class="ltr">${x.score}%</b>`, h`<b class="ltr">${x.king}%</b>`]) });
  out.push(h`<div class="bkg"><h3>${ic('target')}كيف نعالج الفجوة؟</h3><div class="bkgm g3">${[
    ['#2f6fb0', 'نقارن الشواهد بالأثر', 'نضع درجة كل مؤشر بجانب نتائج الطالبات المرتبطة به، ونسأل: أين يظهر أثره؟'],
    ['#12875a', 'زيارات تركز على التعلم', 'نلاحظ في الصف ما تفعله الطالبة، لا ما يُعرض فقط: هل الاستراتيجية تحقق هدف الدرس؟'],
    ['#c4660c', 'نحلل نتائج الطالبات', 'نربط نتائج نافس والاختبارات بالمهارات والدروس، ونحدد الممارسة التي تحتاج تعديلًا.'],
    ['#6d4bb3', 'تقويم ذاتي صادق', 'نقدّر الممارسة بأثرها في الطالبات، لا بوجودها في الملف، ونقبل الدرجة الواقعية بثقة.'],
    ['#0d7a60', 'مجتمعات تعلم للمعالجة', 'نعالج الفجوة معًا: درس تطبيقي، وتغذية راجعة، وتجربة جديدة، ثم قياس.'],
    ['#c8342f', 'متابعة دورية', 'نعيد القياس بعد كل مرحلة، ونحتفي بكل فجوة تضيق.'],
  ].map(([c, a, d], i) => h`<div style="--qc:${c}"><small>${i + 1}</small><b>${a}</b><p>${d}</p></div>`)}</div></div>`);
  return out.filter(Boolean);
}

// ───── الرؤية والرسالة: الفرق بينهما وكيف تُصاغان ─────
const ex = (ok, t, why) => h`<div class="bkex ${ok ? 'ok' : 'no'}"><span>${ic(ok ? 'check' : 'x')}</span><div><p>«${t}»</p><small>${why}</small></div></div>`;
const vmParts = () => [
  h`<div class="bkg"><h3>${ic('compass')}لكل مدرسة ولكل معلمة رؤية ورسالة</h3><p>الرؤية والرسالة بوصلة العمل: الرؤية تحدد إلى أين نتجه، والرسالة تصف كيف نسير كل يوم. ومن دونهما تتحول الخطط إلى أعمال متفرقة لا يجمعها هدف. وكما تكتب المدرسة رؤيتها ورسالتها، تحتاج كل معلمة رؤية ورسالة لصفها تقيس بهما عملها.</p></div>`,
  { head: ['', 'الرؤية', 'الرسالة'], w: [16, 42, 42], rows: [
    ['تجيب عن', 'إلى أين نريد أن نصل؟', 'ماذا نفعل كل يوم لنصل؟ ولمن؟ وكيف؟'],
    ['الزمن', 'المستقبل البعيد، الصورة التي نحلم بها', 'الحاضر المستمر، العمل اليومي'],
    ['الطول', 'عبارة قصيرة ملهمة، سطر واحد يسهل حفظه', 'فقرة قصيرة من سطرين إلى ثلاثة'],
    ['المحتوى', 'الطموح والأثر النهائي', 'من نخدم، وماذا نقدم، وبأي طريقة، وبأي قيم'],
    ['الصياغة', 'عبارة اسمية غالبًا: «متعلمات واثقات…»', 'فعل مضارع غالبًا: «نقدّم… نعمل… نبني…»'],
  ] },
  h`<div class="bkgm">${[
    ['#c9a24a', 'الرؤية', 'قصيرة وسهلة الحفظ', 'إذا لم تحفظها المعلمات والطالبات فهي طويلة.'],
    ['#c9a24a', 'الرؤية', 'طموحة وممكنة', 'تلهم وتتحدى، لكنها لا تعد بالمستحيل.'],
    ['#0d7a60', 'الرسالة', 'تذكر من نخدم وكيف', 'الطالبات والأسر، والتعلم والبيئة والشراكة.'],
    ['#0d7a60', 'الرسالة', 'تخص مدرستنا', 'لو صلحت لأي مدرسة دون تغيير، فهي عامة جدًا.'],
  ].map(([c, a, b, d]) => h`<div style="--qc:${c}"><small>${a}</small><b>${b}</b><p>${d}</p></div>`)}</div>`,
  h`<div class="bkg"><h3>${ic('school')}أمثلة لرؤية المدرسة ورسالتها</h3><div class="bkexs">
    ${ex(1, 'متعلمات واثقات، يقرأن العالم ويصنعن المستقبل.', 'رؤية قصيرة وملهمة، تصف الأثر في الطالبة.')}
    ${ex(0, 'نسعى إلى أن نكون مدرسة متميزة في جميع المجالات وتحقيق أعلى النتائج وتطبيق أحدث الاستراتيجيات وتفعيل الشراكة المجتمعية.', 'طويلة وعامة، وتخلط الرؤية بالرسالة، ويصعب حفظها.')}
    ${ex(1, 'نقدّم لطالباتنا تعلمًا نشطًا في بيئة آمنة محفزة، بمعلمات يتعلمن باستمرار، وشراكة فاعلة مع الأسرة، لنبني شخصيات متوازنة معتزة بدينها ووطنها.', 'رسالة تذكر من نخدم، وماذا نقدم، وكيف، وبأي قيم.')}
    ${ex(0, 'تحقيق التميز.', 'قصيرة جدًا للرسالة، ولا تقول من نخدم ولا كيف نعمل.')}</div></div>`,
  h`<div class="bkg"><h3>${ic('users')}أمثلة لرؤية المعلمة ورسالتها</h3><div class="bkexs">
    ${ex(1, 'أن تغادر كل طالبة صفي وهي تحب التعلم وتثق بقدرتها.', 'رؤية شخصية واضحة، تقيس بها المعلمة أثرها.')}
    ${ex(1, 'أصمم دروسًا تراعي فروق طالباتي، وأقيس تعلمهن باستمرار، وأعالج الفجوة مبكرًا، وأتعلم كل عام مهارة جديدة.', 'رسالة عملية بأفعال يومية يمكن متابعتها.')}
    ${ex(0, 'أن أكون معلمة مثالية.', 'عبارة عامة لا تصف أثرًا في الطالبات ولا طريقة عمل.')}</div>
    <p class="rule"><b>اختبار سريع قبل الاعتماد:</b> هل تُحفظ الرؤية في سطر؟ هل تجيب الرسالة عن «من، وماذا، وكيف»؟ هل تخص مدرستنا أو صفي وحده؟ هل نرى أثرها في خطتنا وإجراءاتها؟</p></div>`,
];

// ───── ترتيب المؤشرات والمجالات (مثل الفرز في الإكسل) ─────
const RK = { src: [['external', 'التقويم الخارجي'], ['self', 'التقويم الذاتي']], unit: [['ind', 'المؤشرات'], ['area', 'المجالات']], order: [['both', 'الأضعف والأقوى معًا'], ['asc', 'تصاعدي: الأضعف أولًا'], ['desc', 'تنازلي: الأقوى أولًا']], n: [['5', 'أول 5'], ['10', 'أول 10'], ['0', 'الكل']], pos: [['start', 'في بداية الملف'], ['end', 'في نهاية الملف']] };
const r2 = v => +(+v).toFixed(2);
function rankData(o) { const k = o.src === 'self' ? 'self' : 'ext', P = pairs().filter(p => p[k] != null);
  if (o.unit === 'area') return AREAS.map(a => { const L = P.filter(p => p.area === a.id); return L.length ? { t: a.name, a: a.id, v: r2(avg(L.map(p => p[k]))), sub: `${L.length} مؤشرات` } : null; }).filter(Boolean);
  return P.map(p => ({ t: p.text, a: p.area, v: r2(p[k]), sub: areaName(p.area) })); }
const rkRow = (x, i) => { const l = levelOf(x.v); return h`<div class="r" style="--dc:${areaColor(x.a)}"><span class="n">${i}</span><span class="t">${x.t}<small>${x.sub}</small></span><span class="br"><i style="width:${x.v}%"></i><s style="right:90%"></s></span><b class="ltr">${x.v}%</b><em class="${l?.cls || ''}">${l?.name || ''}</em></div>`; };
const rkList = (L, title, icon, tone) => { const C = []; for (let i = 0; i < L.length; i += 5) C.push(L.slice(i, i + 5));
  return C.map((c, j) => h`<div class="bkrk ${tone}">${j ? '' : h`<h3>${ic(icon)}${title}</h3>`}<div class="rl">${c.map((x, q) => rkRow(x, j * 5 + q + 1))}</div></div>`); };
function rankParts(o) { const D = rankData(o); if (!D.length) return [];
  const asc = [...D].sort((a, b) => a.v - b.v), desc = [...D].sort((a, b) => b.v - a.v), n = +o.n || (o.order === 'both' ? 5 : D.length), u = o.unit === 'area' ? 'مجالات' : 'مؤشرات', src = o.src === 'self' ? 'التقويم الذاتي' : 'التقويم الخارجي';
  const lo = D.filter(x => x.v < 90).length, kp = [[D.length, o.unit === 'area' ? 'مجالًا مقيمًا' : 'مؤشرًا مقيمًا'], [r2(avg(D.map(x => x.v))) + '%', 'المتوسط'], [desc[0].v + '%', 'الأعلى'], [asc[0].v + '%', 'الأدنى'], [lo, 'دون التميز 90']];
  const out = [h`<div class="bkkp">${kp.map(([v, t]) => h`<div><b class="ltr">${v}</b><span>${t}</span></div>`)}</div>`];
  if (o.order !== 'desc') out.push(...rkList(asc.slice(0, n), `${o.order === 'both' || n < D.length ? `أضعف ${Math.min(n, D.length)} ` : ''}${u} في ${src}، من الأدنى إلى الأعلى`, 'alert', 'rklo'));
  if (o.order !== 'asc') out.push(...rkList(desc.slice(0, n), `${o.order === 'both' || n < D.length ? `أقوى ${Math.min(n, D.length)} ` : ''}${u} في ${src}، من الأعلى إلى الأدنى`, 'award', 'rkhi'));
  return out; }

// ───── الأقسام المتاحة للكتاب، بالترتيب المنطقي: التشخيص ثم التحليل ثم الأولويات ثم الخطط ─────
const ORDER = { improve: 1, support: 2, operational: 3 };
const pdfOnly = p => !(p.items || []).length && /pdf/i.test(p.file?.type || p.file?.name || '');
const wordOnly = p => !(p.items || []).length && isDocx(p.file);
const fileOnly = p => pdfOnly(p) || wordOnly(p);
const plansOf = () => all('plans').filter(p => ((p.items || []).length || fileOnly(p)) && (p.status === 'published' || can('supervisor'))).sort((a, b) => (ORDER[a.type] || 9) - (ORDER[b.type] || 9));
export function sections() {
  const sw = all('swot'), pk = sw.filter(x => x.pick).length, P = pairs();
  return [
    { id: 'vision', t: 'رؤيتنا في التحسين والاستدامة', icon: 'bulb', c: '#c9a24a', sub: 'أهمية التحسين وعائده على الطالبات والوطن ورؤية 2030، والتقنية، والمحافظة على التميز', has: true },
    { id: 'vm', t: 'الرؤية والرسالة', icon: 'compass', c: '#2f6fb0', sub: 'الفرق بين الرؤية والرسالة، وكيف تُصاغان للمدرسة والمعلمة، بأمثلة', has: true },
    { id: 'rank', t: 'ترتيب المؤشرات والمجالات', icon: 'trend', c: '#6d4bb3', sub: 'فرز تصاعدي أو تنازلي، فتعرفين أضعف ما عندك وأقواه', has: P.length > 0 },
    { id: 'external', t: 'التقويم الخارجي', icon: 'shield', c: '#1f6fa8', sub: 'صفحات إنفوجرافيك مثل شاشة العرض', has: bookHas('external'), modes: [['b', 'مختصر: النظرة العامة والمجالات'], ['f', 'كامل: كل المجالات ومؤشراتها']] },
    { id: 'self', t: 'التقويم الذاتي', icon: 'eye', c: '#0d7a60', sub: 'صفحات إنفوجرافيك مثل شاشة العرض', has: bookHas('self'), modes: [['b', 'مختصر: النظرة العامة والمجالات'], ['f', 'كامل: كل المجالات ومؤشراتها']] },
    { id: 'nafs', t: 'نتائج نافس', icon: 'award', c: '#c08a1e', sub: 'المواد ومهاراتها لكل صف، إنفوجرافيك', has: bookHas('nafs'), modes: [['b', 'مختصر: النظرة العامة والمواد'], ['f', 'كامل: كل مادة ومهاراتها']] },
    { id: 'gaps', t: 'مناقشة الفجوات', icon: 'search', c: '#8a3b8f', sub: 'متى يكون التقدير الذاتي أعلى من الأثر في الطالبات، وكيف نعالجه، مع فجوات مدرستنا من البيانات', has: P.some(p => p.self != null) },
    { id: 'swot', t: 'تحليل سوات', icon: 'grid', c: '#b2434b', sub: pk ? `العبارات التي اخترتِها فقط (${pk} من ${sw.length})` : `كل العبارات (${sw.length})، لأنك ما اخترتِ عبارات بعد`, has: sw.length > 0, modes: [['ig', 'إنفوجرافيك'], ['tbl', 'جدول مكتوب']] },
    { id: 'prio', t: 'أولويات التحسين', icon: 'target', c: '#d0612a', sub: 'المؤشرات المختارة في شاشة العرض ونسبها', has: P.some(p => p.main != null && p.main < 90), modes: [['b', 'صفحة الأولويات بنسبها'], ['f', 'مع صفحة لكل أولوية']] },
    ...planRows(), ...toolRows()]; }
// أداتا مقدّمة خدمة الدعم: «بوصلة الدعم» و«بصمة الأثر»، لمشرفة الدعم فقط
const normT = t => String(t || '').replace(/[\u064b-\u0652]/g, '').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const toolRows = () => !can('supervisor', 'observer') ? [] : Object.entries(TK).flatMap(([k, K]) => { const L = all('tools').filter(d => d.kind === k).sort((a, b) => (b.updated || b.created || '').localeCompare(a.updated || a.created || ''));
  return L.length ? L.map(d => ({ id: 't:' + d.id, t: K.name, icon: K.icon, c: k === 't1' ? '#2f6fb0' : '#8a3b8f', sub: d.title || K.sub, has: true, tool: d })) : [{ id: 't:' + k, t: K.name, icon: K.icon, c: k === 't1' ? '#2f6fb0' : '#8a3b8f', sub: K.sub, has: false, none: 'لا توجد أداة محفوظة بعد. أنشئيها من «أداء مهامي» ثم «أدوات الدعم».' }]; });
// الخطط الثلاث تظهر دائمًا للاختيار: الخطة المحفوظة بإجراءاتها، وإن لم توجد يطلع في الملف جدولها فارغًا للتعبئة
const PIC = { improve: ['trend', '#0d7a60'], support: ['support', '#1f6fa8'], operational: ['gear', '#b9861f'] };
const planRows = () => Object.keys(ORDER).flatMap(type => { const L = plansOf().filter(p => p.type === type), [icon, c] = PIC[type];
  return L.length ? L.map(p => ({ id: 'p:' + p.id, t: PLAN[type], icon, c, sub: wordOnly(p) ? `${p.title}، ملف Word يُعاد تنسيقه بخطوط الملف وجداوله` : pdfOnly(p) ? `${p.title}، ملف PDF تُدرج صفحاته كما هي. ارفعيها ملف Word ليُعاد تنسيقها` : `${p.title}، ${cnt(p.items.length, 'إجراء واحد', 'إجراءان', 'إجراءات', 'إجراءً')}`, has: true, p }))
    : [{ id: 'e:' + type, t: PLAN[type], icon, c, sub: 'لا توجد خطة محفوظة بعد، فيطلع في الملف جدولها بأعمدته فارغًا للتعبئة', has: true, empty: type }]; });
const PH = ['م', 'المؤشر', 'الدرجة', 'الإجراء', 'المسؤولية', 'الفترة', 'مؤشر القياس والمستهدف', 'الشواهد', 'الأثر المتوقع'];
const emptyPlan = type => [h`<p class="bknote">${ic('edit')}لم تُحفظ ${PLAN[type]} في سَنَد بعد، وهذا جدولها للتعبئة. ابنيها من «الخطط والمبادرات» فتطلع هنا بإجراءاتها.</p>`, { head: PH, w: [3, 14, 6, 22, 11, 8, 13, 10, 13], rows: Array.from({ length: 8 }, (_, i) => [i + 1, '', '', '', '', '', '', '', '']) }];

// اختيارات المشرفة تُحفظ في المتصفح
const BK = 'sanad-book', DEF = { on: { vision: 1, vm: 1, gaps: 1, rank: 1, external: 1, self: 1, nafs: 1, swot: 1, prio: 1 }, m: {}, rk: { src: 'external', unit: 'ind', order: 'both', n: '5', pos: 'start' }, or: 'l', cv: 'photo', title: 'الخطة المدرسية' };
const st = () => { try { const v = JSON.parse(localStorage.getItem(BK) || 'null'); return v ? { ...DEF, ...v, rk: { ...DEF.rk, ...v.rk }, m: { ...v.m }, on: { ...DEF.on, ...v.on } } : structuredClone(DEF); } catch { return structuredClone(DEF); } };
const keep = s => { try { localStorage.setItem(BK, JSON.stringify(s)); } catch { /* المتصفح يمنع الحفظ */ } };
const isOn = (s, x) => x.has && (x.p ? s.on[x.id] !== 0 : !!s.on[x.id]);
const modeOf = (s, x) => s.m[x.id] || x.modes?.[0][0];

// خطة مرفوعة ملف Word: محتواها كما كتبته، بتنسيق كتاب الخطة
async function wordParts(f) {
  try { return docParts(await docBlocks(await (await fetch(await api.url(f))).arrayBuffer())); }
  catch { return [h`<p class="bknote">${ic('file')}تعذر قراءة ملف الخطة. افتحيه من «الخطط والمبادرات» وتأكدي أنه ملف Word بصيغة docx.</p>`]; }
}
// خطة مرفوعة ملف PDF: كل صفحة منها صورة في الكتاب كما هي
async function pdfPages(f) {
  try {
    const P = await PDFJS(), buf = await (await fetch(await api.url(f))).arrayBuffer(), doc = await P.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise, out = [];
    for (let i = 1; i <= doc.numPages; i++) { const pg = await doc.getPage(i), vp = pg.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push({ fig: raw(`<img src="${c.toDataURL('image/jpeg', .9)}" style="width:100%;height:100%;display:block" alt="">`), nat: [vp.width / 2, vp.height / 2] }); }
    return out;
  } catch { return [h`<p class="bknote">${ic('file')}تعذر قراءة ملف الخطة المرفوع. افتحيه من «الخطط والمبادرات» وتأكدي أنه PDF.</p>`]; }
}
export async function book(s) {
  const L = sections().filter(x => isOn(s, x)); if (!L.length) throw new Error('اختاري قسمًا واحدًا على الأقل.');
  const vi = L.filter(x => x.id === 'vision' || x.id === 'vm'), rk = L.find(x => x.id === 'rank'), body = L.filter(x => !['rank', 'vision', 'vm'].includes(x.id)), S = [...vi, ...(rk ? (s.rk.pos === 'end' ? [...body, rk] : [rk, ...body]) : body)];
  const parts = [], names = [];
  for (const [i, x] of S.entries()) {
    const head = x.p ? x.p.title : x.tool ? (normT(x.tool.title) && normT(x.tool.title) !== normT(x.t) ? `${x.t}: ${x.tool.title}` : x.t) : x.t, m = modeOf(s, x); names.push(x.t);
    const sub = x.tool ? TK[x.tool.kind].sub : x.empty ? 'جدول للتعبئة' : x.id === 'rank' ? `${RK.unit.find(u => u[0] === s.rk.unit)[1]} في ${RK.src.find(u => u[0] === s.rk.src)[1]}` : x.p ? PLAN[x.p.type] : x.id === 'swot' ? 'نقاط القوة والضعف، والفرص والتحديات' : x.id === 'prio' ? 'الهدف 100% في كل أولوية: أين كنا وأين وصلنا' : x.id === 'vision' ? 'رؤية مشرفة الدعم المدرسي' : x.id === 'vm' ? 'بوصلة المدرسة وبوصلة المعلمة' : x.id === 'gaps' ? 'حين يختلف التقدير عن الأثر' : 'ما حققته المدرسة، بالرسوم';
    parts.push({ sec: head }, banner(i + 1, head, sub));
    if (x.p && wordOnly(x.p)) parts.push(...await wordParts(x.p.file));
    else if (x.p && pdfOnly(x.p)) parts.push(...await pdfPages(x.p.file));
    else if (x.p) parts.push(...planSpec(x.p).parts.slice(0, -1));
    else if (x.tool) parts.push(...toolSpec(x.tool).parts);
    else if (x.empty) parts.push(...emptyPlan(x.empty));
    else if (x.id === 'rank') parts.push(...rankParts(s.rk));
    else if (x.id === 'vision') parts.push(...visionParts());
    else if (x.id === 'vm') parts.push(...vmParts());
    else if (x.id === 'gaps') parts.push(...gapParts());
    else if (x.id === 'swot') { parts.push(...swotGuide(), { br: 1 }); if (m === 'tbl') parts.push(...swotParts()); else (await bookPages()).forEach(f => parts.push({ fig: raw(f), nat: [1600, 1000] })); }
    else if (x.id === 'prio') bookPrios(m === 'f').forEach(z => parts.push(slide(z)));
    else bookSlides(x.id, m === 'f').forEach(z => parts.push(slide(z)));
  }
  const T = s.title || 'الخطة المدرسية';
  return exportBook({ view: s.view, title: T, sub: sch().name || '', name: T, portrait: s.or === 'p', parts, onp: s.onp, book: { front: [frontCover(T, s.or === 'p', s.cv), basmala(), intro(), schoolVM()], toc: true, back: [closing(), backCover(s.or === 'p', s.cv)], quotes: QUOTES.slice(1), deco: pageDeco() } });
}

// ───── صفحة «تصدير الخطة» تحت التنظيم ─────
const sel = (k, L, v, attrs) => h`<select data-ch="bkOpt" data-k="${k}" ${attrs || ''}>${L.map(([a, b]) => h`<option value="${a}" ${a === v ? raw('selected') : ''}>${b}</option>`)}</select>`;
// مشرف التنفيذ يستعرض الكتيب كما اختارت أقسامه مشرفة الدعم أو المديرة آخر مرة، دون اختيار ولا تصدير
const saved = () => { const v = get('settings', 'book')?.pick; return v ? { ...DEF, ...v, rk: { ...DEF.rk, ...v.rk }, m: { ...v.m }, on: { ...DEF.on, ...v.on } } : null; };
const viewPage = () => { const v = saved(); return h`${head('استعراض الخطة', 'كتيّب الخطة المدرسية بتصميم سَنَد: التقويمات وتحليل سوات والأولويات والخطط وأدوات الدعم، بالأقسام التي اختارتها مشرفة الدعم أو المديرة عند آخر تصدير. للاطلاع فقط.')}
  <section class="card bkpage">${v ? h`<p class="mut">الأقسام: ${sections().filter(x => isOn(v, x)).map(x => x.t).join('، ') || '—'}.</p><div class="row">${btn('bookView', 'استعراض الكتيّب', 'book', { cls: 'gold' })}</div><div class="bkprog" id="bk-prog" hidden><div class="bkpb"><i></i></div><small></small></div>` : empty('book', 'لم يُصدَّر الكتيّب بعد', 'يظهر هنا فور أن تصدّره مشرفة الدعم أو المديرة.')}</section>`; };
function page() {
  if (can('observer')) return viewPage();
  const s = st(), L = sections(), on = L.filter(x => isOn(s, x));
  const row = x => { const o = isOn(s, x); return h`<div class="bkx${o ? ' on' : ''}${x.has ? '' : ' off'}" style="--tc:${x.c}"><label class="bkck"><input type="checkbox" data-ch="bkOn" data-id="${x.id}" ${o ? raw('checked') : ''} ${x.has ? '' : raw('disabled')}><span class="tpi">${ic(x.icon)}</span><span><b>${x.t}</b><small>${x.has ? x.sub : x.none || 'لا توجد بيانات معتمدة لهذا القسم بعد'}</small></span></label>
    ${x.modes && x.has ? h`<div class="bko"><label class="bkf"><small>${x.id === 'swot' ? 'شكل العرض' : 'التفصيل'}</small>${sel('m:' + x.id, x.modes, modeOf(s, x), o ? '' : raw('disabled'))}</label></div>` : ''}
    ${x.id === 'rank' && x.has ? h`<div class="bko rk">${[['src', 'من أي تقويم؟'], ['unit', 'ماذا نرتب؟'], ['order', 'اتجاه الترتيب'], ['n', 'العدد'], ['pos', 'مكانه في الملف']].map(([k, t]) => h`<label class="bkf"><small>${t}</small>${sel('rk:' + k, RK[k], s.rk[k], o ? '' : raw('disabled'))}</label>`)}</div>` : ''}</div>`; };
  const ob = can('observer');
  return h`${ob ? head('استعراض الخطة', 'الخطة المدرسية كاملة في ملف واحد بتصميم سَنَد: التقويمات وتحليل سوات والخطط وأدوات الدعم، بغلاف وفهرس. اختر الأقسام ثم اضغط «تصدير PDF».') : head('تصدير الخطة', 'اختاري الأقسام وطريقة عرض كل قسم، ويطلع ملف PDF واحد مرتب بغلاف وبسملة ومقدمة وفهرس وختام، وعبارة تحفيزية أسفل كل صفحة.')}
  <section class="card bkpage"><header>${ic('docs')}<h2>الغلاف وشكل الملف</h2></header>
    <p class="bkcvq">اختاري تصميم الغلاف</p>
    <div class="bkcvs" role="radiogroup" aria-label="تصميم الغلاف">${[['photo', 'بالصور', 'مشاهد من المدارس', 'cov-photo.jpg'], ['classic', 'تقليدي', 'بدون صور أشخاص، مع شعار 2030', 'cov-classic.jpg']].map(([v, t, d, img]) => h`<button type="button" class="bkcv${(s.cv === 'classic' ? 'classic' : 'photo') === v ? ' on' : ''}" role="radio" aria-checked="${(s.cv === 'classic' ? 'classic' : 'photo') === v}" data-act="bkCv" data-v="${v}"><img src="icons/${img}" alt="" loading="lazy"><span><b>${ic((s.cv === 'classic' ? 'classic' : 'photo') === v ? 'check' : 'book')}${t}</b><small>${d}</small></span></button>`)}</div>
    ${s.cv !== 'classic' && s.or === 'p' ? h`<small class="mut">غلاف الصور عرضي، ففي الاتجاه الطولي يطلع التقليدي.</small>` : ''}
    <div class="flt">
    <div class="fld"><label for="bk-t">العنوان على الغلاف</label><input id="bk-t" data-ch="bkOpt" data-k="title" value="${s.title}" placeholder="الخطة المدرسية"></div>
    <div class="fld"><label for="bk-or">اتجاه الصفحة</label>${sel('or', [['l', 'A4 عرضي (أنسب للجداول والإنفوجرافيك)'], ['p', 'A4 طولي']], s.or, raw('id="bk-or"'))}</div></div>
    <p class="mut sm">الترتيب في الملف: ${on.length ? h`${(() => { const v = on.filter(x => x.id === 'vision' || x.id === 'vm'), r = on.filter(x => x.id === 'rank'), b = on.filter(x => !['rank', 'vision', 'vm'].includes(x.id)); return [...v, ...(s.rk.pos === 'end' ? [...b, ...r] : [...r, ...b])].map(x => x.t).join('، '); })()}` : 'لم تختاري أقسامًا بعد'}.</p>
    <div class="row">${btn('bookGo', 'تصدير PDF', 'down', { cls: 'gold' })}</div><div class="bkprog" id="bk-prog" hidden><div class="bkpb"><i></i></div><small></small></div></section>
  <section class="card bkpage"><header>${ic('layers')}<h2>أقسام الملف</h2><span class="tag">${cnt(on.length, 'قسم واحد', 'قسمان', 'أقسام', 'قسمًا')}</span></header>
    <div class="bkxs">${L.map((x, i) => { const g = k => /^[pe]:/.test(k) ? 'p' : /^t:/.test(k) ? 't' : '', gi = g(x.id), gp = i ? g(L[i - 1].id) : ''; return h`${gi && gi !== gp ? h`<p class="bkgrp">${gi === 'p' ? 'الخطط' : 'أدوات مقدّمة خدمة الدعم'}</p>` : ''}${row(x)}`; })}</div></section>
  ${ob ? '' : h`<section class="card bkpage"><header>${ic('edit')}<h2>نصوص الملف</h2><span class="tag ${get('settings', 'book') ? 'g' : 'gold'}">${get('settings', 'book') ? 'نص المدرسة' : 'نص مقترح'}</span></header>
    <p class="mut sm">المقدمة والرؤية والرسالة والخاتمة تطلع كل وحدة في صفحتها. النص المقترح معتمد لمدرسة متميزة في فئة «التقدم»، وتقدر كل مدرسة تعدّله بما يناسب أهدافها.</p>
    <form class="bktxf" data-bktx data-sub="bkTx">${TXF.map(([k, l, r]) => h`<div class="fld"><label for="bt-${k}">${l}</label><textarea id="bt-${k}" name="${k}" rows="${r}" maxlength="3000">${txt()[k]}</textarea></div>`)}
    <div class="row">${can('supervisor', 'principal') ? h`<button class="btn">${ic('check')}حفظ النصوص</button><button type="button" class="btn ghost" data-act="bkTxReset">${ic('refresh')}استرجاع النص المقترح</button>` : ''}</div></form></section>`}
`;
}
export const views = { export: { html: page } };
async function saveTx(v) {
  try { if (get('settings', 'book')) await api.patch('settings', 'book', v); else await api.put('settings', v, 'book'); toast('حُفظت نصوص الملف'); refresh(); }
  catch (x) { toast(/permission|denied|policy|42501/i.test(x.message || '') ? 'تعديل النصوص متاح لمشرفة الدعم المدرسي حاليًا.' : x.message, 'bad'); }
}
export const acts = {
  bookOpen: () => { location.hash = 'export'; },
  bkTx: async f => { const v = Object.fromEntries(TXF.map(([k]) => [k, f.elements[k].value.trim().slice(0, 3000)])); await saveTx(v); },
  bkTxReset: () => { const f = document.querySelector('[data-bktx]'); if (f) TXF.forEach(([k]) => { f.elements[k].value = TXT[k]; }); toast('رجع النص المقترح. اضغطي «حفظ النصوص» لاعتماده.'); },
  bkOn: e => { const s = st(); s.on[e.dataset.id] = e.checked ? 1 : 0; keep(s); refresh(); },
  bkOpt: e => { const s = st(), [g, k] = e.dataset.k.split(':'); if (g === 'm') s.m[k] = e.value; else if (g === 'rk') s.rk[k] = e.value; else s[g] = e.value; keep(s); if (g !== 'title') refresh(); },
  bkCv: e => { const s = st(); s.cv = e.dataset.v === 'classic' ? 'classic' : 'photo'; keep(s); refresh(); },
  bookGo: async e => { const s = st(), t = document.getElementById('bk-t'); if (t) { s.title = t.value.trim(); keep(s); } if (e.disabled) return; e.disabled = true; const o = e.innerHTML;
    const pr = document.getElementById('bk-prog'), bar = pr?.querySelector('i'), lab = pr?.querySelector('small'), say = (m, f) => { if (lab) lab.textContent = m; if (bar && f != null) bar.style.width = Math.round(f * 100) + '%'; };
    put(e, h`<span class="spn" aria-hidden="true"></span>جاري التصدير…`); e.setAttribute('aria-busy', 'true'); if (pr) pr.hidden = false; say('نجهّز الأقسام…', .03);
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40)));
    try { await book({ ...s, onp: (i, n) => say(i ? `نرسم صفحة ${i} من ${n}` : `رتّبنا ${n} صفحة، نبدأ الرسم…`, .08 + .9 * (i / n)) }); say('جهز الملف', 1); toast('جهز الملف');
      const { onp, ...pick } = s; Promise.resolve(get('settings', 'book') ? api.patch('settings', 'book', { pick }) : api.put('settings', { pick }, 'book')).catch(() => 0); }
    catch (x) { toast(x.message || 'تعذر التصدير', 'bad'); }
    finally { e.disabled = false; e.removeAttribute('aria-busy'); e.innerHTML = o; setTimeout(() => { if (pr) pr.hidden = true; }, 1500); } },
};
acts.bookView = async e => { const v = saved(); if (!v || e.disabled) return; e.disabled = true; const pr = document.getElementById('bk-prog'), bar = pr?.querySelector('i'), lab = pr?.querySelector('small'); if (pr) pr.hidden = false;
  try { const P = await book({ ...v, view: true, onp: (i, n) => { if (lab) lab.textContent = i ? `نجهّز صفحة ${i} من ${n}` : `${n} صفحة`; if (bar) bar.style.width = Math.round(100 * i / Math.max(1, n)) + '%'; } });
    modal('كتيّب الخطة المدرسية', h`<div class="bkview">${P.map((u, i) => h`<img src="${u}" alt="صفحة ${i + 1}" loading="lazy">`)}</div>`, { wide: true }); }
  catch (x) { toast(x.message || 'تعذر الاستعراض', 'bad'); } finally { e.disabled = false; if (pr) pr.hidden = true; } };
export const bookBtn = () => can('supervisor', 'principal') ? h`<button class="btn gold" data-act="bookOpen">${ic('book')}تصدير الخطة</button>` : '';
