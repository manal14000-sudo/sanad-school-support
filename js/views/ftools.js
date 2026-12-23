// الملحقات: دمج PDF وتقسيمه، وتحويل الصور والوورد إلى PDF، والكتابة والتوقيع على PDF، وحفظ توقيعي.
// كل شيء يجري داخل متصفح المعلمة نفسه: الملفات لا ترتفع إلى أي خادم، والتوقيع يبقى في جهازها.
import { h, raw, ic, head, toast, modal, lib, saveBlob, signPad, confirmBox, $, $$, cnt } from '../ui.js';
import { S } from '../store.js';
import { refresh } from './home.js';
import { pickImage, cutBox } from '../imgcut.js';
import { mayStamp, stampPng } from '../stamp.js';

const CDN = 'https://cdn.jsdelivr.net/npm/';
const PL = () => lib(CDN + 'pdf-lib@1.17.1/dist/pdf-lib.min.js', 'PDFLib');
const ZIP = () => lib(CDN + 'jszip@3.10.1/dist/jszip.min.js', 'JSZip');
export const PDFJS = async () => { const p = await lib(CDN + 'pdfjs-dist@3.11.174/build/pdf.min.js', 'pdfjsLib'); if (!p.GlobalWorkerOptions.workerSrc) p.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([`importScripts(${JSON.stringify(CDN + 'pdfjs-dist@3.11.174/build/pdf.worker.min.js')})`], { type: 'text/javascript' })); return p; };
const base = n => String(n || 'ملف').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() || 'ملف';
const pdfBlob = bytes => new Blob([bytes], { type: 'application/pdf' });
const pick = (accept, multiple) => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = !!multiple; i.onchange = () => res([...i.files]); i.oncancel = () => res([]); i.click(); });
const busy = async (msg, fn) => { toast(msg); try { return await fn(); } catch (x) { console.warn(x); toast(/encrypt/i.test(x.message || '') ? 'الملف محمي بكلمة مرور، فلا يمكن فتحه هنا.' : x.message || 'تعذر إكمال العملية', 'bad'); } };

// ───── توقيعي: يُحفظ في هذا الجهاز فقط ─────
const SK = () => `sanad-sig-${S.me?.id || 'me'}`;
export const mySig = () => { try { return localStorage.getItem(SK()); } catch { return null; } };
const setSig = v => { try { v ? localStorage.setItem(SK(), v) : localStorage.removeItem(SK()); } catch { toast('المتصفح يمنع الحفظ في هذا الجهاز', 'bad'); } };
const WARN = 'لا تستخدمي هنا التوقيع الذي تعتمدينه في البنوك والمعاملات الرسمية والمالية. الأفضل توقيع مختصر أو الأحرف الأولى من اسمك، خاصًا بأوراق المدرسة.';

// ───── قائمة ملفات قابلة للترتيب (للدمج والصور) ─────
function orderBox(title, files, intro, ok, onOk) {
  let L = [...files];
  const m = modal(title, h`<p class="lead">${intro}</p><ol class="ftl" data-l></ol><div class="acts"><button class="btn ghost" type="button" data-add>${ic('plus')}إضافة ملفات</button><button class="btn gold" type="button" data-go>${ic('down')}${ok}</button></div>`, { wide: true });
  const draw = () => { $('[data-l]', m.el).innerHTML = String(h`${L.map((f, i) => h`<li><span class="n">${i + 1}</span><b>${f.name}</b><small class="mut">${(f.size / 1024 / 1024).toFixed(2)} م.ب</small><span class="row"><button class="icb" type="button" data-up="${i}" aria-label="تحريك للأعلى" ${i ? '' : raw('disabled')}>${ic('up')}</button><button class="icb" type="button" data-dn="${i}" aria-label="تحريك للأسفل" ${i < L.length - 1 ? '' : raw('disabled')}>${ic('down')}</button><button class="icb" type="button" data-rm="${i}" aria-label="إزالة">${ic('x')}</button></span></li>`)}`); $('[data-go]', m.el).disabled = !L.length; };
  m.el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('up' in d) { const i = +d.up; [L[i - 1], L[i]] = [L[i], L[i - 1]]; draw(); } else if ('dn' in d) { const i = +d.dn; [L[i + 1], L[i]] = [L[i], L[i + 1]]; draw(); } else if ('rm' in d) { L.splice(+d.rm, 1); draw(); }
    else if ('add' in d) { L.push(...await pick(files.accept, true)); draw(); } else if ('go' in d) { b.disabled = true; await onOk(L); m.close(); } });
  draw();
}

// ───── 1) دمج PDF ─────
async function merge(L) { const { PDFDocument } = await PL(), out = await PDFDocument.create();
  for (const f of L) { const src = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: false }); (await out.copyPages(src, src.getPageIndices())).forEach(p => out.addPage(p)); }
  await saveBlob(`${base(L[0].name)} مدمج.pdf`, pdfBlob(await out.save())); toast(`دُمجت ${cnt(L.length, 'ملف واحد', 'ملفان', 'ملفات', 'ملفًا')} في ملف واحد`); }

// ───── 2) تقسيم PDF ─────
const ranges = (s, n) => { const out = []; for (const part of String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).split(/[,،\s]+/).filter(Boolean)) { const m = /^(\d+)(?:-(\d+))?$/.exec(part); if (!m) throw new Error(`لم أفهم «${part}». اكتبي مثل: 1-3، 5`); let a = +m[1], b = +(m[2] || m[1]); if (a > b) [a, b] = [b, a]; if (a < 1 || b > n) throw new Error(`الصفحات من 1 إلى ${n}`); for (let i = a; i <= b; i++) out.push(i - 1); } return out; };
async function split(f) {
  const { PDFDocument } = await PL(), src = await PDFDocument.load(await f.arrayBuffer()), n = src.getPageCount();
  const m = modal('تقسيم ملف PDF', h`<p class="lead"><b>${f.name}</b>، ${cnt(n, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')}.</p>
    <div class="ftopt"><label class="chk"><input type="radio" name="sp" value="r" checked><span><b>استخراج صفحات في ملف واحد</b><small class="mut">مثل: 1-3، 5، 8-10</small></span></label><input class="ftr" data-r dir="ltr" placeholder="1-3, 5" value="1-${Math.min(n, 2)}">
    <label class="chk"><input type="radio" name="sp" value="each"><span><b>كل صفحة ملف مستقل</b><small class="mut">تنزل في ملف مضغوط واحد</small></span></label>
    <label class="chk"><input type="radio" name="sp" value="half"><span><b>نصفين</b><small class="mut">من 1 إلى ${Math.ceil(n / 2)}، ثم الباقي</small></span></label></div>
    <div class="acts"><button class="btn gold" type="button" data-go>${ic('down')}تقسيم وتنزيل</button></div>`);
  $('[data-go]', m.el).onclick = () => busy('جارٍ التقسيم…', async () => {
    const mode = $('input[name=sp]:checked', m.el).value, make = async idx => { const o = await PDFDocument.create(); (await o.copyPages(src, idx)).forEach(p => o.addPage(p)); return o.save(); };
    if (mode === 'r') { const idx = ranges($('[data-r]', m.el).value, n); await saveBlob(`${base(f.name)} صفحات ${$('[data-r]', m.el).value.replace(/\s+/g, '')}.pdf`, pdfBlob(await make(idx))); }
    else if (mode === 'half') { const k = Math.ceil(n / 2), Z = new (await ZIP())(); Z.file(`${base(f.name)} 1.pdf`, await make([...Array(k).keys()])); if (n > k) Z.file(`${base(f.name)} 2.pdf`, await make([...Array(n - k).keys()].map(i => i + k))); await saveBlob(`${base(f.name)} نصفان.zip`, await Z.generateAsync({ type: 'blob' })); }
    else { const Z = new (await ZIP())(); for (let i = 0; i < n; i++) Z.file(`${base(f.name)} صفحة ${i + 1}.pdf`, await make([i])); await saveBlob(`${base(f.name)} صفحات.zip`, await Z.generateAsync({ type: 'blob' })); }
    m.close(); toast('جهز الملف');
  });
}

// ───── 3) الصور إلى PDF ─────
const toJpeg = f => new Promise((res, no) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); URL.revokeObjectURL(u); c.toBlob(b => b ? b.arrayBuffer().then(a => res({ a, w: c.width, h: c.height })) : no(new Error('تعذر قراءة الصورة')), 'image/jpeg', .9); }; im.onerror = () => no(new Error(`تعذر فتح الصورة ${f.name}`)); im.src = u; });
async function images(L) { const { PDFDocument } = await PL(), out = await PDFDocument.create(), A4 = [595.28, 841.89], M = 24;
  for (const f of L) { const j = await toJpeg(f), img = await out.embedJpg(j.a), land = j.w > j.h * 1.15, [W, H] = land ? [A4[1], A4[0]] : A4, k = Math.min((W - 2 * M) / j.w, (H - 2 * M) / j.h), w = j.w * k, hh = j.h * k, p = out.addPage([W, H]); p.drawImage(img, { x: (W - w) / 2, y: (H - hh) / 2, width: w, height: hh }); }
  await saveBlob(`${base(L[0].name)} صور.pdf`, pdfBlob(await out.save())); toast(`حُوّلت ${cnt(L.length, 'صورة واحدة', 'صورتان', 'صور', 'صورة')} إلى ملف PDF`); }

// ───── 4) وورد إلى PDF: يُعرض الملف في الصفحة كما هو ثم يُصوَّر صفحةً صفحة ─────
async function word(f) {
  if (!/\.docx$/i.test(f.name)) return toast('اختاري ملف وورد بصيغة docx. الملفات القديمة doc تُحفظ أولًا بصيغة docx من وورد.', 'bad');
  const dx = await import(CDN + 'docx-preview@0.3.2/+esm'), [h2c, js] = await Promise.all([lib(CDN + 'html2canvas-pro@1.5.8/dist/html2canvas-pro.min.js', 'html2canvas'), lib(CDN + 'jspdf@2.5.2/dist/jspdf.umd.min.js', 'jspdf')]);
  const box = document.createElement('div'); box.className = 'ftdocx'; document.body.append(box);
  try {
    await dx.renderAsync(await f.arrayBuffer(), box, null, { inWrapper: false, ignoreLastRenderedPageBreak: false, breakPages: true, experimental: true, useBase64URL: true });
    await document.fonts?.ready; const P = [...box.querySelectorAll('section.docx')]; if (!P.length) throw new Error('تعذر قراءة محتوى الملف');
    let doc; for (const [i, p] of P.entries()) { const c = await h2c(p, { scale: 2, backgroundColor: '#ffffff', logging: false }), w = p.offsetWidth * .75, hh = p.offsetHeight * .75; if (!i) doc = new js.jsPDF({ unit: 'pt', format: [w, hh], orientation: w > hh ? 'l' : 'p', compress: true }); else doc.addPage([w, hh], w > hh ? 'l' : 'p'); doc.addImage(c.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, w, hh); }
    await saveBlob(`${base(f.name)}.pdf`, doc.output('blob')); toast(`حُوّل الملف: ${cnt(P.length, 'صفحة واحدة', 'صفحتان', 'صفحات', 'صفحة')}`);
  } finally { box.remove(); }
}

// ───── 5) الكتابة والتوقيع على PDF ─────
// تُرسم الإضافات على طبقة شفافة فوق كل صفحة، ثم تُثبَّت فوق الصفحة الأصلية فيبقى نصها كما هو.
async function annotate(f) {
  const pdfjs = await PDFJS(), bytes = await f.arrayBuffer(), doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)), isEvalSupported: false }).promise, n = doc.numPages;
  const A = Array.from({ length: n }, () => []); let pg = 0, tool = 'text', sel = null, color = '#0c2a4a', size = 30, drag = null, pen = null; const sig = mySig(), sigImg = sig ? await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = sig; }) : null, stU = mayStamp() ? await stampPng().catch(() => null) : null, stImg = stU ? await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = stU; }) : null;
  const m = modal(`الكتابة والتوقيع: ${f.name}`, h`<div class="fte">
    <div class="ftbar"><div class="seg" data-tools>${[['text', 'نص', 'edit'], ['pen', 'قلم', 'motion'], ['sig', 'توقيعي', 'check'], ...(stImg ? [['stamp', 'ختم المدرسة', 'shield']] : []), ['move', 'تحريك', 'menu']].map(([k, t, i]) => h`<button type="button" data-t="${k}" aria-pressed="${String(k === 'text')}">${ic(i)}${t}</button>`)}</div>
      <label class="ftc">اللون<input type="color" value="#0c2a4a" data-color></label><label class="ftc">الحجم<input type="range" min="14" max="64" value="30" data-size></label>
      <span class="row"><button class="icb" type="button" data-z="-1" aria-label="تصغير المحدد">−</button><button class="icb" type="button" data-z="1" aria-label="تكبير المحدد">+</button><button class="icb" type="button" data-undo aria-label="تراجع">${ic('back')}</button><button class="icb" type="button" data-del aria-label="حذف المحدد">${ic('trash')}</button></span></div>
    <p class="mut sm" data-hint></p>
    <div class="ftst"><div class="ftpg"><canvas data-bg></canvas><canvas data-fg></canvas></div></div>
    <div class="ftnav"><button class="btn ghost mini" type="button" data-p="-1">${ic('back')}السابقة</button><span data-pn></span><button class="btn ghost mini" type="button" data-p="1">التالية${ic('go')}</button><span class="sp"></span><button class="btn gold" type="button" data-save>${ic('down')}حفظ الملف</button></div></div>`, { wide: true });
  const bg = $('[data-bg]', m.el), fg = $('[data-fg]', m.el), x = fg.getContext('2d'), hint = $('[data-hint]', m.el);
  const HINT = { text: 'انقري مكان الكتابة في الصفحة واكتبي النص.', pen: 'اكتبي أو ارسمي بإصبعك أو بالقلم أو بالفأرة.', sig: sig ? 'انقري مكان التوقيع، ثم حرّكيه أو كبّريه.' : 'لا يوجد توقيع محفوظ بعد. احفظيه من «توقيعي» في صفحة الملحقات.', move: 'اسحبي أي إضافة لتحريكها، واختاريها لتكبيرها أو حذفها.' };
  const font = s => `600 ${s}px Tajawal, Tahoma, sans-serif`;
  const box = o => { if (o.type === 'text') { x.font = font(o.size); const L = o.text.split('\n'), w = Math.max(...L.map(t => x.measureText(t).width)); return [o.x - w, o.y - o.size, w, o.size * 1.35 * L.length]; } if (o.type === 'img') return [o.x, o.y, o.w, o.h]; const xs = o.pts.map(p => p[0]), ys = o.pts.map(p => p[1]); return [Math.min(...xs) - 4, Math.min(...ys) - 4, Math.max(...xs) - Math.min(...xs) + 8, Math.max(...ys) - Math.min(...ys) + 8]; };
  const paint = (ctx, L, k = 1) => { for (const o of L) { ctx.save(); if (o.type === 'text') { ctx.font = font(o.size * k); ctx.fillStyle = o.color; ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; o.text.split('\n').forEach((t, i) => ctx.fillText(t, o.x * k, (o.y + i * o.size * 1.35) * k)); } else if (o.type === 'img') ctx.drawImage(o.img, o.x * k, o.y * k, o.w * k, o.h * k); else { ctx.strokeStyle = o.color; ctx.lineWidth = o.w * k; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); o.pts.forEach(([a, b], i) => i ? ctx.lineTo(a * k, b * k) : ctx.moveTo(a * k, b * k)); ctx.stroke(); } ctx.restore(); } };
  const draw = () => { x.clearRect(0, 0, fg.width, fg.height); paint(x, A[pg]); if (sel && A[pg].includes(sel)) { const [a, b, w, hh] = box(sel); x.save(); x.setLineDash([6, 4]); x.strokeStyle = '#c9a24a'; x.lineWidth = 2; x.strokeRect(a - 3, b - 3, w + 6, hh + 6); x.restore(); } };
  const show = async () => { const p = await doc.getPage(pg + 1), vp = p.getViewport({ scale: 1.5 }); bg.width = fg.width = vp.width; bg.height = fg.height = vp.height; const st = $('.ftst', m.el); $('.ftpg', m.el).style.width = Math.max(260, Math.min(st.clientWidth - 24, (st.clientHeight - 24) * vp.width / vp.height)) + 'px'; await p.render({ canvasContext: bg.getContext('2d'), viewport: vp }).promise; $('[data-pn]', m.el).textContent = `صفحة ${pg + 1} من ${n}`; draw(); };
  const pt = e => { const r = fg.getBoundingClientRect(); return [(e.clientX - r.left) * fg.width / r.width, (e.clientY - r.top) * fg.height / r.height]; };
  const hit = p => [...A[pg]].reverse().find(o => { const [a, b, w, hh] = box(o); return p[0] >= a - 6 && p[0] <= a + w + 6 && p[1] >= b - 6 && p[1] <= b + hh + 6; });
  const setTool = t => { tool = t; $$('[data-t]', m.el).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t))); hint.textContent = HINT[t]; fg.style.cursor = t === 'move' ? 'grab' : 'crosshair'; };
  const ask = (v = '') => new Promise(res => { const b = modal('النص', h`<textarea class="ftta" rows="3" placeholder="اكتبي النص هنا">${v}</textarea><div class="acts"><button class="btn" type="button" data-ok>${ic('check')}إضافة</button></div>`, { onClose: () => res(null) }); const ta = $('textarea', b.el); ta.focus(); $('[data-ok]', b.el).onclick = () => { const t = ta.value.trim(); res(t || null); b.close(); }; });
  fg.addEventListener('pointerdown', async e => { const p = pt(e); e.preventDefault();
    if (tool === 'pen') { pen = { type: 'path', pts: [p], color, w: Math.max(2, size / 7) }; A[pg].push(pen); fg.setPointerCapture?.(e.pointerId); return; }
    const o = hit(p); if (tool === 'move' || (o && tool !== 'text')) { sel = o || null; if (o) { drag = { o, p }; fg.setPointerCapture?.(e.pointerId); } draw(); return; }
    if (tool === 'text') { if (o?.type === 'text') { sel = o; const t = await ask(o.text); if (t) o.text = t; draw(); return; } const t = await ask(); if (!t) return; sel = { type: 'text', text: t, x: p[0], y: p[1], size, color }; A[pg].push(sel); draw(); }
    else if (tool === 'stamp' && stImg) { const w = fg.width * .18, hh = w * stImg.height / stImg.width; sel = { type: 'img', img: stImg, x: p[0] - w / 2, y: p[1] - hh / 2, w, h: hh }; A[pg].push(sel); setTool('move'); draw(); }
    else if (tool === 'sig') { if (!sigImg) return toast('احفظي توقيعك أولًا من «توقيعي»', 'bad'); const w = fg.width * .22, hh = w * sigImg.height / sigImg.width; sel = { type: 'img', img: sigImg, x: p[0] - w / 2, y: p[1] - hh / 2, w, h: hh }; A[pg].push(sel); setTool('move'); draw(); } });
  fg.addEventListener('pointermove', e => { const p = pt(e); if (pen) { const E = e.getCoalescedEvents?.(); for (const ev of E?.length ? E : [e]) pen.pts.push(pt(ev)); draw(); } else if (drag) { const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; drag.p = p; const o = drag.o; if (o.type === 'path') o.pts = o.pts.map(([a, b]) => [a + dx, b + dy]); else { o.x += dx; o.y += dy; } draw(); } });
  ['pointerup', 'pointercancel'].forEach(t => fg.addEventListener(t, () => { pen = drag = null; }));
  m.el.addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) setTool(d.t); else if (d.p) { const q = pg + +d.p; if (q >= 0 && q < n) { pg = q; sel = null; await show(); } }
    else if ('undo' in d) { A[pg].pop(); sel = null; draw(); } else if ('del' in d) { if (sel) { A[pg].splice(A[pg].indexOf(sel), 1); sel = null; draw(); } }
    else if (d.z) { if (!sel) return toast('اختاري إضافة أولًا بأداة التحريك'); const k = d.z > 0 ? 1.12 : 1 / 1.12; if (sel.type === 'text') sel.size = Math.max(8, sel.size * k); else if (sel.type === 'img') { sel.x -= sel.w * (k - 1) / 2; sel.y -= sel.h * (k - 1) / 2; sel.w *= k; sel.h *= k; } else sel.w = Math.max(1, sel.w * k); draw(); }
    else if ('save' in d) { b.disabled = true; await busy('جارٍ حفظ الملف…', async () => { await saveAnn(); m.close(); }); b.disabled = false; } });
  $('[data-color]', m.el).oninput = e => { color = e.target.value; if (sel && sel.type !== 'img') { sel.color = color; draw(); } };
  $('[data-size]', m.el).oninput = e => { size = +e.target.value; };
  async function saveAnn() { const { PDFDocument } = await PL(), out = await PDFDocument.load(bytes), P = out.getPages();
    for (let i = 0; i < n; i++) { if (!A[i].length) continue; const p = await doc.getPage(i + 1), vp = p.getViewport({ scale: 1.5 }), k = 2, c = document.createElement('canvas'); c.width = vp.width * k; c.height = vp.height * k; paint(c.getContext('2d'), A[i], k);
      const png = await out.embedPng(await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer()), pp = P[i], { width: W, height: H } = pp.getSize(), rot = (pp.getRotation().angle % 360 + 360) % 360;
      // الصفحة المدوّرة: تُدار الطبقة بعكس دورانها فتظهر معتدلة
      const at = { 0: [0, 0, W, H], 90: [W, 0, H, W], 180: [W, H, W, H], 270: [0, H, H, W] }[(rot + 360) % 360] || [0, 0, W, H];
      pp.drawImage(png, { x: at[0], y: at[1], width: at[2], height: at[3], rotate: PDFLib.degrees(rot) }); }
    await saveBlob(`${base(f.name)} موقّع.pdf`, pdfBlob(await out.save())); toast('حُفظ الملف بالإضافات'); }
  setTool(sig ? 'sig' : 'text'); await show();
}

// ───── الصفحة ─────
const TOOLS = [
  ['merge', 'دمج ملفات PDF', 'layers', '#1f6fa8', 'اجمعي عدة ملفات PDF في ملف واحد بالترتيب الذي تختارينه.'],
  ['split', 'تقسيم ملف PDF', 'grid', '#6d4bb3', 'استخرجي صفحات محددة، أو اجعلي كل صفحة ملفًا مستقلًا.'],
  ['img', 'الصور إلى PDF', 'image', '#0d7a60', 'حوّلي صور الأوراق والشواهد إلى ملف PDF واحد، صورة في كل صفحة.'],
  ['word', 'وورد إلى PDF', 'docs', '#2f6fb0', 'حوّلي ملف وورد (docx) إلى PDF جاهز للطباعة والمشاركة.'],
  ['ann', 'الكتابة والتوقيع على PDF', 'edit', '#c4660c', 'اكتبي نصًا، أو ارسمي بالقلم، أو ضعي توقيعك المحفوظ في أي صفحة.'],
  ['bg', 'إزالة خلفية صورة', 'image', '#b2434b', 'اجعلي خلفية التوقيع أو الختم أو الشعار شفافة، ثم نزّليها صورة PNG.'],
];
function page() {
  const s = mySig();
  return h`${head('الملحقات', 'أدوات سريعة لملفاتك. كل شيء يجري داخل متصفحك، فلا ترتفع ملفاتك إلى أي مكان.')}
  <div class="ftg">${TOOLS.map(([k, t, i, c, d]) => h`<button class="card hov ftt" style="--tc:${c}" data-act="ftGo" data-v="${k}"><span class="tpi">${ic(i)}</span><b>${t}</b><small class="mut">${d}</small></button>`)}</div>
  <section class="card ftsig"><header>${ic('check')}<h2>توقيعي</h2><span class="tag sp">${s ? 'محفوظ في هذا الجهاز' : 'غير محفوظ'}</span></header>
    <p class="warn">${ic('alert')}<span>${WARN}</span></p>
    <div class="ftsv">${s ? h`<img src="${s}" alt="توقيعي المحفوظ">` : h`<p class="mut">ارسمي توقيعك مرة واحدة، ثم ضعيه في أي ملف من «الكتابة والتوقيع على PDF».</p>`}</div>
    <div class="row"><button class="btn" data-act="ftSig">${ic('edit')}${s ? 'تغيير التوقيع' : 'رسم توقيعي'}</button><button class="btn ghost" data-act="ftSigUp">${ic('up')}رفع صورة توقيع</button>${s ? h`<button class="btn ghost" data-act="ftSigDel">${ic('trash')}حذف التوقيع</button>` : ''}</div>
    <p class="mut sm">يُحفظ التوقيع في هذا المتصفح على هذا الجهاز فقط، ولا يُرسل إلى المنصة. في جهاز آخر ترسمينه من جديد.</p></section>
  <p class="mut sm">تحويل الوورد يحافظ على معظم التنسيق، وقد يتغير شكل الجداول المعقدة أو الخطوط الخاصة قليلًا. راجعي الملف بعد التحويل.</p>`;
}
export const views = { ftools: { html: page } };
export const acts = {
  ftGo: async e => { const k = e.dataset.v;
    if (k === 'bg') { const f = await pickImage(); if (!f) return; const out = await cutBox(f, { title: 'إزالة خلفية صورة', intro: 'تُزال الخلفية (ورقة بيضاء أو ملونة) ويبقى الحبر أو الرسم، ثم تنزل الصورة شفافة.', ok: 'تنزيل PNG' }); if (!out) return; await saveBlob(`${base(f.name)} شفاف.png`, await (await fetch(out)).blob()); toast('نُزّلت الصورة الشفافة'); return; }
    if (k === 'merge') { const L = await pick('application/pdf,.pdf', true); if (!L.length) return; Object.assign(L, { accept: 'application/pdf,.pdf' }); orderBox('دمج ملفات PDF', L, 'رتّبي الملفات بالأسهم، ثم ادمجيها في ملف واحد.', 'دمج وتنزيل', F => busy('جارٍ الدمج…', () => merge(F))); }
    else if (k === 'img') { const L = await pick('image/*', true); if (!L.length) return; Object.assign(L, { accept: 'image/*' }); orderBox('الصور إلى PDF', L, 'رتّبي الصور بالأسهم، وكل صورة تكون في صفحة.', 'تحويل وتنزيل', F => busy('جارٍ التحويل…', () => images(F))); }
    else { const [f] = await pick(k === 'word' ? '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document' : 'application/pdf,.pdf'); if (!f) return;
      if (k === 'split') busy('جارٍ فتح الملف…', () => split(f)); else if (k === 'word') busy('جارٍ تحويل الملف…', () => word(f)); else busy('جارٍ فتح الملف…', () => annotate(f)); } },
  ftSig: async () => { if (!await confirmBox('قبل رسم توقيعك', WARN, 'فهمت، أرسم توقيعي')) return; const s = await signPad('توقيعي', 'وقّعي بتوقيع مختصر خاص بأوراق المدرسة.'); if (!s) return; setSig(s); toast('حُفظ توقيعك في هذا الجهاز'); refresh(); },
  ftSigUp: async () => { if (!await confirmBox('قبل رفع توقيعك', WARN, 'فهمت، أرفع الصورة')) return; const f = await pickImage(); if (!f) return; const s = await cutBox(f, { title: 'توقيعي من صورة', intro: 'وقّعي على ورقة وصوّريها، وهذه النتيجة بعد إزالة الخلفية.', kind: 'sign', ok: 'حفظ التوقيع' }); if (!s) return; setSig(s); toast('حُفظ توقيعك في هذا الجهاز'); refresh(); },
  ftSigDel: async () => { if (!await confirmBox('حذف التوقيع', 'سيُحذف توقيعك المحفوظ من هذا الجهاز.', 'حذف')) return; setSig(null); toast('حُذف التوقيع'); refresh(); },
};
