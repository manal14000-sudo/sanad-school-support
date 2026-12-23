// خطة مرفوعة ملف Word: تُقرأ فقراتها وجداولها كما كتبتها صاحبتها، ثم تُكتب من جديد بخطوط كتاب الخطة وألوانه
import { h, raw, lib } from '../ui.js';
const CDN = 'https://cdn.jsdelivr.net/npm/', W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const kids = (n, name) => [...n.childNodes].filter(c => c.localName === name);
const one = (n, name) => n && [...n.childNodes].find(c => c.localName === name);
const val = (n, a = 'val') => n?.getAttributeNS(W, a) ?? n?.getAttribute('w:' + a) ?? null;
export const isDocx = f => /\.docx$/i.test(f?.name || '') || /wordprocessingml/.test(f?.type || '');

// نص الفقرة كما هو: النصوص والمسافات وفواصل الأسطر، بلا علامات الاتجاه
function runText(p) {
  let s = '';
  const walk = n => { for (const c of n.childNodes) { const k = c.localName; if (k === 't') s += c.textContent; else if (k === 'tab') s += ' '; else if (k === 'br' || k === 'cr') s += '\n'; else if (k === 'noBreakHyphen') s += '-'; else if (['r', 'hyperlink', 'smartTag', 'ins', 'sdt', 'sdtContent', 'fldSimple'].includes(k)) walk(c); } };
  walk(p); return tidy(s);
}
// مسافات زائدة يتركها Word داخل الكلمة (مثل «مجالا ت» و«ف ي») تُضم دون تغيير الكلمات
export function tidy(s) {
  return s.replace(/[\u200e\u200f\u202a-\u202e\u00a0]/g, ' ').replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n')
    .replace(/\s+([\u064b-\u0652])/g, '$1')
    .replace(/(^|[\s(«])([\u0621-\u064a]) ([\u0621-\u064a])(?=$|[\s.،:؛)»])/g, '$1$2$3')
    .replace(/([\u0621-\u064a]{2,}) ([\u0621-\u0647\u0649-\u064a])(?=$|[\s.،:؛)»(«])/g, (m, a, b) => a.endsWith(b) ? a : a + b)
    .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
    // أخطاء نسخ شائعة من ملفات PDF: «الداء» بدل «الأداء»، ورقم عشري مقلوب ملتصق بالمستوى، وقوس مقلوب بعد النقطتين
    .replace(/(^|\s)مستوى الداء(?=\s)/g, '$1مستوى الأداء')
    .replace(/(^|\s)(\d)[,،](\d{2})(?=\s*(?:متميز|متقدم|منطلق|مبتدئ|التميز|التقدم|الانطلاق|التهيئة))\s*/g, '$1$3.$2 ')
    .replace(/:\s*\)\s*([^()]+?)\s*$/, ': ($1)')
    .trim();
}
const styleOf = p => val(one(one(p, 'pPr'), 'pStyle')) || '';
const isBold = p => { const r = p.getElementsByTagNameNS(W, 'r'); if (!r.length) return false; return [...r].every(x => { const t = x.getElementsByTagNameNS(W, 't')[0]; if (!t || !t.textContent.trim()) return true; const b = x.getElementsByTagNameNS(W, 'b')[0]; return b && val(b) !== '0' && val(b) !== 'false'; }); };
const isList = p => !!p.getElementsByTagNameNS(W, 'numPr')[0] || /list|قائمة|bullet/i.test(styleOf(p));

function cellParas(tc) { // فقرات الخلية وجداولها الداخلية نصًا
  const out = [];
  for (const c of tc.childNodes) { if (c.localName === 'p') { const t = runText(c); if (t) out.push({ t, b: isBold(c), li: isList(c) }); } else if (c.localName === 'tbl') kids(c, 'tr').forEach(r => out.push({ t: kids(r, 'tc').map(x => cellParas(x).map(z => z.t).join(' ')).filter(Boolean).join(' | ') })); else if (c.localName === 'sdt') out.push(...cellParas(one(c, 'sdtContent') || c)); }
  return out;
}

function table(tbl) {
  const grid = kids(one(tbl, 'tblGrid') || tbl, 'gridCol').map(g => +val(g, 'w') || 0), sum = grid.reduce((a, b) => a + b, 0);
  const rows = [], open = {}; // open[col] = الخلية التي بدأ عندها الدمج العمودي
  for (const tr of kids(tbl, 'tr')) {
    const pr = one(tr, 'trPr'), head = !!one(pr, 'tblHeader'), row = []; let col = 0;
    for (const tc of kids(tr, 'tc')) {
      const tp = one(tc, 'tcPr'), span = +val(one(tp, 'gridSpan')) || 1, vm = one(tp, 'vMerge'), ps = cellParas(tc);
      const fill = val(one(tp, 'shd'), 'fill');
      if (vm && val(vm) !== 'restart') { const o = open[col]; if (o) { o.rs++; row.push({ skip: 1, cs: span }); col += span; continue; } }
      const cell = { ps, cs: span, rs: 1, sh: fill && !/^(auto|FFFFFF)$/i.test(fill) }; row.push(cell);
      for (let k = 0; k < span; k++) delete open[col + k];
      if (vm) open[col] = cell; col += span;
    }
    rows.push({ head, c: row });
  }
  // الصفوف الأولى المتتالية التي كلها عريضة أو مظللة تُعد عناوين، إن لم يحددها الملف
  if (!rows.some(r => r.head)) for (const r of rows) { const C = r.c.filter(c => !c.skip); if (C.length && C.every(c => c.sh || (c.ps.length && c.ps.every(p => p.b)))) r.head = true; else break; }
  // جدول Word بلا اتجاه من اليمين: أول خلية فيه هي اليسرى، فتُعكس الخلايا حتى يبقى الترتيب كما يظهر في الملف
  const rtl = !!one(one(tbl, 'tblPr'), 'bidiVisual'), w = sum ? grid.map(g => +(g * 100 / sum).toFixed(2)) : [];
  if (!rtl) { rows.forEach(r => r.c.reverse()); w.reverse(); }
  return { w, rows: rows.filter(r => r.c.some(c => c.skip || c.ps.length)) };
}

/** يقرأ ملف Word ويعيد كتلًا مرتبة: عنوان أو فقرة أو قائمة أو جدول */
export async function docBlocks(buf) {
  const Z = await lib(CDN + 'jszip@3.10.1/dist/jszip.min.js', 'JSZip'), zip = await Z.loadAsync(buf);
  const xml = await zip.file('word/document.xml')?.async('string'); if (!xml) throw new Error('هذا الملف ليس ملف Word بصيغة docx.');
  const body = new DOMParser().parseFromString(xml, 'application/xml').getElementsByTagNameNS(W, 'body')[0], out = [];
  const add = n => {
    if (n.localName === 'p') { const t = runText(n); if (!t) return; const st = styleOf(n); out.push(/heading|title|عنوان/i.test(st) || (isBold(n) && t.length < 140 && !isList(n)) ? { h: t } : isList(n) ? { li: t } : { p: t }); }
    else if (n.localName === 'tbl') out.push({ tbl: table(n) });
    else if (n.localName === 'sdt') kids(one(n, 'sdtContent') || n, 'p').concat(kids(one(n, 'sdtContent') || n, 'tbl')).forEach(add);
  };
  for (const n of body.childNodes) add(n);
  return out;
}

const cellHtml = c => h`${c.ps.map(p => h`<p class="${p.li ? 'li' : ''}${p.b ? ' b' : ''}">${p.t.split('\n').map((l, i) => h`${i ? raw('<br>') : ''}${l}`)}</p>`)}`;
/** كتل الملف أجزاءً لكتاب الخطة: جداول بنفس تصميم جداول الكتاب، تنقسم بين الصفحات صفًا صفًا وتتكرر عناوينها */
export function docParts(B) {
  const parts = []; let list = [];
  const flush = () => { if (list.length) { parts.push(h`<ul class="bkdl">${list.map(t => h`<li>${t}</li>`)}</ul>`); list = []; } };
  for (const b of B) {
    if (b.li) { list.push(b.li); continue; } flush();
    if (b.h) parts.push(h`<h4 class="bkdh">${b.h}</h4>`);
    else if (b.p) parts.push(h`<p class="bkdp">${b.p}</p>`);
    else if (b.tbl) {
      const { w, rows } = b.tbl, n = w.length || Math.max(...rows.map(r => r.c.reduce((a, c) => a + (c.cs || 1), 0)));
      const ws = w.length ? w : Array(n).fill(+(100 / n).toFixed(2));
      // الدمج العمودي يصير خلايا متصلة بلا حد بينها، فينقسم الجدول بين الصفحات بأمان ويتكرر نص الخلية أعلى الصفحة الجديدة
      const H = rows.filter(r => r.head), body = rows.filter(r => !r.head); if (!body.length && !H.length) continue;
      const mkH = r => r.c.filter(c => !c.skip).map(c => ({ ps: c.ps.map(p => cellHtml({ ps: [p] })), cs: c.cs }));
      const live = [], R = body.map(r => { let col = 0; const out = []; for (const c of r.c) {
        if (c.skip) { const o = live.find(l => l.col === col && l.left > 0); out.push({ ps: [], cs: c.cs, vm: 'c', src: o?.src || [], last: o ? --o.left === 0 : true }); col += c.cs || 1; continue; }
        const ps = c.ps.map(p => cellHtml({ ps: [p] })); if (c.rs > 1) live.push({ col, src: ps, left: c.rs - 1 }); out.push({ ps, cs: c.cs, vm: c.rs > 1 ? 's' : '' }); col += c.cs || 1; } return out; });
      parts.push({ doc: 1, w: ws, head: H.map(mkH), rows: R });
    }
  }
  flush(); return parts;
}
