// قوالب سَنَد للمحاضر: ملف Word بعناوين ثابتة تعبّئه المشرفة، ثم يقرؤه الموقع ويعبّئ نموذج الاجتماع للمراجعة
import { lib, saveBlob, fromHijri, iso } from './ui.js';
import { school } from './store.js';
const CDN = 'https://cdn.jsdelivr.net/npm/';
export const FORM = 'تقرير تنفيذ الأساليب الإشرافية لمقدم خدمات دعم التميز المدرسي';
// الصفوف الثابتة في القالب: [المفتاح، العنوان، تلميح، عدد الأسطر]
const ROWS = [['goals', 'الهدف من التنفيذ', 'هدف في كل سطر', 2], ['axes', 'المحاور', 'محور في كل سطر', 4], ['guides', 'الموجهات', 'موجّه في كل سطر', 3], ['recs', 'التوصيات', 'توصية في كل سطر، ويمكن إضافة: | المسؤولة | الموعد', 4], ['notes', 'ملاحظات', 'اختياري', 1]];
const INFO = [['place', 'المكان'], ['time', 'الوقت'], ['target', 'الفئة المستهدفة']];

export async function template(type, TYPES) {
  const D = await lib(CDN + 'docx@8.5.0/build/index.umd.js', 'docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ShadingType, TableLayoutType } = D;
  const F = 'Arial', run = (x, o = {}) => new TextRun({ text: String(x ?? ''), font: F, size: o.size || 24, bold: o.bold, color: o.color, rightToLeft: true });
  const par = (x, o = {}) => new Paragraph({ children: [run(x, o)], bidirectional: true, alignment: o.center ? AlignmentType.CENTER : undefined, spacing: { after: o.after ?? 80 } });
  const CW = 10306, cell = (ps, o = {}) => new TableCell({ children: [].concat(ps), width: o.w ? { size: Math.round(CW * o.w / 100), type: WidthType.DXA } : undefined, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined });
  const T = (rows, pct) => new Table({ visuallyRightToLeft: true, width: { size: CW, type: WidthType.DXA }, columnWidths: pct.map(p => Math.round(CW * p / 100)), layout: TableLayoutType.FIXED, rows });
  const head = ['اليوم', 'التاريخ', 'الموضوع', 'المنفذ'];
  const basic = T([new TableRow({ tableHeader: true, children: head.map(x => cell(par(x, { bold: true, color: 'FFFFFF', center: 1 }), { w: x === 'الموضوع' ? 40 : 20, fill: '0C3B43' })) }), new TableRow({ children: [cell(par(''), { w: 20 }), cell(par('..... / ..... / 14..... هـ', { center: 1 }), { w: 20 }), cell(par(''), { w: 40 }), cell(par(''), { w: 20 })] })], [20, 20, 40, 20]);
  const info = T(INFO.map(([, l]) => new TableRow({ children: [cell(par(l, { bold: true }), { w: 25, fill: 'E6F3EE' }), cell(par(''), { w: 75 })] })), [25, 75]);
  const mins = T(ROWS.map(([, l, hint, n]) => new TableRow({ children: [cell([par(l, { bold: true }), par(hint, { size: 18, color: '7A8A93' })], { w: 25, fill: 'E6F3EE' }), cell(Array.from({ length: n }, (_, i) => par(n > 1 && l !== 'ملاحظات' ? `${i + 1}- ` : '')), { w: 75 })] })), [25, 75]);
  const types = Object.entries(TYPES).filter(([k]) => k !== 'other').map(([k, v]) => `${k === type ? '☑' : '☐'} ${v[0]}`).join('     ');
  const sign = T([new TableRow({ children: [cell(par('اسم المشرفة التربوية', { bold: true }), { w: 30, fill: 'E6F3EE' }), cell(par(''), { w: 40 }), cell(par('التوقيع', { bold: true }), { w: 30 })] }), new TableRow({ children: [cell(par('أسماء المشاركات', { bold: true }), { w: 30, fill: 'E6F3EE' }), cell(par('وفق كشف الحضور'), { w: 40 }), cell(par('التوقيع', { bold: true }), { w: 30 })] })], [30, 40, 30]);
  const doc = new Document({ creator: 'سَنَد للدعم المدرسي', title: `قالب ${TYPES[type][0]}`, keywords: `sanad-template-v1 ${type}`, styles: { default: { document: { run: { font: F, rightToLeft: true } } } }, sections: [{ properties: { page: { margin: { top: 800, bottom: 800, left: 800, right: 800 } } }, children: [
    par('سَنَد | للدعم المدرسي', { center: 1, bold: true, color: '0D7A60' }), ...(school().name ? [par(school().name, { center: 1, size: 20 })] : []),
    par(FORM, { center: 1, bold: true, size: 30, color: '0C3B43', after: 160 }), par(types, { center: 1, after: 160 }),
    par('البيانات الأساسية:', { bold: true, color: '0D7A60' }), basic, par(''), info, par(''),
    par(`محضر ${TYPES[type][0]}:`, { bold: true, color: '0D7A60' }), mins, par(''),
    par('المشاركات', { bold: true, color: '0D7A60' }), sign, par(''), par('مديرة المدرسة: ........................................        الختم', { bold: true }),
    par('عبّئي الخانات ثم ارفعي الملف في سَنَد من «اجتماعاتي» ← «رفع محضر معبّأ». لا تغيّري عناوين الجداول حتى يقرأها الموقع بدقة.', { size: 18, color: '7A8A93' }),
  ] }] });
  await saveBlob(`قالب ${TYPES[type][0]} - سند.docx`, await Packer.toBlob(doc));
}

// ───── قراءة المحضر المعبّأ ─────
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const txt = p => [...p.getElementsByTagNameNS(W, 't')].map(t => t.textContent).join('').replace(/\u200f|\u200e/g, '').trim();
const paras = c => [...c.getElementsByTagNameNS(W, 'p')].map(txt).filter(Boolean);
const AR = s => s.replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, d => d.charCodeAt(0) - 0x6f0);
const norm = s => s.replace(/[\u064b-\u0652*]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
const empty = s => !s.replace(/[.\-…_\s\d/:هـ]|^[•·▪●]/g, '').length;
const item = s => s.replace(/^\s*(?:[•·▪●\-*–]|[\d\u0660-\u0669]{1,2}\s*[-.)]+)\s*/, '').trim();
const LABEL = [[/^(الهدف من التنفيذ|الاهداف|الهدف)/, 'goals'], [/^المحاور/, 'axes'], [/^الموجهات/, 'guides'], [/^التوصيات/, 'recs'], [/^ملاحظات/, 'notes'], [/^المكان/, 'place'], [/^الوقت/, 'time'], [/^الفئه المستهدفه/, 'target']];
const keyOf = s => LABEL.find(([r]) => r.test(norm(s)))?.[1];
export function parseDate(s) {
  const t = AR(s || ''), m = /(\d{1,2})\s*\/\s*(\d{1,2})\s*\/\s*(\d{4})/.exec(t); if (!m) return '';
  const [d, mo, y] = [+m[1], +m[2], +m[3]];
  if (y >= 1400 && y <= 1500) return fromHijri(y, mo, d) || '';
  if (y >= 2000 && y <= 2100) { const x = new Date(y, mo - 1, d); return x.getMonth() === mo - 1 ? iso(x) : ''; }
  return '';
}
const time = s => { const m = /(\d{1,2})[:.](\d{2})\s*(ص|م|صباح|مساء)?/.exec(AR(s || '')); if (!m) return ''; let H = +m[1]; if (m[3] && /م/.test(m[3]) && !/ص/.test(m[3]) && H < 12) H += 12; return `${String(H).padStart(2, '0')}:${m[2]}`; };
/** يقرأ ملف docx ويعيد بيانات الاجتماع وما لم يُقرأ */
export async function readMinutes(file, TYPES) {
  if (/\.pdf$/i.test(file.name || '') || /pdf/.test(file.type || '')) return readMinutesPdf(file, TYPES);
  const Z = await lib(CDN + 'jszip@3.10.1/dist/jszip.min.js', 'JSZip'), zip = await Z.loadAsync(await file.arrayBuffer());
  const xml = await zip.file('word/document.xml')?.async('string'); if (!xml) throw new Error('هذا الملف ليس ملف Word بصيغة docx. احفظيه بصيغة docx ثم ارفعيه.');
  const doc = new DOMParser().parseFromString(xml, 'application/xml'), core = await zip.file('docProps/core.xml')?.async('string') || '';
  const out = { goals: [], axes: [], guides: [], recs: [] }, all = paras(doc.documentElement).join('\n');
  // النوع: من قالب سَنَد، أو من العلامة بجانب اسم النوع
  const kw = /sanad-template-v1 (\w+)/.exec(core)?.[1];
  out.type = TYPES[kw] ? kw : Object.entries(TYPES).find(([, v]) => new RegExp(`[☑✓✔☒■]\\s*${v[0].replace(/[/]/g, '.')}`).test(all))?.[0] || (/حلقة نقاش/.test(all) && /[☑✓✔]\s*حلقة/.test(all) ? 'discuss' : 'meeting');
  for (const tb of doc.getElementsByTagNameNS(W, 'tbl')) {
    const R = [...tb.getElementsByTagNameNS(W, 'tr')].filter(r => r.parentNode === tb).map(r => [...r.getElementsByTagNameNS(W, 'tc')].filter(c => c.parentNode === r).map(paras));
    const hi = R.findIndex(r => r.some(c => norm(c[0] || '') === 'الموضوع'));
    if (hi >= 0 && R[hi + 1]) { const H = R[hi].map(c => norm(c[0] || '')), V = R[hi + 1].map(c => c.join(' ')); const v = k => { const i = H.indexOf(k); return i >= 0 && V[i] && !empty(V[i]) ? V[i].trim() : ''; }; out.title ||= v('الموضوع'); out.lead ||= v('المنفذ') || v('المنفذه'); out.date ||= parseDate(v('التاريخ')); continue; }
    for (const r of R) {
      if (r.length < 2) continue; const k = keyOf(r[0][0] || ''); if (!k) continue;
      const vals = r.slice(1).flat().map(s => s.trim()).filter(s => s && !empty(s) && !/^التوقيع$/.test(s));
      if (['goals', 'axes', 'guides'].includes(k)) out[k].push(...vals.map(item).filter(Boolean));
      else if (k === 'recs') out.recs.push(...vals.map(item).filter(Boolean).map(l => { const [text, resp = '', due = ''] = l.split('|').map(x => x.trim()); return { text, resp, due }; }));
      else if (k === 'time') { const [a, b] = vals.join(' ').split(/\s*(?:إلى|الى|-|–)\s*/); out.from = time(a); out.to = time(b); }
      else out[k] = vals.join('\n');
    }
  }
  const missing = [['title', 'الموضوع'], ['date', 'التاريخ'], ['goals', 'الهدف'], ['axes', 'المحاور']].filter(([k]) => !(Array.isArray(out[k]) ? out[k].length : out[k])).map(x => x[1]);
  return { m: out, missing, sanad: !!kw };
}

// ───── قراءة المحضر بعد حفظه PDF: عمود العناوين يمين الجدول (ربع العرض) وما يساره القيم ─────
async function readMinutesPdf(file, TYPES) {
  const { pdfPages, fixText } = await import('./pdf.js'), { dateOf } = await import('./forms.js'), P = await pdfPages(file);
  const glue = it => { let s = '', prev = null; for (const i of [...it].sort((a, b) => b.x - a.x)) { s += prev && prev.x - (i.x + i.w) > 5 ? ' ' + i.s : i.s; prev = i; } return fixText(s).replace(/[\u064b-\u064d](?=[\u0621-\u064a])/g, '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim(); };
  const rowsOf = items => { const R = []; for (const i of [...items].sort((a, b) => b.y - a.y)) { const r = R.find(r => Math.abs(r.y - i.y) < 4); r ? r.i.push(i) : R.push({ y: i.y, i: [i] }); } return R; };
  const HINTS = ROWS.map(r => norm(r[2]).replace(/\s/g, '')), out = { goals: [], axes: [], guides: [], recs: [] }, buf = {}, text = [], basic = [[], [], [], []];
  let key = null, inBasic = false, grace = 0;
  for (const page of P) {
    const R = (page.W || 595) - 40, Wd = R - 40, split = R - .25 * Wd, bc = [R - .2 * Wd, R - .4 * Wd, R - .8 * Wd];
    for (const r of rowsOf(page)) {
      const line = glue(r.i), n = norm(line).replace(/\s/g, ''); text.push(line);
      if (/اليوم.*التاريخ.*الموضوع/.test(n)) { inBasic = true; key = null; continue; }
      const lab = glue(r.i.filter(i => i.x + i.w / 2 > split)), k = lab && keyOf(lab);
      if (k) { inBasic = false; key = k; grace = 2; buf[k] ||= []; } else if (lab && !inBasic && !HINTS.some(h => h && norm(lab).replace(/\s/g, '').startsWith(h.slice(0, 8))) && !(grace-- > 0)) key = null;
      if (inBasic) { r.i.forEach(i => { const c = i.x + i.w / 2; basic[c > bc[0] ? 0 : c > bc[1] ? 1 : c > bc[2] ? 2 : 3].push(i); }); continue; }
      if (key) { const v = glue(r.i.filter(i => i.x + i.w / 2 <= split)); if (v) buf[key].push(v); }
    }
  }
  const B = basic.map(glue); out.date = dateOf(B[1]); if (!empty(B[2])) out.title = B[2]; if (B[3] && !empty(B[3])) out.lead = B[3];
  const lines = L => { const o = []; for (const l of L.filter(x => x && !empty(x) && !/^التوقيع$/.test(x))) { if (o.length && !/^\s*(?:[•·▪●\-*–]|[\d\u0660-\u0669]{1,2}\s*[-.)])/.test(l)) o[o.length - 1] += ' ' + l; else o.push(l); } return o.map(item).filter(Boolean); };
  for (const k of ['goals', 'axes', 'guides']) out[k] = lines(buf[k] || []);
  out.recs = lines(buf.recs || []).map(l => { const [text, resp = '', due = ''] = l.split('|').map(x => x.trim()); return { text, resp, due }; });
  if (buf.time) { const [a, b] = buf.time.join(' ').split(/\s*(?:إلى|الى|-|–)\s*/); out.from = time(a); out.to = time(b); }
  for (const k of ['place', 'target', 'notes']) if (buf[k]?.length) out[k] = buf[k].filter(x => !empty(x)).join('\n');
  const all = text.join('\n'); out.type = Object.entries(TYPES).find(([, v]) => new RegExp(`[☑✓✔☒■]\\s*${v[0].replace(/[/]/g, '.')}`).test(all))?.[0] || 'meeting';
  const missing = [['title', 'الموضوع'], ['date', 'التاريخ'], ['goals', 'الهدف'], ['axes', 'المحاور']].filter(([k]) => !(Array.isArray(out[k]) ? out[k].length : out[k])).map(x => x[1]);
  if (missing.length === 4) throw new Error('لم أجد بيانات المحضر في ملف PDF. احفظي قالب سَنَد المعبّأ PDF من Word دون تغيير عناوينه، أو ارفعيه Word.');
  return { m: out, missing, sanad: /سند/.test(norm(all).replace(/\s/g, '')) && /الهدفمنالتنفيذ/.test(norm(all).replace(/\s/g, '')) };
}
