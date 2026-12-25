// قراءة تقارير PDF (pdf.js) وإنشاء ملفات PDF عربية
import { CANON, DOMAINS, STANDARDS, guessArea } from './data.js';
import { lib, raw, h, put, saveBlob, fmt, hij, LOGO, $, $$, toast, cnt } from './ui.js';
import { school, S } from './store.js';
import { stampHtml } from './stamp.js';
const CDN = 'https://cdn.jsdelivr.net/npm/';

// ───── تصحيح تشوّه الحروف الناتج عن خطوط PDF ─────
const FIX = [[/(^|[\s(«"،؛]|و|ب|ف|ك)امل(?=[\u0621-\u064a])/g, '$1الم'], [/اال/g, 'الا'], [/اإل/g, 'الإ'], [/األ/g, 'الأ'], [/اآل/g, 'الآ'], [/السالم/g, 'السلام'], [/مالئم/g, 'ملائم'], [/العالق/g, 'العلاق'], [/أخالق/g, 'أخلاق'], [/خالل/g, 'خلال'], [/العالج/g, 'العلاج'], [/نطالق/g, 'نطلاق'], [/(\S) ي(?=\s|$|[.،])/g, '$1ي'], [/\s+([\u064b-\u0652]+)\s*/g, '$1'], [/\s+([.،؛:])/g, '$1'], [/\s+/g, ' ']];
export const repair = s => FIX.reduce((t, [a, b]) => t.replace(a, b), s.normalize('NFKC').replace(/[\u200e\u200f\u202a-\u202e\u0640]/g, '')).trim();
const fp = s => s.normalize('NFKC').replace(/[^\u0621-\u064a]/g, '').replace(/[آأإالء]/g, '').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const grams = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
const dice = (a, b) => { const A = grams(a), B = grams(b); let n = 0; for (const [g, c] of A) n += Math.min(c, B.get(g) || 0); return a.length + b.length < 4 ? 0 : 2 * n / (a.length + b.length - 2); };
const CF = CANON.map(c => ({ ...c, fp: fp(c.text) }));
const best = t => { const f = fp(t); return CF.reduce((m, c) => { const s = dice(f, c.fp); return s > m.s ? { s, ...c } : m; }, { s: 0 }); };
const DF = Object.entries(DOMAINS).map(([k, n]) => ({ k, n, fp: fp(n) })), SF = Object.entries(STANDARDS).map(([k, n]) => ({ k, n, fp: fp(n) }));

// قاموس ألفاظ التقارير: يعيد ترتيب الحروف المقلوبة داخل الكلمة (المتعلمني ← المتعلمين)
const WORDS = `آمن آمنا أبنائها أبنائهم أثرها أداء أدائهم أدوات أساليب أعضاء أكثر أماكن أنشطة أهداف أهدافها أو إثرائية إجراءات إستراتيجيات إلى إمكانات إمكاناتها إيجابية اتجاهات احتياجات احتياجاتهم استخدام استدامة استدامتها اعتزازا الآخر الأثاث الأخرى الأداء الأساسية الأسرة الأعمال الأمثل الأمن الأنشطة الأولويات الأولوية الإثرائية الإسلامية الإطار الإعاقة الإلكتروني الإنترنت الإنسانية الإيجابي الإيجابية الاحترام الاختبارات الاستمرار الاعتزاز الاكتشاف الالتزام الانتماء الانضباط الانفعالات البحث البرامج البرمجيات البيانات التجارب التحسين التحضير التحكم التحليل التدريس التزام التزاما التشجيعية التطبيقات التطوعية التطوير التعامل التعاون التعلم التعليم التعليمية التغذية التفكير التقنية التقويم التمايز التميز التنمر التنوع التوعوية التوقعات التي الثقافي الثقة الثوابت الجهات الحصول الحضارية الحوافز الحياة الخبرة الخطة الخطط الدخول الدراسية الذاتي الذاتية الذين الرأي الراجعة الرتب الرخصة الرشيدة الرفاه الرقمية الرياضيات السلوك السلوكية السليمة الشامل الشخصية الشراكات الشراكة الصحية الصفي الصفية الصيانة العاطفية العالية العددية العربية العلاجية العلاقات العلاقة العلمية العلوم العليا العمرية العمل العمليات العملية العناصر العواطف الفجوة الفرص الفريق الفصول الفضول الفعال الفورية القائمة القدرة القراءة القرائية القرارات القيم اللازمة المؤثرة المؤسسات المبتكرة المبنى المبني المتبادل المتعلمون المتعلمين المتنوعة المجتمع المجتمعية المحتملة المحلي المختلفة المدرسة المدرسي المدرسية المدى المراحل المرافق المرحلة المسؤولية المسابقات المساندة المستقبلية المستمر المستند المستهدفة المستوى المشاركة المشاعر المشكلات المصادر المعارف المعامل المعايير المعتمدة المعرفة الممارسات المناسبة المناقشة المناهج المهارات المهني المهنية الموثوقة الموهوبين النظافة النوعية الهيئة الوسائل الوصول الوطن الوطني الوطنية الوظيفي الوظيفية الوقت اليومي بأساليب باستخدام بالرفاه بالقيم باللغة بالمحافظة بالمخاطر بالممارسات بالنفس بانتظام بثقافة بثقافتهم بحياة برامج بروح بشأن بطرق بقواعد بقيم بما بمن بمنجزات بمواهبهم بناء بنتائج به بها بواقع بيئة بيانات بين تتابع تتوافر تثير تحديد تحسين تحفز تحفيز تحقق تحقيق تحلل تحليل تدريس تدعم تدمج تراعي تربوية ترتبط تركز تساعدهم تستهدف تشجع تشجعهم تشخيص تشغيلية تصمم تصميم تضع تضمن تطبق تطبيق تطبيقها تطبيقية تطوير تطويرية تعزز تعزيز تعزيزها تعلم تعلمهم تعمل تفعل تقدم تقدمهم تقديم تقوم تقويم تلبي تلبية تلتزم تميزا تميزهم تنشر تنظيم تنفذ تنفيذ تنفيذها تنمي تنمية تنوع تواجههم توعوية توفر توفير توقعات ثرية ثقافة ثقافته جديدة جميع جوانب حالات حقوق حياتهم خبرات خدمات خصائص خطة خطتها خلال داعمة دافعية دافعيتهم دعم ذات ذواتهم ذوو ذوي ربط رفع سعادتهم سلامة سلوك صفية صيانة ضمن ضوء طموحة طويلة عالية عبر علاجية على عمليات عن غرس غير فاعلة فرص فرصا فصول في فيها فيهم قدراتهم قواعد كفاءة لاحتياجاتهم لتحديد لتحقيق لتطوير لتعزيز لتعلم لتلبية لتنفيذ لتنمية لتنميتها لجميع لخدمة لخدمته لخصائص لدعم لدى لديهم لعدد للاختبارات للتحسين للتعرف للتعلم للتنوع للتواصل للتوعية للحد للحصول للسلوك للشعوب للعملية للقيادة للمبادرة للمتعلمين للمجتمع للمدارس للمستقبل للمشاركة للمعلمين للمناسبات للوصول للوطن لمتطلبات لمجال لمستقبلهم لمعالجة لمنسوبيها لنتائج لنواتج لها لهم مؤشرات مبتكرة مبنى متابعة متابعتها متطلبات متقدمة متكافئة متنوعة مجال محتوى محددة مدرسية مرافق مرافقه مرافقها مركزة مسؤولية مساندة مستويات مشاركة مصادر مع مكتملة ملائم ملائمة ممارسات من مناخ مناخا منسوبيها منها مهارات مهنة مواقف مواهب ميولهم نتائج نتائجه نحو نسبة نشر نظافة نفسيا نقل نواتج نوعية هيئة وأثناء وأخلاقيات وأخلاقياتها وأدوات وأسبابها وأن وأنشطة وإتاحة وإجراء وإدارة وإعطاء وإقامة واتخاذ واجتماعيا واحترام واحتراما واحتياجاتهم واستثمار واستدامته واكتساب والأداء والأدوات والأعمال والأفكار والأنشطة والإبداع والإثرائية والإسهام والإشراف والابتكار والاجتماعية والاحترام والاستثمار والاستجابة والاستقصاء والاستمتاع والاستنتاج والاعتزاز والانضباط والبرامج والبناءة والتأثير والتجريب والتجهيزات والتحضير والتدريب والتعاون والتعبير والتعلم والتقويم والتوازن والتواصل والتوعية والثقافات والثقافية والثقة والحوار والخدمات والخروج والدولية والسلامة والشعور والعددية والعمل والفخر والفعاليات والقدرة والكتابة واللغة والمحافظة والمحلي والمرحلة والمعامل والمعايير والمعرفة والمناسبات والمهارات والمواد والمواصفات والمواظبة والموهوبون والموهوبين والنمو والهوية والواجبات والوصول والولاء واهتماماتهم وبأساليب وبرامج وبطرق وبناء وتاريخه وتتابع وتتابعها وتجسيد وتجهيزات وتجهيزاته وتجهيزاتها وتحديد وتحسين وتحسينه وتحفزهم وتحقق وتحقيق وتحليل وتحمل وتراعي وترتبط وتركز وتزيد وتستثمر وتشاركهم وتشجعهم وتشركهم وتطبق وتطبيق وتطبيقها وتطورها وتطويرها وتظهر وتعزز وتعزيز وتفسيرها وتقبل وتقدم وتقديم وتقومها وتقويم وتقويمها وتكافؤ وتلبي وتلبية وتنظيم وتهيئتهم وتهيئهم وتوظفها وتوظيف وتوظيفها وتوفر وتوفير وجميع وحفظها وحل وحمايتهم وخدمات ودعم وذلك ورضاهم وضبط وعاداته وعبر وغير وفاعلة وفاعليته وفق وفقا وقدراتهم وقياس وللطوارئ ومبتكرة ومتابعة ومتابعتها ومتميزة ومتنوعة ومرافقه ومصادر ومعالجتها ومعامل ومعاملها ومنهم وواضحة ووقائية ويشجع يتوقع يحقق يحققون يدعم يساعد يشارك يضمن يطابق يظهر يلتزم`.split(' ');
const plainW = w => w.replace(/[\u064b-\u0652]/g, ''), sorted = w => [...plainW(w)].sort().join('');
const DICT = new Set(WORDS), ANA = new Map(WORDS.map(w => [sorted(w), w]));
const one = w => { const p = plainW(w); return DICT.has(p) ? w : ANA.get(sorted(p)); };
const two = w => { for (let i = 2; i < w.length - 1; i++) { const a = one(w.slice(0, i)), b = one(w.slice(i)); if (a && b) return a + ' ' + b; } };
const words = s => { // تصحيح الكلمة، أو فصل كلمتين ملتصقتين، أو وصل كلمة مقطوعة
  const T = s.split(/([^\u0621-\u0652]+)/); for (let i = 0; i + 2 < T.length; i += 2) if (T[i + 1] === ' ' && T[i] && T[i + 2] && !(one(T[i]) && one(T[i + 2]))) { const j = one(T[i] + T[i + 2]) || two(T[i] + T[i + 2]); if (j) { T[i + 2] = j; T[i] = ''; T[i + 1] = ''; } }
  return T.map(w => /^[\u0621-\u0652]{2,}$/.test(w) ? one(w) || two(plainW(w)) || w : w).join('');
};
const unknown = s => (plainW(s).match(/[\u0621-\u064a]{2,}/g) || []).filter(w => !DICT.has(w)).length;
const bag = s => [...plainW(s.normalize('NFKC')).replace(/[أإآ]/g, 'ا').replace(/[^\u0621-\u064a]/g, '')].sort().join('');
CF.forEach(c => { c.bag = bag(c.text); });

async function lines(file, onProg, grid) {
  const pdfjs = await lib(CDN + 'pdfjs-dist@3.11.174/build/pdf.min.js', 'pdfjsLib');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) { const t = await (await fetchLib(CDN + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = t; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    onProg?.(`قراءة الصفحة ${n} من ${doc.numPages}`); const pg = await doc.getPage(n), c = await pg.getTextContent();
    const it = c.items.filter(i => i.str.trim()).map(i => ({ s: i.str.normalize('NFKC'), x: i.transform[4], y: i.transform[5], w: i.width, fs: Math.hypot(i.transform[2], i.transform[3]) })); it.W = pg.view[2];
    if (grid) { // حدود الخلايا: مستطيلات رفيعة أفقية وعمودية يرسمها Word حول الجداول
      const ol = await pg.getOperatorList(), O = pdfjs.OPS; it.Hs = []; it.Vs = [];
      ol.fnArray.forEach((f, k) => { if (f !== O.constructPath) return; const [ops, a] = ol.argsArray[k]; let j = 0, pt = null; ops.forEach(op => { if (op === O.rectangle) { const [x, y, w, h] = a.slice(j, j + 4); j += 4; const X = Math.min(x, x + w), Y = Math.min(y, y + h), W = Math.abs(w), H = Math.abs(h); if (H <= 2.5 && W >= 12) it.Hs.push({ y: Y + H / 2, x0: X, x1: X + W }); else if (W <= 2.5 && H >= 5) it.Vs.push({ x: X + W / 2, y0: Y, y1: Y + H }); } else if (op === O.moveTo) { pt = a.slice(j, j + 2); j += 2; } else if (op === O.lineTo) { const q = a.slice(j, j + 2); j += 2; if (pt) { if (Math.abs(q[1] - pt[1]) < .8 && Math.abs(q[0] - pt[0]) >= 12) it.Hs.push({ y: q[1], x0: Math.min(q[0], pt[0]), x1: Math.max(q[0], pt[0]) }); else if (Math.abs(q[0] - pt[0]) < .8 && Math.abs(q[1] - pt[1]) >= 5) it.Vs.push({ x: q[0], y0: Math.min(q[1], pt[1]), y1: Math.max(q[1], pt[1]) }); } pt = q; } else if (op === O.curveTo) j += 6; else if (op === O.curveTo2 || op === O.curveTo3) j += 4; }); });
    }
    out.push(it);
  }
  return out;
}
// العامل يُحمّل عبر وسم script داخل blob لأن بعض البيئات تمنع الجلب من نطاق آخر
const fetchLib = async u => URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(u)})`], { type: 'text/javascript' }));
function rowsOf(items, tol = 4) { const R = []; for (const i of [...items].sort((a, b) => b.y - a.y)) { const r = R.find(r => Math.abs(r.y - i.y) < tol); r ? r.i.push(i) : R.push({ y: i.y, i: [i] }); } R.forEach(r => r.i.sort((a, b) => b.x - a.x)); return R; }
function nums(items) { // تجميع أرقام متجاورة كُتبت كقطع منفصلة
  const a = items.filter(i => /^[\d.\-%\s]+$/.test(i.s)).sort((p, q) => p.x - q.x), G = [];
  for (const i of a) { const g = G.at(-1); if (g && i.x - g.r < 5) { g.s += i.s.trim(); g.r = i.x + i.w; g.it.push(i); } else G.push({ s: i.s.trim(), x: i.x, r: i.x + i.w, y: i.y, it: [i] }); }
  return G;
}
const join = it => repair(it.map(i => i.s).join(' '));
export const mkRow = (...a) => mk(...a);
function mk(text, score, code, domain, standard, note = '') {
  const b = bag(text), same = CF.find(c => c.bag === b), m = same ? { s: 1, ...same } : best(text), sure = !!same, c = code || (m.s >= .82 ? m.code : '');
  const t = sure ? m.text : words(text), d = domain || DOMAINS[c?.[0]] || '', s = standard || STANDARDS[c?.slice(0, 3)] || '';
  return { code: c, domain: d, standard: s, area: guessArea(t, d), text: t, score, note: words(note), check: !sure && unknown(words(text)) > 0 };
}
// ───── بطاقة نافس (هيئة تقويم التعليم والتدريب): النتائج داخل رسوم بيانية ─────
const NAFS_SUB = ['الرياضيات', 'العلوم', 'القراءة'], NAFS_SKILL = ['الأعداد والعمليات عليها', 'الأعداد والعمليات', 'الهندسة والقياس', 'الهندسة', 'القياس', 'البيانات والاحتمالات', 'الجبر', 'الجبر والدوال الحقيقية والتحليل الرياضي', 'علوم الحياة', 'علم الأرض والفلك', 'علوم الأرض والفضاء', 'العلوم الفيزيائية والكيميائية', 'العلوم الفيزيائية', 'استيعاب المقروء', 'دلالات الألفاظ', 'فهم المقروء'];
const glue = it => it.reduce((t, i, k) => t + (k && it[k - 1].x - (i.x + i.w) > 1.8 ? ' ' : '') + i.s, ''); // الحروف مفرقة: نصلها حسب المسافة
const near = (t, L) => { const f = fp(t), so = x => [...x].sort().join(''); return L.find(x => so(fp(x)) === so(f)) || L.map(x => [dice(fp(x), f), x]).sort((a, b) => b[0] - a[0]).find(x => x[0] > .75)?.[1]; };
function readNafs(pages) {
  pages = pages.map(p => { const seen = new Set(); return p.filter(i => { const k = [i.s, Math.round(i.x * 2), Math.round(i.y * 2)].join('|'); return !seen.has(k) && seen.add(k); }); }); // العناوين الثقيلة تُرسم مكررة
  const head = rowsOf(pages[0]).map(r => ({ y: r.y, t: glue(r.i), f: fp(glue(r.i)) })); if (!head.some(r => r.f.includes(fp('بطاقة نافس')))) return null;
  const meta = head.find(r => /14\d\d/.test(r.t)), hy = meta?.t.match(/14\d\d/)?.[0], mid = meta?.f.includes(fp('متوسط'));
  const grade = meta?.f.includes(fp('سادس')) ? 'السادس' : mid ? 'الثالث المتوسط' : meta?.f.includes(fp('ثالث')) ? 'الثالث' : '', gt = grade === 'الثالث المتوسط' ? 'الصف الثالث المتوسط' : grade ? `الصف ${grade} الابتدائي` : '';
  const rows = []; let sub = '', year = '';
  const add = (subject, skill, score, x = {}) => rows.push({ code: '', domain: 'نواتج التعلم', standard: 'التحصيل التعليمي', area: 'out', grade, subject, skill, text: `${subject}${gt ? ' — ' + gt : ''}: ${skill}`, score, target: null, prev: null, note: '', check: false, ...x });
  const val = i => parseFloat(i.s), isP = i => /^\d{1,3}(\.\d+)?%$/.test(i.s.trim()), cx = i => i.x + i.w / 2;
  for (const items of pages) {
    for (const r of rowsOf(items)) { const s = near(glue(r.i), NAFS_SUB); if (s && fp(glue(r.i)).length < 10) sub = s; }
    const yrs = items.filter(i => /^20\d\d$/.test(i.s.trim())), axisY = yrs.length ? Math.max(...yrs.map(i => i.y)) : null, P = items.filter(isP);
    if (yrs.length) {
      const right = yrs.filter(i => P.some(p => p.y > i.y && Math.abs(cx(p) - cx(i)) < 22)), by = {}; right.forEach(y => { by[y.s.trim()] = P.filter(p => p.y > y.y && Math.abs(cx(p) - cx(y)) < 22); }); // مرتبة كما رُسمت: المملكة ثم الإدارة ثم المدرسة
      const Y = Object.keys(by).filter(k => by[k].length).sort().reverse(), y0 = Y[0], y1 = Y[1]; year ||= y0 || '';
      if (y0 && sub) {
        const chg = items.filter(i => /^[+-]?\d+(\.\d+)?\s*\*?$/.test(i.s.trim()) && /^[+-]/.test(i.s.trim())).sort((a, b) => b.x - a.x)[0], d = chg ? parseFloat(chg.s) : null;
        let a = by[y0].at(-1), b = y1 ? by[y1].at(-1) : null; const ok = (m, n) => Math.abs(val(m) - val(n) - d) < .11;
        if (d != null && b && !ok(a, b)) { const q = by[y0].flatMap(m => by[y1].map(n => [m, n])).filter(([m, n]) => ok(m, n)); if (q.length === 1) [a, b] = q[0]; }
        const o = by[y0].filter(i => i !== a), all3 = Y.flatMap(k => by[k]).sort((m, n) => val(m) - val(n)), lo = all3[0], hi = all3.at(-1);
        // المستهدف مقصوص في البطاقة ولا يظهر منه إلا خانة الآحاد، فنستكمله من ارتفاعه في الرسم
        let target = null; const T = items.find(i => i.s.replace(/\s/g, '') === y0 + '**'), u = T && items.find(i => Math.abs(i.y - T.y) < 2 && /^\d{1,3}\s*%$/.test(i.s.trim()) && i !== a);
        if (u && val(hi) - val(lo) > 5) { const e = val(lo) + (T.y + 3 - lo.y) * (val(hi) - val(lo)) / (hi.y - lo.y), n = val(u) > 9 ? val(u) : Math.round((e - val(u)) / 10) * 10 + val(u); if (n > 0 && n <= 100 && Math.abs(n - e) < 2.5) target = n; }
        const left = yrs.filter(i => !right.includes(i)), avgOf = k => { const y = left.find(i => i.s.trim() === k), L = y ? items.filter(i => /^\d{1,3}\.\d+$|^\d{2,3}$/.test(i.s.trim()) && i.y > y.y && i.y < (chg?.y ?? 1e9) - 5 && Math.abs(cx(i) - cx(y)) < 22) : []; return L.at(-1) && val(L.at(-1)); };
        const lev = chg ? items.filter(i => /^\d{1,3}\.\d$/.test(i.s.trim()) && i.y > chg.y + 20).sort((m, n) => n.x - m.x).map(val) : [], av = avgOf(y0);
        add(sub, 'نسبة الاجتياز', val(a), { prev: b ? val(b) : null, prevYear: y1 || '', target, note: [o[1] && `إدارة التعليم ${val(o[1])}%`, o[0] && `المملكة ${val(o[0])}%`, av && `متوسط درجة الطالبات ${av}`, lev.length === 4 && `المستويات: مرتفع ${lev[0]}%، متوسط ${lev[1]}%، منخفض ${lev[2]}%، منخفض جدًا ${lev[3]}%`].filter(Boolean).join('، ') });
      } else if (y0 && !sub) add('المجالات الثلاثة معًا', 'نسبة الاجتياز', val(by[y0].at(-1)), { prev: y1 ? val(by[y1].at(-1)) : null, prevYear: y1 || '' });
    }
    // أعمدة المجالات الفرعية: المدرسة ثم الإدارة ثم المملكة
    const bars = P.filter(p => axisY == null || p.y < axisY - 10), n = bars.length / 3; if (!sub || !bars.length || n % 1) continue;
    const part = k => bars.slice(k * n, (k + 1) * n).sort((a, b) => a.x - b.x), [A, B, C] = [part(0), part(1), part(2)]; if (A.some((a, i) => !(a.x < B[i].x && B[i].x < C[i].x))) continue;
    const R = rowsOf(items).filter(r => r.y < Math.min(...bars.map(i => i.y))), leg = R.find(r => { const f = fp(glue(r.i)); return f.includes(fp('المملكة')) && f.includes(fp('إدارة')); }), lab = R.filter(r => !leg || r.y > leg.y + 5);
    A.forEach((a, i) => { const t = lab.map(r => glue(r.i.filter(g => B.reduce((m, c, j) => Math.abs(cx(g) - cx(c)) < Math.abs(cx(g) - cx(B[m])) ? j : m, 0) === i))).filter(Boolean).join(' '), k = near(t, NAFS_SKILL); add(sub, k || repair(t) || 'مجال فرعي', val(a), { check: !k, note: `إدارة التعليم ${val(B[i])}%، المملكة ${val(C[i])}%` }); });
  }
  if (!rows.length) return null;
  return { rows, overall: null, domains: {}, text: '', scanned: false, type: 'nafs', grade, title: `نتائج الاختبارات الوطنية «نافس» ${year}`.trim(), cycle: [hy && hy + ' هـ', year].filter(Boolean).join(' - '), source: 'بطاقة نافس، هيئة تقويم التعليم والتدريب' };
}

export async function readReport(file, onProg) {
  const pages = await lines(file, onProg), naf = readNafs(pages); if (naf) return naf; const rows = []; let overall = null; const domains = {};
  const plain = pages.map(p => rowsOf(p).map(r => join(r.i)).join('\n'));
  pages.forEach((items, pn) => {
    const R = rowsOf(items); const codes = [];
    for (const r of R) for (const g of nums(r.i)) if (/^\d-\d-\d-\d{1,2}$/.test(g.s)) codes.push({ ...g, y: r.y });
    codes.forEach((c, k) => {
      const near = items.filter(i => Math.abs(i.y - c.y) < 15), p = nums(near.filter(i => Math.abs(i.y - c.y) < 12 && i.x < c.x - 60)).find(g => /%/.test(g.s)) || nums(near.filter(i => i.x < c.x - 60 && i.y > c.y)).find(g => /%/.test(g.s));
      if (!p) return; const score = parseFloat(p.s.replace('%', '')); if (!(score >= 0 && score <= 100)) return;
      const text = rowsOf(near.filter(i => i.x > p.r + 12 && i.x + i.w < c.x - 4 && !/^[\d.\-%]+$/.test(i.s)), 6).map(r => r.i.map(i => i.s).join(' ')).join(' ');
      let note = [], y = c.y - 15; const end = codes[k + 1]?.y ?? 0;
      for (const r of R.filter(r => r.y < c.y - 15 && r.y > end + 20)) { if (note.length && y - r.y > 19) break; note.push(r.i.map(i => i.s).join(' ')); y = r.y; }
      note = repair(note.join(' ')); const at = note.indexOf('يتوقع'); rows.push(mk(repair(text), score, c.s, '', '', at >= 0 ? note.slice(at) : ''));
    });
    if (!codes.length) for (const r of R) { // جدول: مجال | معيار | مؤشر | درجة | مستوى
      const g = nums(r.i).find(g => /^\d{1,3}(\.\d+)?%?$/.test(g.s) && parseFloat(g.s) <= 100); const t = r.i.filter(i => !/^[\d.\-%\s]+$/.test(i.s)); const whole = join(t);
      if (!g || whole.length < 14) continue; const lvl = t.some(i => dice(fp(i.s), fp('الانطلاق')) > .9 || /تميز|تقدم|تهيئة/.test(i.s));
      if (!lvl && !/%/.test(g.s)) continue;
      const rt = t.filter(i => i.x > g.r); if (!rt.length) continue;
      const D = DF.find(d => dice(fp(rt[0].s), d.fp) > .85 || dice(fp(rt.slice(0, 2).map(i => i.s).join('')), d.fp) > .9);
      let bi = null; for (let a = 0; a < rt.length; a++) { const s = rt.slice(a).map(i => i.s).join(' '), m = best(s); if (m.s > (bi?.s || .6)) bi = { s: m.s, t: s, a }; }
      if (whole.split(' ').length < 5) continue; const L = bi ? bi.t : rt.reduce((m, i) => i.w > m.w ? i : m).s, mid = L.split(' ').length < 3 ? null : rt.slice(1, bi?.a ?? 2).map(i => i.s).join('');
      if (mid === null) continue; const St = mid && SF.map(s => ({ ...s, v: dice(fp(mid), s.fp) })).sort((a, b) => b.v - a.v)[0];
      rows.push(mk(repair(L), parseFloat(g.s), '', D?.n, St?.v > .55 ? St.n : ''));
    }
    if (pn < 3) { // الأداء العام ونسب المجالات من صفحة الملخص
      const P = nums(items).length ? rowsOf(items).flatMap(r => nums(r.i).filter(g => /^\d{1,3}(\.\d+)?%$/.test(g.s)).map(g => ({ v: parseFloat(g.s), c: (g.x + g.r) / 2, y: r.y }))) : [];
      if (pn === 0 && P.length && codes.length === 0) {
        overall = P[0].v; const used = new Set([P[0]]);
        for (const r of R) { const L = []; for (const i of r.i) { const l = L.at(-1); if (l && l.x - (i.x + i.w) < 7) { l.s += ' ' + i.s; l.x = i.x; } else L.push({ s: i.s, x: i.x, r: i.x + i.w }); }
          if (L.length < 3) continue; for (const l of L) { const d = DF.find(d => dice(fp(l.s), d.fp) > .85); if (!d) continue; const q = P.filter(p => !used.has(p) && p.y > r.y && Math.abs(p.c - (l.x + l.r) / 2) < 45).sort((a, b) => Math.abs(a.c - (l.x + l.r) / 2) - Math.abs(b.c - (l.x + l.r) / 2))[0]; if (q) domains[d.n] = q.v; } }
      }
    }
  });
  const chars = plain.join('').replace(/\s/g, '').length, txt = plain.join(' ');
  return { rows, overall: rows.length ? overall : null, domains, text: plain.join('\n\n'), scanned: chars < 60 * pages.length, type: /الخارجي/.test(txt) && !/الذاتي/.test(plain[0]) ? 'external' : /نافس/.test(plain[0]) ? 'nafs' : /الذاتي/.test(txt) ? 'self' : 'external' };
}
/** صفحات PDF: لكل صفحة قطع النص بمواضعها، وعرض الصفحة في it.W */
export const pdfPages = (file, onProg, grid) => lines(file, onProg, grid);
export const fixText = s => repair(s);
export async function readText(file, onProg) { const p = await lines(file, onProg); return p.flatMap(i => rowsOf(i).map(r => join(r.i))).filter(t => t.length > 6); }
export function parsePaste(t) { // لصق من Excel: مؤشر ثم درجة (بأي ترتيب للأعمدة)
  return t.split('\n').map(l => l.split(/\t|\|/).map(c => c.trim()).filter(Boolean)).filter(c => c.length).map(c => {
    const si = c.findLastIndex(x => /^\d{1,3}([.,]\d+)?\s*%?$/.test(x)); if (si < 0) return null; const score = parseFloat(c[si].replace(',', '.')); if (score > 100) return null;
    const rest = c.filter((x, i) => i !== si && !/^(التميز|التقدم|الانطلاق|التهيئة)$/.test(x)), D = rest.find(x => Object.values(DOMAINS).includes(x)), code = rest.find(x => /^\d-\d-\d-\d+$/.test(x)), text = rest.filter(x => x !== D && x !== code).sort((a, b) => b.length - a.length)[0];
    return text ? { ...mk(text, score, code, D), text, check: false } : null;
  }).filter(Boolean);
}

// ───── إنشاء PDF ─────
const signs = list => h`<div class="sg blk">${list.map(([a, b, st]) => st ? h`<div class="sgst"><b>${a}</b>${st}</div>` : h`<div><b>${a}</b>${b || raw('&nbsp;')}<br><small>التوقيع: ........................</small></div>`)}</div>`;
// خانة الختم: ختم المدرسة يظهر فقط في ملفات تصدّرها المديرة من حسابها
export const SIGN = () => signs([['مشرفة الدعم المدرسي', school().supervisor || 'أ. منال محمود النمري'], ['الختم', '', stampHtml('sgsti')], ['مديرة المدرسة', school().principal]]);
async function layout({ title, sub, parts, portrait, book }) {
  const box = $('#paper'); box.innerHTML = ''; await Promise.all(['800 20px Cairo', '700 16px Cairo', '400 16px Tajawal', '500 16px Tajawal', '700 16px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  const H = portrait ? 1123 : 794; let pc, nq = 0; const secs = [], full = html => { const p = document.createElement('div'); p.className = 'pg bkpg' + (portrait ? ' port' : ''); put(p, html); if (book?.deco && !p.querySelector('.bkcov')) p.insertAdjacentHTML('beforeend', String(book.deco)); box.append(p); return p; };
  // وضع الكتاب: غلاف وافتتاح ومقدمة وفهرس قبل المحتوى، وعبارة تحفيزية أسفل كل صفحة
  if (book) { (book.front || []).forEach(full); if (book.toc) book.tocEl = full(h`<div class="bktoc"><h2>الفهرس</h2><ol></ol></div>`); }
  const page = () => { const p = document.createElement('div'); p.className = 'pg' + (portrait ? ' port' : ''); put(p, h`<div class="ph"><div><b>${title}</b><small>${sub || ''}</small></div><div class="br">${logoOn() ? h`${LOGO}<div><b>سَنَد | للدعم المدرسي</b><small>${school().name || ''}</small></div>` : h`<div><b>${school().name || ''}</b></div>`}</div></div><div class="pc"></div><div class="pf"><span>© أ. منال محمود النمري</span><span>${fmt(new Date())}</span><span class="pn"></span></div>`); if (book?.deco) { p.classList.add('bkdx'); p.insertAdjacentHTML('beforeend', String(book.deco)); } box.append(p); pc = $('.pc', p); if (book?.quotes?.length) { const q = document.createElement('div'); q.className = 'pq'; q.textContent = book.quotes[nq++ % book.quotes.length]; $('.pf', p).before(q); } };
  const over = () => pc.offsetTop + pc.offsetHeight > H - (book?.quotes ? 86 : 50); page();
  const bot = () => H - (book?.quotes ? 86 : 50) - 4; let fl = 0;
  for (const x of parts) {
    if (fl && !x?.sec && !x?.br) { page(); fl = 0; }
    // صفحة مصوّرة (إنفوجرافيك أو شريحة عرض) تملأ ما بقي من الصفحة، أو صفحة جديدة إذا ضاق المكان
    if (x?.fig) { const top = () => { const l = pc.lastElementChild; return l ? l.offsetTop + l.offsetHeight + 10 : pc.offsetTop; };
      if (pc.children.length && bot() - top() < (bot() - pc.offsetTop) * .62) page();
      const hh = bot() - top(), cw = pc.clientWidth, d = document.createElement('div'); d.className = 'blk bkfig'; pc.append(d);
      if (x.nat) { const [w0, h0] = x.nat, k = Math.min(cw / w0, hh / h0); put(d, h`<div class="bkig" style="width:${w0 * k}px;height:${h0 * k}px"><div style="width:${w0}px;height:${h0}px;transform:scale(${k})">${x.fig}</div></div>`); }
      else { const ar = x.ar || 16 / 9, w = Math.min(cw, hh * ar); put(d, h`<div class="bkpv" style="width:${w}px;height:${w / ar}px">${x.fig}</div>`); }
      fl = 1; continue; }
    fl = 0;
    if (x?.br) { if (pc.children.length) page(); continue; } // بداية صفحة جديدة
    if (x?.sec) { if (pc.children.length) page(); secs.push([x.sec, box.children.length]); continue; } // بداية قسم في الكتاب
    if (x.doc) { // جدول من ملف Word: خلايا مدموجة أفقيًا، ودمج عمودي متصل، وصف طويل ينقسم بين صفحتين بدل أن يتجاوز الصفحة
      let tb; const td = (c, top) => { const e = document.createElement(c.th ? 'th' : 'td'); if (c.cs > 1) e.colSpan = c.cs; if (c.vm) e.className = 'vm' + c.vm + (c.last ? ' vml' : ''); put(e, h`${c.ps.length ? c.ps : top && c.vm === 'c' ? c.src : ''}`); return e; };
      const tbl = () => { const t = document.createElement('table'); t.className = 'blk dtb'; put(t, h`<colgroup>${x.w.map(w => h`<col style="width:${w}%">`)}</colgroup><thead></thead><tbody></tbody>`); x.head.forEach(r => { const tr = document.createElement('tr'); r.forEach(c => tr.append(td({ ...c, th: 1 }))); t.tHead.append(tr); }); pc.append(t); tb = t.tBodies[0]; return t; };
      const addRow = (r, top) => { const tr = document.createElement('tr'); r.forEach(c => tr.append(td(c, top))); tb.append(tr); return tr; };
      let t = tbl(); if (over()) { t.remove(); page(); t = tbl(); }
      const Q = x.rows.map(r => r.map(c => ({ ...c, ps: [...c.ps] })));
      while (Q.length) { const r = Q.shift(), r0 = r.map(c => ({ ...c, ps: [...c.ps] })); let tr = addRow(r, !tb.rows.length);
        if (!over()) continue;
        // صف لا يتسع في آخر الصفحة: إن بقي ثلث الصفحة أو أكثر يُقسم الصف هنا، وإلا ينتقل كاملًا إلى صفحة جديدة
        let inPlace = false;
        if (tb.rows.length > 1) { inPlace = true; tr.remove(); const free = bot() - (tb.closest('table').offsetTop + tb.closest('table').offsetHeight); tr = addRow(r, false);
          if (free < (bot() - pc.offsetTop) * .33) { inPlace = false; tr.remove(); page(); tbl(); tr = addRow(r, true); if (!over()) continue; } }
        // الصف لا يتسع في صفحة كاملة: ينقل آخر الفقرات من كل خلية إلى صف تكملة في الصفحة التالية
        const rest = r.map(c => ({ ...c, ps: [], vm: c.vm === 's' || c.vm === 'c' ? 'c' : '', src: c.src || c.ps }));
        const cells = [...tr.children]; let moved = 0;
        while (over()) { let k = -1, n = 0; r.forEach((c, i) => { if (c.ps.length > n) { n = c.ps.length; k = i; } });
          if (n > 1) { rest[k].ps.unshift(r[k].ps.pop()); put(cells[k], h`${r[k].ps}`); moved++; continue; }
          // فقرة واحدة طويلة: تُقسم عند كلمة، فيكمل باقيها في الصفحة التالية
          let hi = 0; cells.forEach((e, i) => { if (r[i].ps.length && e.scrollHeight > (cells[hi]?.scrollHeight || 0)) hi = i; }); const e = cells[hi], W = (e.textContent || '').trim().split(/\s+/); if (W.length < 4) break;
          let lo = 1, up = W.length - 1; const tryN = m => { put(e, h`<p>${W.slice(0, m).join(' ')}</p>`); return !over(); };
          while (lo < up) { const mid = Math.ceil((lo + up) / 2); if (tryN(mid)) lo = mid; else up = mid - 1; }
          if (!tryN(lo)) break; r[hi].ps = [h`<p>${W.slice(0, lo).join(' ')}</p>`]; rest[hi].ps.unshift(h`<p>${W.slice(lo).join(' ')}</p>`); moved++; }
        if (inPlace && (!moved || over())) { tr.remove(); Q.unshift(r0); page(); tbl(); continue; }
        if (over()) tr.classList.add('tight');
        if (moved) { rest.forEach((c, i) => { if (!c.ps.length && r[i].vm !== 's' && r[i].vm !== 'c') c.vm = 'c', c.src = []; }); Q.unshift(rest); page(); tbl(); }
      }
      continue; }
    if (x.rows) {
      let tb; const tbl = () => { const t = document.createElement('table'); t.className = 'blk'; put(t, h`<colgroup>${x.w.map(w => h`<col style="width:${w}%">`)}</colgroup><thead><tr>${x.head.map(c => h`<th>${c}</th>`)}</tr></thead><tbody></tbody>`); pc.append(t); tb = t.tBodies[0]; return t; };
      let t = tbl(); if (over()) { t.remove(); page(); t = tbl(); }
      for (const r of x.rows) { const tr = document.createElement('tr'); put(tr, r.map(c => h`<td>${c}</td>`)); tb.append(tr); if (over() && tb.rows.length > 1) { tr.remove(); page(); tbl(); tb.append(tr); } else if (over()) { const pt = tb.closest('table'); tr.remove(); pt.remove(); page(); tbl(); tb.append(tr); } }
    } else { if (/class="bkdh"/.test(String(x)) && pc.children.length && bot() - (pc.lastElementChild.offsetTop + pc.lastElementChild.offsetHeight) < 110) page(); // عنوان لا يبقى وحده في آخر الصفحة
      const d = document.createElement('div'); d.className = 'blk'; put(d, x); pc.append(d); if (over() && pc.children.length > 1) { const last = pc.children[pc.children.length - 2], carry = last.querySelector?.(':scope>h3') && !last.querySelector('table') ? last : null; d.remove(); carry?.remove(); page(); if (carry) pc.append(carry); pc.append(d); } }
  }
  if (book) (book.back || []).forEach(full);
  const all = [...box.children], P = $$('.pf .pn', box); P.forEach((e, i) => { e.textContent = book ? `صفحة ${all.indexOf(e.closest('.pg')) + 1} من ${all.length}` : `صفحة ${i + 1} من ${P.length}`; });
  if (book?.tocEl) put($('ol', book.tocEl), h`${secs.map(([t, n], i) => h`<li><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${t}</b><i></i><span class="p">${n}</span></li>`)}`);
  return box;
}
async function render(box, name, portrait, onp) {
  const [h2c, js] = await Promise.all([lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), lib(CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', 'jspdf')]);
  const doc = new js.jsPDF({ orientation: portrait ? 'p' : 'l', unit: 'mm', format: 'a4', compress: true }), [W, H] = portrait ? [210, 297] : [297, 210];
  const pgs = [...box.children]; onp?.(0, pgs.length); await new Promise(r => setTimeout(r, 0));
  for (const [i, p] of pgs.entries()) { if (i) doc.addPage(); const c = await h2c(p, { scale: 2, backgroundColor: '#ffffff', logging: false }); doc.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, W, H); onp?.(i + 1, pgs.length); await new Promise(r => setTimeout(r, 0)); }
  box.innerHTML = ''; await saveBlob(name.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf', doc.output('blob'));
}
// تصدير عنصر واحد كما هو (مثل الإنفوجرافيك) إلى صفحة PDF أفقية أو صورة PNG
export async function exportNode(el, name, { fmt = 'pdf', bg = '#ffffff' } = {}) {
  const E = Array.isArray(el) ? el : [el], h2c = await lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), C = [];
  for (const x of E) C.push(await h2c(x, { scale: 2, backgroundColor: bg, logging: false }));
  if (fmt === 'image') { let c = C[0]; if (C.length > 1) { const gap = 30; c = document.createElement('canvas'); c.width = Math.max(...C.map(x => x.width)); c.height = C.reduce((a, x) => a + x.height, 0) + gap * (C.length - 1); const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); let y = 0; for (const x of C) { g.drawImage(x, 0, y); y += x.height + gap; } }
    return saveBlob(fname(name, '.png'), await new Promise(r => c.toBlob(r, 'image/png'))); }
  const js = await lib(CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', 'jspdf'), doc = new js.jsPDF({ orientation: 'l', unit: 'mm', format: 'a4', compress: true }), W = 297, H = 210;
  C.forEach((c, i) => { if (i) doc.addPage('a4', 'l'); const r = c.width / c.height; let w = W, hh = W / r; if (hh > H) { hh = H; w = H * r; } doc.setFillColor(bg); doc.rect(0, 0, W, H, 'F'); doc.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', (W - w) / 2, (H - hh) / 2, w, hh); });
  await saveBlob(fname(name, '.pdf'), doc.output('blob'));
}
// إظهار شعار سَنَد في الملفات المصدّرة (يُحفظ في المتصفح)
export const logoOn = () => { try { return localStorage.getItem('sanad-logo') !== '0'; } catch { return true; } };
export const setLogo = on => { try { localStorage.setItem('sanad-logo', on ? '1' : '0'); } catch {} };
// صيغة التصدير المطلوبة للمرة القادمة: pdf أو word أو image، يحددها زر التصدير ثم تعود pdf
let want = 'pdf'; export const exportAs = f => { want = ['word', 'image'].includes(f) ? f : 'pdf'; };
const fname = (n, ext) => n.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + ext;
/** كتاب PDF موحد: spec.book = { front, back, quotes, toc } */
export async function exportBook(spec) { const b = await layout(spec); if (spec.view) return pages(b, spec.onp); await render(b, spec.name || spec.title, spec.portrait, spec.onp); }
// استعراض الكتيب على الشاشة دون ملف: صور الصفحات فقط
async function pages(box, onp) {
  const h2c = await lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), pgs = [...box.children], out = []; onp?.(0, pgs.length);
  for (const [i, p] of pgs.entries()) { const c = await h2c(p, { scale: 1.5, backgroundColor: '#ffffff', logging: false }); out.push(c.toDataURL('image/jpeg', .85)); onp?.(i + 1, pgs.length); await new Promise(r => setTimeout(r, 0)); }
  box.innerHTML = ''; return out;
}
export async function exportPdf(spec) { const f = want; want = 'pdf'; if (f === 'word') return exportWord(spec); if (f === 'image') return exportImage(spec); const b = await layout(spec); await render(b, spec.name || spec.title, spec.portrait); }
/** الملف نفسه صورة PNG: صفحات التقرير متتابعة في صورة واحدة */
export async function exportImage(spec) {
  const box = await layout(spec), h2c = await lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), C = [];
  try { for (const p of box.children) C.push(await h2c(p, { scale: 2, backgroundColor: '#ffffff', logging: false })); } finally { box.innerHTML = ''; }
  const out = document.createElement('canvas'), gap = 24; out.width = Math.max(...C.map(c => c.width)); out.height = C.reduce((a, c) => a + c.height, 0) + gap * (C.length - 1);
  const x = out.getContext('2d'); x.fillStyle = '#e9eef0'; x.fillRect(0, 0, out.width, out.height); let y = 0; for (const c of C) { x.drawImage(c, 0, y); y += c.height + gap; }
  const blob = await new Promise(r => out.toBlob(r, 'image/png')); await saveBlob(fname(spec.name || spec.title, '.png'), blob);
}
/** الملف نفسه Word قابل للتعديل: العناوين والفقرات والجداول بالترتيب */
export async function exportWord(spec) {
  const D = await lib(CDN + 'docx@8.5.0/build/index.umd.js', 'docx'), { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, PageOrientation, TableLayoutType } = D;
  const land = !spec.portrait, CW = land ? 15438 : 10506, F = 'Arial';
  const run = (t, o = {}) => new TextRun({ text: String(t ?? ''), font: F, size: o.size || 22, bold: o.bold, color: o.color, rightToLeft: true });
  const par = (t, o = {}) => new Paragraph({ children: [run(t, o)], bidirectional: true, alignment: o.center ? AlignmentType.CENTER : undefined, spacing: { after: o.after ?? 80 } });
  const tx = x => { const d = document.createElement('div'); put(d, x); const L = d.querySelectorAll('li'); if (L.length) return [...L].map(l => '• ' + l.textContent.replace(/\s+/g, ' ').trim()).join('\n'); return d.textContent.replace(/\s+/g, ' ').trim(); };
  const table = (head, rows, w) => { const sum = w.reduce((a, b) => a + b, 0), cw = w.map(x => Math.round(CW * x / sum)); const cell = (t, j, o = {}) => new TableCell({ children: String(t).split('\n').map(l => par(l, { size: 18, bold: o.b, color: o.c, center: o.center, after: 0 })), width: { size: cw[j], type: WidthType.DXA }, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined });
    return new Table({ visuallyRightToLeft: true, width: { size: CW, type: WidthType.DXA }, columnWidths: cw, layout: TableLayoutType.FIXED, rows: [...(head ? [new TableRow({ tableHeader: true, children: head.map((t, j) => cell(t, j, { b: 1, c: 'FFFFFF', fill: '0C3B43', center: 1 })) })] : []), ...rows.map(r => new TableRow({ children: r.map((t, j) => cell(t, j)) }))] }); };
  // جزء HTML: كل جدول جدول، وكل كتلة نصية فقرة (العناوين بخط عريض)
  const walk = (el, out) => { for (const n of el.children) { if (n.tagName === 'TABLE') { const R = [...n.rows].map(r => [...r.cells].map(c => c.innerText ?? c.textContent).map(t => (t || '').trim())); const k = Math.max(...R.map(r => r.length)); if (k) out.push(table(null, R.map(r => [...r, ...Array(k - r.length).fill('')]), Array(k).fill(1)), par('')); continue; }
    const blockKids = [...n.children].some(c => /^(DIV|P|H\d|UL|OL|LI|TABLE|SECTION)$/.test(c.tagName)); if (blockKids) { walk(n, out); continue; } const t = (n.textContent || '').replace(/\s+/g, ' ').trim(); if (t) out.push(par(t, /^H\d$/.test(n.tagName) || n.tagName === 'B' ? { bold: 1, color: '0D7A60', size: 24 } : {})); } };
  const kids = [...(logoOn() ? [par('سَنَد | للدعم المدرسي', { center: 1, bold: 1, color: '0D7A60' })] : []), ...(school().name ? [par(school().name, { center: 1, size: 20 })] : []), par(spec.title, { center: 1, bold: 1, size: 30, color: '0C3B43' }), ...(spec.sub ? [par(spec.sub, { center: 1, size: 20, color: '5B6B73', after: 160 })] : [])];
  for (const x of spec.parts) { if (!x || x.br) continue; if (x.rows) { kids.push(table(x.head, x.rows.map(r => r.map(tx)), x.w || x.head.map(() => 1)), par('')); continue; } const d = document.createElement('div'); put(d, x); const before = kids.length; walk(d, kids); if (kids.length === before) { const t = d.textContent.replace(/\s+/g, ' ').trim(); if (t) kids.push(par(t)); } }
  kids.push(par(`© أ. منال محمود النمري، ${fmt(new Date())}`, { size: 16, color: '7A8A93' }));
  const doc = new Document({ creator: 'سَنَد للدعم المدرسي', title: spec.title, styles: { default: { document: { run: { font: F, rightToLeft: true } } } }, sections: [{ properties: { page: { size: land ? { orientation: PageOrientation.LANDSCAPE } : undefined, margin: { top: 700, bottom: 700, left: 700, right: 700 } } }, children: kids }] });
  await saveBlob(fname(spec.name || spec.title, '.docx'), await Packer.toBlob(doc));
}
export async function printDoc(spec) { await layout(spec); doPrint(); }
function doPrint() { document.body.classList.add('printing'); const end = () => { document.body.classList.remove('printing'); $('#paper').innerHTML = ''; }; addEventListener('afterprint', end, { once: true }); print(); }
/** أوراق جاهزة (طولية أو عرضية في الملف نفسه) بأي مقاس [العرض، الطول] بالمليمتر. two: ورقتا A5 في كل A4 */
export async function sheets(pages, name, { size = [210, 297], two, print, onPage } = {}) {
  const box = $('#paper'), [w, t] = size; await Promise.all(['800 40px Cairo', '700 20px Cairo', '600 16px Cairo', '400 16px Tajawal', '500 16px Tajawal', '700 16px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  put(box, h`${pages}`);
  if (print) { const st = document.createElement('style'); st.textContent = `@media print{@page port{size:${w}mm ${t}mm;margin:0}@page land{size:${t}mm ${w}mm;margin:0}.gp{zoom:${(w / 210 * .999).toFixed(4)}}}`; document.head.append(st); addEventListener('afterprint', () => st.remove(), { once: true }); return doPrint(); }
  const [h2c, js] = await Promise.all([lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), lib(CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', 'jspdf')]); let doc, half = null;
  const add = (W, H) => { const o = W > H ? 'l' : 'p', f = [Math.min(W, H), Math.max(W, H)]; if (doc) doc.addPage(f, o); else doc = new js.jsPDF({ orientation: o, unit: 'mm', format: f, compress: true }); };
  const N = [...box.children];
  for (const [i, p] of N.entries()) {
    onPage?.(i + 1, N.length); const v = p.classList.contains('port'), c = await h2c(p, { scale: w > 210 ? 3 : 2, backgroundColor: '#ffffff', logging: false }), img = c.toDataURL('image/jpeg', .92);
    const draw = (x, y, W, H) => { const k = Math.min(W / p.offsetWidth, H / p.offsetHeight), a = p.offsetWidth * k, b = p.offsetHeight * k; doc.addImage(img, 'JPEG', x + (W - a) / 2, y + (H - b) / 2, a, b, 'p' + i, 'FAST'); };
    if (!two) { add(v ? w : t, v ? t : w); draw(0, 0, v ? w : t, v ? t : w); continue; }
    // الطولية متجاورتان في A4 عرضية، والعرضية فوق بعضهما في A4 طولية
    const at = n => v ? draw(n ? 0 : 148.5, 0, 148.5, 210) : draw(0, n ? 148.5 : 0, 210, 148.5);
    if (half === v) { at(1); half = null; } else { add(v ? 297 : 210, v ? 210 : 297); at(0); half = v; if (N.length === 1) at(1); }
  }
  box.innerHTML = ''; await saveBlob(name.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf', doc.output('blob'));
}
export const canPrint = () => S.mode === 'hosted';
export async function certificate(c, name, print) {
  const s = school(), b = $('#paper'); await Promise.all(['800 40px Cairo', '700 20px Cairo', '400 20px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  put(b, h`<div class="cert"><div class="wm"><svg viewBox="0 0 1055 200" aria-hidden="true"><path transform="translate(0 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(84 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(168 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(252 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(336 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(420 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(504 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(588 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(672 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(756 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(840 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(924 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1008 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1092 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/></svg></div>${LOGO}<div>${s.admin || ''}<br>${s.name || ''}</div><h1>شهادة إتمام برنامج تدريبي</h1><div>تشهد منصة سَنَد للدعم المدرسي بأن المعلمة</div><div class="nm">${name}</div><div>أتمّت بنجاح البرنامج التدريبي</div><div class="tt">${c.title}</div><div>${c.hours ? 'بواقع ' + cnt(c.hours, 'ساعة تدريبية واحدة', 'ساعتين تدريبيتين', 'ساعات تدريبية', 'ساعة تدريبية') : ''}</div><div class="sgn"><div><b>مشرفة الدعم المدرسي</b>أ. منال محمود النمري<i></i></div><div><b>مديرة المدرسة</b>التوقيع والختم<i></i></div></div><div class="meta">${fmt(c.date)} — رقم الشهادة: <span class="ltr">${c.serial}</span></div></div>`);
  if (print) doPrint(); else await render(b, `شهادة ${name} - ${c.title}`); if (!print) toast('تم تجهيز الشهادة');
}

export async function thanks(a) {
  const s = school(), b = $('#paper'); await Promise.all(['800 40px Cairo', '700 20px Cairo', '400 20px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  put(b, h`<div class="cert"><div class="wm"><svg viewBox="0 0 1055 200" aria-hidden="true"><path transform="translate(0 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(84 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(168 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(252 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(336 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(420 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(504 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(588 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(672 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(756 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(840 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(924 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1008 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1092 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/></svg></div>${LOGO}<div>${s.name || ''}</div><h1>شهادة شكر وتقدير</h1><div>تُهدى إلى المعلمة المتميزة</div><div class="nm">${a.toName}</div><div class="tt">${a.title}</div><div style="max-width:800px">${a.text.slice(0, 260)}</div><div class="sgn"><div><b>مشرفة الدعم المدرسي</b>أ. منال محمود النمري<i></i></div><div><b>مديرة المدرسة</b>التوقيع والختم<i></i></div></div><div class="meta">${fmt(a.created)}</div></div>`);
  await render(b, `شكر ${a.toName}`);
}

// ───── شهادات الدورات والورش التزامنية: الحضور والشكر والتقدير ─────
// مقدمة الدورة توقّع يمينًا، ومديرة المدرسة يسارًا دائمًا، والختم في الوسط بينهما
const AR = s => String(s ?? '').replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const HN = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' });
export const hnum = s => { if (!s) return ''; const p = Object.fromEntries(HN.formatToParts(new Date(s + 'T12:00:00')).map(x => [x.type, x.value])); return AR(`${parseInt(p.day)} / ${parseInt(p.month)} / ${parseInt(p.year)}`) + 'هـ'; };
const nm = s => String(s || '').replace(/\s+/g, ' ').trim();
const bare = s => nm(s).replace(/^(أ\.|أ\s|الأستاذة\s|الأستاذ\s)\s*/, '');
const hrs = n => !n ? '' : AR(n == 1 ? 'ساعة تدريبية واحدة' : n == 2 ? 'ساعتان تدريبيتان' : n <= 10 && Number.isInteger(+n) ? `${n} ساعات تدريبية` : `${n} ساعة تدريبية`);
const dys = n => AR(n == 1 ? 'يوم واحد' : n == 2 ? 'يومان' : n <= 10 ? `${n} أيام` : `${n} يومًا`);
const CORNER = c => raw(`<svg class="cc-cr ${c}" viewBox="0 0 120 120" aria-hidden="true"><path d="M6 114V40C6 20 20 6 40 6h74" fill="none" stroke="#c9a24a" stroke-width="3"/><path d="M18 114V48c0-17 13-30 30-30h66" fill="none" stroke="#0c3b43" stroke-width="1.6"/><path d="M34 34c10-14 30-14 34 0-14-4-24 0-34 0Z M34 34c-14 10-14 30 0 34-4-14 0-24 0-34Z" fill="#c9a24a"/><circle cx="34" cy="34" r="6" fill="#0d7a60"/><circle cx="80" cy="12" r="3" fill="#c9a24a"/><circle cx="12" cy="80" r="3" fill="#c9a24a"/></svg>`);
export function certHtml(c) {
  const s = school(), att = c.kind !== 'thanks', ws = c.type !== 'course', what = ws ? 'ورشة العمل التدريبية' : 'الدورة التدريبية', pr = s.principal || c.principal || '';
  const img = (u, cls, alt) => u ? h`<img class="${cls}" src="${u}" alt="${alt}">` : '';
  const meta = [ws || c.start === c.end ? ['التاريخ', hnum(c.start)] : ['', raw(`من <b>${hnum(c.start)}</b> إلى <b>${hnum(c.end)}</b>`)], ...(ws ? [] : [['عدد الأيام', dys(c.days)]]), ...(c.hours ? [['عدد الساعات', hrs(c.hours)]] : []), ...(att ? [] : c.count ? [['عدد الحاضرات', AR(c.count)]] : []), ['رقم الشهادة', c.serial]];
  const body = att
    ? h`تُمنح هذه الشهادة إلى الأستاذة<span class="cc-nm">${nm(c.toName)}</span><span class="cc-nl"></span>وذلك لحضورها ${what} بعنوان <b class="cc-ws">«${c.title}»</b>،<br>والتي أقامتها الأستاذة ${bare(c.presenter)}، متمنين لها دوام التوفيق والنجاح.`
    : h`تتقدم إدارة ${s.name || 'المدرسة'} بخالص الشكر والتقدير إلى الأستاذة<span class="cc-nm">${bare(c.toName)}</span><span class="cc-nl"></span>وذلك لتقديمها ${what} بعنوان <b class="cc-ws">«${c.title}»</b>،<br>وإسهامها في التنمية المهنية لمنسوبات المدرسة، متمنين لها دوام التوفيق والنجاح.`;
  const sig = (side, role, sign, name) => h`<div class="cc-sg ${side}"><b>${role}</b><div class="cc-hd">${img(sign, 'cc-si', 'التوقيع')}</div><i></i><span>${name ? 'أ. ' + bare(name) : raw('&nbsp;')}</span></div>`;
  return h`<div class="ccert">${['tl', 'tr', 'bl', 'br'].map(CORNER)}<div class="cc-wm">${LOGO}</div>
  <div class="cc-gov"><b>المملكة العربية السعودية</b><br>وزارة التعليم<br>${s.admin || ''}${s.admin ? raw('<br>') : ''}${s.name || ''}</div>
  <div class="cc-br">${LOGO}<div><b>سَنَد</b><small>منصة الدعم المدرسي</small></div></div>
  <div class="cc-tt"><h1>${att ? 'شهادة حضور' : 'شهادة شكر وتقدير'}</h1><span>${att ? (ws ? 'ورشة عمل تدريبية' : 'دورة تدريبية') : ws ? 'تقديم ورشة عمل تدريبية' : 'تقديم دورة تدريبية'}</span></div>
  <div class="cc-bd">${body}</div><div class="cc-mt">${meta.map(([a, b]) => h`<span>${a ? h`${a}: <b>${b}</b>` : b}</span>`)}</div>
  ${att ? sig('r', ws ? 'مقدمة الورشة' : 'مقدمة الدورة', c.psign, c.presenter) : ''}${sig('l', 'مديرة المدرسة', c.paper ? '' : c.ssign, pr)}
  ${c.stamp && !c.paper ? h`<img class="cc-st" src="${c.stamp}" alt="ختم المدرسة">` : h`<div class="cc-ph">مكان الختم</div>`}</div>`;
}
export async function courseCert(c, print) {
  const b = $('#paper'); await Promise.all(['700 40px Ruqaa', '400 22px Amiri', '700 22px Amiri', '700 20px Cairo', '500 16px Tajawal'].map(f => document.fonts.load(f, 'شهادة سند a1')));
  put(b, certHtml(c));
  if (print) return doPrint(); await render(b, `${c.kind === 'thanks' ? 'شهادة شكر' : 'شهادة حضور'} ${nm(c.toName)} - ${c.title}`); toast('تم تجهيز الشهادة');
}
