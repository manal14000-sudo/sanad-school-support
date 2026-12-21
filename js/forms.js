// قوالب سَنَد العامة: ملف Word فيه بيانات أساسية وجداول بعناوين ثابتة، تعبّئه المشرفة أو السكرتيرة،
// ثم يقرؤه الموقع جدولًا جدولًا ويعيد الصفوف المعبّأة لتُراجع قبل الحفظ
import { h, ic, lib, saveBlob, modal, $, $$ } from './ui.js';
import { school } from './store.js';
import { AREAS, guessArea } from './data.js';
import { parseDate } from './tpl.js';
export const AREA_HINT = 'المجال: ' + AREAS.map(a => a.name).join('، ') + '.';
/** يحوّل اسم المجال كما كُتب في الملف إلى رمزه، وإن غاب يُستنتج من النص */
export const areaOf = (s, text = '') => { const n = normA(s); const a = n && AREAS.find(a => { const m = normA(a.name); return m === n || m.includes(n) || n.includes(m.replace(/^ال/, '')) || n.split(' ')[0] === m.split(' ')[0]; }); return a ? a.id : guessArea(text, s || ''); };
const CDN = 'https://cdn.jsdelivr.net/npm/';
export const DOCX = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,application/pdf';
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
export const normA = s => String(s || '').replace(/[\u064b-\u0652*:]/g, '').replace(/[أإآ]/g, 'ا').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim();
export const AR = s => String(s || '').replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0);
const blank = s => !String(s || '').replace(/[.\-…_\s/:]|^[•·▪●]/g, '').length;
/** تاريخ بالهجري أو الميلادي: 15/3/1448 أو 1448/3/15 أو 2026-10-01 */
export const dateOf = s => { const t = AR(s).replace(/(\d)\s+(?=\d)/g, '$1').replace(/[-.]/g, '/'), m = /(\d{4})\s*\/\s*(\d{1,2})\s*\/\s*(\d{1,2})/.exec(t); let d = m ? `${m[3]}/${m[2]}/${m[1]}` : t; if (!m && !/\d{1,2}\s*\/\s*\d{1,2}\s*\/\s*\d{4}/.test(t)) { const n = t.match(/\d+/g) || []; if (n.length === 3) d = n[0].length === 4 ? `${n[2]}/${n[1]}/${n[0]}` : `${n[0]}/${n[1]}/${n[2]}`; } return parseDate(d) || parseDate(d.replace(/^\s*30\s*\//, '29/')); };
export const num = s => { const m = /-?\d+(?:[.,]\d+)?/.exec(AR(s).replace('٫', '.')); return m ? +m[0].replace(',', '.') : null; };

/**
 * spec: { key, title, file, intro, info: [label...], choices: { label, options: [...], pick } , sections: [{ title, hint, cols: [[label, width%]...], rows, land }], foot }
 */
export async function gridTemplate(spec) {
  const D = await lib(CDN + 'docx@8.5.0/build/index.umd.js', 'docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, PageOrientation, TableLayoutType } = D;
  const F = 'Arial', run = (x, o = {}) => new TextRun({ text: String(x ?? ''), font: F, size: o.size || 22, bold: o.bold, color: o.color, rightToLeft: true });
  const par = (x, o = {}) => new Paragraph({ children: [run(x, o)], bidirectional: true, alignment: o.center ? AlignmentType.CENTER : undefined, spacing: { after: o.after ?? 60 } });
  const cell = (p, o = {}) => new TableCell({ children: [].concat(p), width: o.w ? { size: Math.round(CW * o.w / 100), type: WidthType.DXA } : undefined, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined });
  const land = spec.sections.some(s => s.land), CW = land ? 15438 : 10506;
  const T = (rows, pct) => new Table({ visuallyRightToLeft: true, width: { size: CW, type: WidthType.DXA }, columnWidths: pct.map(p => Math.round(CW * p / pct.reduce((a, b) => a + b, 0))), layout: TableLayoutType.FIXED, rows });
  const kids = [par('سَنَد | للدعم المدرسي', { center: 1, bold: true, color: '0D7A60' }), ...(school().name ? [par(school().name, { center: 1, size: 20 })] : []), par(spec.title, { center: 1, bold: true, size: 30, color: '0C3B43', after: 140 })];
  if (spec.intro) kids.push(par(spec.intro, { size: 18, color: '7A8A93', after: 120 }));
  if (spec.choices) kids.push(par(`${spec.choices.label}:   ` + spec.choices.options.map(o => `${o === spec.choices.pick ? '☑' : '☐'} ${o}`).join('     '), { after: 120 }));
  if (spec.info?.length) kids.push(T(spec.info.map(l => new TableRow({ children: [cell(par(l, { bold: true }), { w: 28, fill: 'E6F3EE' }), cell(par(''), { w: 72 })] })), [28, 72]), par(''));
  for (const s of spec.sections) {
    kids.push(par(s.title, { bold: true, color: '0D7A60', size: 24 }));
    if (s.hint) kids.push(par(s.hint, { size: 18, color: '7A8A93' }));
    kids.push(T([new TableRow({ tableHeader: true, children: s.cols.map(([l, w]) => cell(par(l, { bold: true, color: 'FFFFFF', center: 1, size: 20 }), { w: w * 100 / s.cols.reduce((a, [, x]) => a + x, 0), fill: '0C3B43' })) }),
      ...Array.from({ length: s.rows || 8 }, (_, i) => new TableRow({ children: s.cols.map(([l, w], j) => cell(par(j === 0 && l === 'م' ? String(i + 1) : '', { center: j === 0, size: 20 }), { w: w * 100 / s.cols.reduce((a, [, x]) => a + x, 0) })) }))], s.cols.map(([, w]) => w)), par(''));
  }
  kids.push(par(spec.foot || 'أضيفي صفوفًا في أي جدول عند الحاجة، ولا تغيّري عناوين الجداول وأعمدتها حتى يقرأها الموقع بدقة.', { size: 18, color: '7A8A93' }));
  const doc = new Document({ creator: 'سَنَد للدعم المدرسي', title: spec.title, keywords: `sanad-template-v1 ${spec.key}`, styles: { default: { document: { run: { font: F, rightToLeft: true } } } },
    sections: [{ properties: { page: { size: land ? { orientation: PageOrientation.LANDSCAPE } : undefined, margin: { top: 700, bottom: 700, left: 700, right: 700 } } }, children: kids }] });
  await saveBlob(`${spec.file || spec.title} - سند.docx`, await Packer.toBlob(doc));
}

/** يقرأ ملف Word: المفتاح، والبيانات الأساسية، وكل جدول بعنوانه وأعمدته وصفوفه المعبّأة */
export async function readGrid(file, spec, onProg) {
  if (/\.pdf$/i.test(file.name || '') || /pdf/.test(file.type || '')) { if (!spec) throw new Error('ارفعي ملف Word بصيغة docx.'); const g = await readGridPdf(file, spec, onProg); if (!g.tables.length) throw new Error('لم أجد جداول القالب في ملف PDF. احفظي القالب المعبّأ PDF من Word دون تغيير عناوينه، أو ارفعيه Word.'); return g; }
  if (!/\.docx$/i.test(file.name || '') && file.type && !/wordprocessingml/.test(file.type)) throw new Error('ارفعي ملف Word بصيغة docx أو PDF.');
  const Z = await lib(CDN + 'jszip@3.10.1/dist/jszip.min.js', 'JSZip'); let zip;
  try { zip = await Z.loadAsync(await file.arrayBuffer()); } catch { throw new Error('تعذر فتح الملف. احفظيه في Word بصيغة docx ثم ارفعيه.'); }
  const xml = await zip.file('word/document.xml')?.async('string'); if (!xml) throw new Error('هذا الملف ليس ملف Word بصيغة docx.');
  const core = await zip.file('docProps/core.xml')?.async('string') || '', doc = new DOMParser().parseFromString(xml, 'application/xml');
  const txt = p => [...p.getElementsByTagNameNS(W, 't')].map(t => t.textContent).join('').replace(/[\u200e\u200f]/g, '').trim();
  const paras = c => [...c.getElementsByTagNameNS(W, 'p')].map(txt).filter(Boolean);
  const body = doc.getElementsByTagNameNS(W, 'body')[0], out = { key: /sanad-template-v1 ([\w-]+)/.exec(core)?.[1] || '', info: {}, tables: [], text: [] };
  let last = '';
  for (const n of body.childNodes) {
    if (n.localName === 'p') { const t = txt(n); if (t) { last = t; out.text.push(t); } continue; }
    if (n.localName !== 'tbl') continue;
    const R = [...n.childNodes].filter(r => r.localName === 'tr').map(r => [...r.childNodes].filter(c => c.localName === 'tc').map(c => paras(c).join('\n').trim()));
    if (!R.length) continue;
    // جدول بيانات أساسية: عمودان، العنوان ثم القيمة
    if (R.every(r => r.length === 2) && normA(R[0][0]) !== 'م') { R.forEach(([k, v]) => { if (k && !blank(v)) out.info[normA(k)] = v.trim(); }); continue; }
    const head = R[0].map(normA), rows = R.slice(1).map(r => r.map(x => blank(x) ? '' : x)).filter(r => r.some((x, j) => x && !(normA(head[j]) === 'م')));
    out.tables.push({ title: last, head, rows });
  }
  return out;
}
/** يحوّل صفوف جدول إلى كائنات بحسب أسماء الأعمدة: map = { key: [labels...] } */
export function pick(t, map) {
  const idx = Object.fromEntries(Object.entries(map).map(([k, L]) => [k, t.head.findIndex(h => L.some(l => h === normA(l) || h.startsWith(normA(l))))]));
  return t.rows.map(r => Object.fromEntries(Object.entries(idx).map(([k, i]) => [k, i >= 0 ? (r[i] || '').trim() : '']))).filter(o => Object.values(o).some(Boolean));
}
export const findTable = (g, ...titles) => g.tables.filter(t => titles.some(x => normA(t.title).includes(normA(x))));
export const infoOf = (g, ...labels) => { for (const l of labels) { const k = Object.keys(g.info).find(x => x.startsWith(normA(l))); if (k) return g.info[k]; } return ''; };
/** نافذة مراجعة: جدول بالصفوف المقروءة، لكل صف مربع اختيار، ثم حفظ المختار */
export function review(title, intro, head, rows, save, ok = 'حفظ') {
  const m = modal(title, h`<p class="lead">${intro}</p><div class="rvw"><table class="rvt"><thead><tr><th><input type="checkbox" data-all checked aria-label="تحديد الكل"></th>${head.map(x => h`<th>${x}</th>`)}</tr></thead><tbody>${rows.map((r, i) => h`<tr><td><input type="checkbox" data-i="${i}" checked aria-label="اختيار الصف ${i + 1}"></td>${r.cells.map(c => h`<td>${c}</td>`)}</tr>`)}</tbody></table></div><div class="err" role="alert" hidden></div><div class="acts"><button class="btn" data-ok>${ic('check')}${ok}</button><button class="btn ghost" data-x>إلغاء</button></div>`, { wide: true });
  const el = m.el, er = $('.err', el), b = $('[data-ok]', el);
  $('[data-all]', el).onchange = e => $$('[data-i]', el).forEach(x => { x.checked = e.target.checked; });
  b.onclick = async () => { const P = $$('[data-i]', el).filter(x => x.checked).map(x => rows[+x.dataset.i]); if (!P.length) { er.hidden = false; er.textContent = 'اختاري صفًا واحدًا على الأقل.'; return; } b.disabled = true; er.hidden = true; try { await save(P); m.close(); } catch (x) { console.error(x); er.hidden = false; er.textContent = x.message; } finally { b.disabled = false; } };
  return m;
}
/** يقرأ الخيار المؤشَّر في سطر الاختيارات (☑ أو ✓ أو X قبله)، أو الخيار الوحيد الباقي إن حُذف غيره */
export const checked = (g, options, label = '') => { const esc = o => o.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); for (const l of g.text.filter(t => !label || normA(t).startsWith(normA(label)))) { const hit = options.find(o => new RegExp(`[☑✓✔☒■✗✘×xX]\\s*${esc(o)}`).test(l)); if (hit) return hit; if (label) { const left = options.filter(o => l.includes(o)); if (left.length === 1 && !/☐/.test(l)) return left[0]; } } return ''; };

const lev = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; };
/** يقرأ قالب سَنَد بعد حفظه PDF: يحدد الأقسام بعناوينها، والأعمدة من صف العناوين، ثم يوزع النصوص على الخلايا */
export async function readGridPdf(file, spec, onProg) {
  const { pdfPages, fixText } = await import('./pdf.js');
  const P = await pdfPages(file, onProg), C = s => normA(s).replace(/[\s()%]/g, ''), out = { key: '', info: {}, tables: [], text: [], pdf: true };
  const secs = spec.sections.map(s => ({ ...s, t: C(s.title), heads: s.cols.map(([l]) => C(l)), w: s.cols.map(([, w]) => w) })), infoL = (spec.info || []).map(l => [l, C(l)]);
  const glue = it => { let s = '', prev = null; for (const i of [...it].sort((a, b) => b.x - a.x)) { s += prev && prev.x - (i.x + i.w) > 5 ? ' ' + i.s : i.s; prev = i; } return fixText(s).replace(/[\u064b-\u064d](?=[\u0621-\u064a])/g, '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(); };
  const clusters = it => { const G = []; for (const i of [...it].sort((a, b) => b.x - a.x)) { const g = G.at(-1); if (g && g.l - (i.x + i.w) < 8) { g.it.push(i); g.l = Math.min(g.l, i.x); } else G.push({ it: [i], l: i.x, r: i.x + i.w }); } return G.map(g => ({ ...g, s: glue(g.it), c: (g.l + g.r) / 2 })); };
  const rowsOf = items => { const R = []; for (const i of [...items].sort((a, b) => b.y - a.y)) { const r = R.find(r => Math.abs(r.y - i.y) < 4); r ? r.i.push(i) : R.push({ y: i.y, i: [i] }); } return R; };
  const like = (hd, k) => k === hd || (hd.length > 1 && k.length >= 2 && (hd.startsWith(k) || k.startsWith(hd.slice(0, Math.min(hd.length, 5)))));
  // صف العناوين: يُطابق كل عمود بأقرب مجموعة نص، ويُستنتج ما لم يُطابق من جيرانه، ثم تُحسب حدود الخلايا بنسب عرضها
  let R = 0; const header = (G, s) => { const used = new Set(), c = s.heads.map(hd => { const g = G.find(g => !used.has(g) && like(hd, C(g.s))); if (g) used.add(g); return g ? g.c : null; }); const n = c.filter(x => x != null).length; if (n < Math.max(2, Math.ceil(s.heads.length * .6)) || c[0] == null) return null;
    const u = s.w.map((w, k) => s.w.slice(0, k).reduce((x, y) => x + y, 0) + w / 2), K = c.map((x, k) => x == null ? -1 : k).filter(k => k >= 0), f = K.at(-1) > K[0] ? (c[K.at(-1)] - c[K[0]]) / (u[K.at(-1)] - u[K[0]]) : -8;
    for (let i = 0; i < c.length; i++) if (c[i] == null) { const a = K.filter(k => k < i).at(-1), b = K.find(k => k > i); c[i] = b == null ? c[a] + f * (u[i] - u[a]) : c[a] + (c[b] - c[a]) * (u[i] - u[a]) / (u[b] - u[a]); }
    // عرض الخلايا الفعلي: من حافة الجدول اليمنى (هامش الصفحة) ومراكز العناوين، وإن لم يستقم فبنسب القالب
    let w = []; c.forEach((x, i) => w.push(i ? 2 * (c[i - 1] - x) - w[i - 1] : 2 * (R - x)));
    const edge = w.every(x => x > 8) ? c.slice(0, -1).map((x, i) => x - w[i] / 2) : c.slice(0, -1).map((x, i) => x - (x - c[i + 1]) * s.w[i] / (s.w[i] + s.w[i + 1])); return { c, edge }; };
  let sec = null, cols = null, cur = null, tbl = null;
  for (const page of P) for (const r of (R = (page.W || 595) - 35.4, rowsOf(page))) {
    const G = clusters(r.i), line = G.map(g => g.s).join(' '), cl = C(line); out.text.push(line);
    const s2 = secs.find(s => cl === s.t || (cl.startsWith(s.t) && cl.length < s.t.length + 4) || (s.t.length >= 5 && Math.abs(cl.length - s.t.length) <= 2 && lev(cl, s.t) <= 2));
    if (s2) { sec = s2; cols = null; cur = null; tbl = out.tables.find(t => t.sec === s2); if (!tbl) out.tables.push(tbl = { sec: s2, title: s2.title, head: s2.cols.map(([l]) => normA(l)), rows: [] }); out.key = spec.key; continue; }
    if (sec) { const hd = header(G, sec); if (hd) { cols = hd; cur = null; continue; } }
    if (cols) {
      const col = i => { const k = cols.edge.findIndex(e => i.x + i.w > e + 1); return k < 0 ? cols.c.length - 1 : k; };
      if (G.some(g => cols.edge.some(e => g.l < e - 15 && g.r > e + 15))) { cols = null; cur = null; sec = null; }
      else { const cells = cols.c.map(() => []); r.i.forEach(i => cells[col(i)].push(i)); const v = cells.map(x => x.length ? glue(x) : '');
        if (/^\d{1,3}$/.test(AR(v[0]))) { cur = v; tbl.rows.push(cur); } else if (cur) v.forEach((x, j) => { if (x) cur[j] = cur[j] ? `${cur[j]} ${x}` : x; }); continue; }
    }
    const lab = G[0] && infoL.find(([, k]) => { const g = C(G[0].s); return g.length >= 3 && (k.startsWith(g) || g.startsWith(k.slice(0, 6))); });
    if (lab && G.length > 1) out.info[normA(lab[0])] = G.slice(1).map(g => g.s).join(' ').replace(/^[:\s]+/, '').trim();
  }
  out.tables.forEach(t => { t.rows = t.rows.map(r => r.map(x => blank(x) ? '' : x)).filter(r => r.slice(1).some(Boolean)); delete t.sec; });
  return out;
}
