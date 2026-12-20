// قراءة تقارير PDF (pdf.js) وإنشاء ملفات PDF عربية
import { CANON, DOMAINS, STANDARDS, guessArea } from './data.js';
import { lib, raw, h, put, saveBlob, fmt, hij, LOGO, $, $$, toast, cnt } from './ui.js';
import { school, S } from './store.js';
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

async function lines(file, onProg) {
  const pdfjs = await lib(CDN + 'pdfjs-dist@3.11.174/build/pdf.min.js', 'pdfjsLib');
  if (!pdfjs.GlobalWorkerOptions.workerSrc) { const t = await (await fetchLib(CDN + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js')); pdfjs.GlobalWorkerOptions.workerSrc = t; }
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, out = [];
  for (let n = 1; n <= doc.numPages; n++) {
    onProg?.(`قراءة الصفحة ${n} من ${doc.numPages}`); const c = await (await doc.getPage(n)).getTextContent();
    out.push(c.items.filter(i => i.str.trim()).map(i => ({ s: i.str.normalize('NFKC'), x: i.transform[4], y: i.transform[5], w: i.width })));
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
function mk(text, score, code, domain, standard, note = '') {
  const b = bag(text), same = CF.find(c => c.bag === b), m = same ? { s: 1, ...same } : best(text), sure = !!same, c = code || (m.s >= .82 ? m.code : '');
  const t = sure ? m.text : words(text), d = domain || DOMAINS[c?.[0]] || '', s = standard || STANDARDS[c?.slice(0, 3)] || '';
  return { code: c, domain: d, standard: s, area: guessArea(t, d), text: t, score, note: words(note), check: !sure && unknown(words(text)) > 0 };
}
export async function readReport(file, onProg) {
  const pages = await lines(file, onProg), rows = []; let overall = null; const domains = {};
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
export async function readText(file, onProg) { const p = await lines(file, onProg); return p.flatMap(i => rowsOf(i).map(r => join(r.i))).filter(t => t.length > 6); }
export function parsePaste(t) { // لصق من Excel: مؤشر ثم درجة (بأي ترتيب للأعمدة)
  return t.split('\n').map(l => l.split(/\t|\|/).map(c => c.trim()).filter(Boolean)).filter(c => c.length).map(c => {
    const si = c.findLastIndex(x => /^\d{1,3}([.,]\d+)?\s*%?$/.test(x)); if (si < 0) return null; const score = parseFloat(c[si].replace(',', '.')); if (score > 100) return null;
    const rest = c.filter((x, i) => i !== si && !/^(التميز|التقدم|الانطلاق|التهيئة)$/.test(x)), D = rest.find(x => Object.values(DOMAINS).includes(x)), code = rest.find(x => /^\d-\d-\d-\d+$/.test(x)), text = rest.filter(x => x !== D && x !== code).sort((a, b) => b.length - a.length)[0];
    return text ? { ...mk(text, score, code, D), text, check: false } : null;
  }).filter(Boolean);
}

// ───── إنشاء PDF ─────
const signs = list => h`<div class="sg blk">${list.map(([a, b]) => h`<div><b>${a}</b>${b || raw('&nbsp;')}<br><small>التوقيع: ........................</small></div>`)}</div>`;
export const SIGN = () => signs([['مشرفة الدعم المدرسي', school().supervisor || 'أ. منال محمود النمري'], ['الختم', ''], ['مديرة المدرسة', school().principal]]);
async function layout({ title, sub, parts, portrait }) {
  const box = $('#paper'); box.innerHTML = ''; await Promise.all(['800 20px Cairo', '700 16px Cairo', '400 16px Tajawal', '500 16px Tajawal', '700 16px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  const H = portrait ? 1123 : 794; let pc;
  const page = () => { const p = document.createElement('div'); p.className = 'pg' + (portrait ? ' port' : ''); put(p, h`<div class="ph"><div><b>${title}</b><small>${sub || ''}</small></div><div class="br">${LOGO}<div><b>سَنَد | للدعم المدرسي</b><small>${school().name || ''}</small></div></div></div><div class="pc"></div><div class="pf"><span>© أ. منال محمود النمري</span><span>${fmt(new Date())} — ${hij(new Date())}</span><span class="pn"></span></div>`); box.append(p); pc = $('.pc', p); };
  const over = () => pc.offsetTop + pc.offsetHeight > H - 50; page();
  for (const x of parts) {
    if (x.rows) {
      let tb; const tbl = () => { const t = document.createElement('table'); t.className = 'blk'; put(t, h`<colgroup>${x.w.map(w => h`<col style="width:${w}%">`)}</colgroup><thead><tr>${x.head.map(c => h`<th>${c}</th>`)}</tr></thead><tbody></tbody>`); pc.append(t); tb = t.tBodies[0]; return t; };
      let t = tbl(); if (over()) { t.remove(); page(); t = tbl(); }
      for (const r of x.rows) { const tr = document.createElement('tr'); put(tr, r.map(c => h`<td>${c}</td>`)); tb.append(tr); if (over() && tb.rows.length > 1) { tr.remove(); page(); tbl(); tb.append(tr); } else if (over()) { const pt = tb.closest('table'); tr.remove(); pt.remove(); page(); tbl(); tb.append(tr); } }
    } else { const d = document.createElement('div'); d.className = 'blk'; put(d, x); pc.append(d); if (over() && pc.children.length > 1) { const last = pc.children[pc.children.length - 2], carry = last.querySelector?.(':scope>h3') && !last.querySelector('table') ? last : null; d.remove(); carry?.remove(); page(); if (carry) pc.append(carry); pc.append(d); } }
  }
  const P = $$('.pn', box); P.forEach((e, i) => { e.textContent = `صفحة ${i + 1} من ${P.length}`; }); return box;
}
async function render(box, name, portrait) {
  const [h2c, js] = await Promise.all([lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), lib(CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', 'jspdf')]);
  const doc = new js.jsPDF({ orientation: portrait ? 'p' : 'l', unit: 'mm', format: 'a4', compress: true }), [W, H] = portrait ? [210, 297] : [297, 210];
  for (const [i, p] of [...box.children].entries()) { if (i) doc.addPage(); const c = await h2c(p, { scale: 2, backgroundColor: '#ffffff', logging: false }); doc.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, W, H); }
  box.innerHTML = ''; await saveBlob(name.replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + '.pdf', doc.output('blob'));
}
export async function exportPdf(spec) { const b = await layout(spec); await render(b, spec.name || spec.title, spec.portrait); }
export async function printDoc(spec) { await layout(spec); doPrint(); }
function doPrint() { document.body.classList.add('printing'); const end = () => { document.body.classList.remove('printing'); $('#paper').innerHTML = ''; }; addEventListener('afterprint', end, { once: true }); print(); }
export const canPrint = () => S.mode === 'hosted';
export async function certificate(c, name, print) {
  const s = school(), b = $('#paper'); await Promise.all(['800 40px Cairo', '700 20px Cairo', '400 20px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  put(b, h`<div class="cert"><div class="wm"><svg viewBox="0 0 1055 200" aria-hidden="true"><path transform="translate(0 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(84 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(168 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(252 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(336 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(420 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(504 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(588 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(672 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(756 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(840 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(924 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1008 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1092 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/></svg></div>${LOGO}<div>${s.admin || ''}<br>${s.name || ''}</div><h1>شهادة إتمام برنامج تدريبي</h1><div>تشهد منصة سَنَد للدعم المدرسي بأن المعلمة</div><div class="nm">${name}</div><div>أتمّت بنجاح البرنامج التدريبي</div><div class="tt">${c.title}</div><div>${c.hours ? 'بواقع ' + cnt(c.hours, 'ساعة تدريبية واحدة', 'ساعتين تدريبيتين', 'ساعات تدريبية', 'ساعة تدريبية') : ''}</div><div class="sgn"><div><b>مشرفة الدعم المدرسي</b>أ. منال محمود النمري<i></i></div><div><b>مديرة المدرسة</b>التوقيع والختم<i></i></div></div><div class="meta">${fmt(c.date)} الموافق ${hij(c.date)} — رقم الشهادة: <span class="ltr">${c.serial}</span></div></div>`);
  if (print) doPrint(); else await render(b, `شهادة ${name} - ${c.title}`); if (!print) toast('تم تجهيز الشهادة');
}

export async function thanks(a) {
  const s = school(), b = $('#paper'); await Promise.all(['800 40px Cairo', '700 20px Cairo', '400 20px Tajawal'].map(f => document.fonts.load(f, 'سند a1')));
  put(b, h`<div class="cert"><div class="wm"><svg viewBox="0 0 1055 200" aria-hidden="true"><path transform="translate(0 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(84 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(168 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(252 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(336 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(420 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(504 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(588 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(672 214) rotate(-16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(756 214) rotate(16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(840 214) rotate(-16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/><path transform="translate(924 214) rotate(16) scale(2.6)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1008 214) rotate(-16) scale(3.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#0d7a60" fill-opacity=".08"/><path transform="translate(1092 214) rotate(16) scale(4.1)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#c9a24a" fill-opacity=".08"/></svg></div>${LOGO}<div>${s.name || ''}</div><h1>شهادة شكر وتقدير</h1><div>تُهدى إلى المعلمة المتميزة</div><div class="nm">${a.toName}</div><div class="tt">${a.title}</div><div style="max-width:800px">${a.text.slice(0, 260)}</div><div class="sgn"><div><b>مشرفة الدعم المدرسي</b>أ. منال محمود النمري<i></i></div><div><b>مديرة المدرسة</b>التوقيع والختم<i></i></div></div><div class="meta">${fmt(a.created)} الموافق ${hij(a.created)}</div></div>`);
  await render(b, `شكر ${a.toName}`);
}
