// كشف أسماء المعلمات: أسماء المدرسة كلها، سجّلن في سَنَد أو لم يسجّلن، لتحضير الاجتماعات وبيان الحضور.
// يُحفظ في إعدادات المدرسة (صف roster) بالاسم والتخصص والصفة فقط، ولا يحمل جوالًا ولا هوية.
import { h, raw, ic, $, $$, modal, toast, lib, saveBlob, formBox, cnt } from '../ui.js';
import { all, get, api, school, uid } from '../store.js';
import { gridTemplate, readGrid, pick, review, normA, DOCX } from '../forms.js';

const CDN = 'https://cdn.jsdelivr.net/npm/';
const COLS = { n: ['الاسم', 'اسم المعلمة', 'الاسم الثلاثي'], s: ['التخصص', 'المادة'], r: ['الصفة', 'العمل الحالي', 'الوظيفة'] };
export const ROSTER_SPEC = { key: 'roster', title: 'كشف أسماء المعلمات', file: 'قالب كشف أسماء المعلمات', intro: 'اكتبي كل معلمة في صف: اسمها الثلاثي، وتخصصها، وصفتها مثل معلمة أو وكيلة أو رائدة نشاط. لا تكتبي أرقام الجوالات أو الهويات.', sections: [{ title: 'أسماء المعلمات', cols: [['م', 6], ['الاسم', 44], ['التخصص', 25], ['الصفة', 25]], rows: 30 }] };
const ACCEPT = DOCX + ',.xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv';
const clip = (x, n) => String(x || '').replace(/\s+/g, ' ').replace(/[<>{}\\]/g, '').trim().slice(0, n);
const nid = () => 'r-' + uid().slice(0, 10);

/** أسماء الكشف: [{ id, n, s, r }] */
export const roster = () => (get('settings', 'roster')?.list || []).filter(x => x?.id && x.n);
export const rosterById = id => roster().find(x => x.id === id);
export const rTitle = x => x.s || x.r || '';
export const isTeacher = x => !x.r || /معلم/.test(normA(x.r));
/** أسماء الكشف التي لم تسجّل صاحبتها في سَنَد بعد (تُطابق بالاسم) */
export const unregistered = () => { const P = new Set(all('profiles').map(p => normA(p.name))); return roster().filter(x => !P.has(normA(x.n))); };

async function saveList(list) {
  const L = list.map(x => ({ id: x.id || nid(), n: clip(x.n, 60), s: clip(x.s, 40), r: clip(x.r, 40) })).filter(x => x.n);
  if (L.length > 300) throw new Error('الكشف يتسع لـ 300 اسم.');
  if (get('settings', 'roster')) await api.patch('settings', 'roster', { list: L }); else await api.put('settings', { list: L }, 'roster');
  return L;
}

// قراءة Excel أو CSV: أول صف فيه «الاسم» هو صف العناوين
async function readSheet(file) {
  const X = await lib(CDN + 'xlsx@0.18.5/dist/xlsx.full.min.js', 'XLSX');
  let wb; try { wb = X.read(await file.arrayBuffer(), { type: 'array' }); } catch { throw new Error('تعذر فتح ملف Excel. احفظيه بصيغة xlsx ثم ارفعيه.'); }
  for (const name of wb.SheetNames) {
    const R = X.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '' }).map(r => r.map(c => String(c ?? '').trim()));
    const i = R.findIndex(r => r.some(c => COLS.n.some(l => normA(c).startsWith(normA(l)))));
    if (i >= 0) return pick({ head: R[i].map(normA), rows: R.slice(i + 1) }, COLS);
  }
  throw new Error('لم أجد عمود «الاسم» في الملف. استخدمي قالب الكشف أو أضيفي صف عناوين فيه الاسم والتخصص والصفة.');
}

export async function rosterTemplate(kind) {
  if (kind !== 'x') return gridTemplate(ROSTER_SPEC);
  const X = await lib(CDN + 'xlsx@0.18.5/dist/xlsx.full.min.js', 'XLSX');
  const ws = X.utils.aoa_to_sheet([['م', 'الاسم', 'التخصص', 'الصفة'], ...Array.from({ length: 30 }, (_, i) => [i + 1, '', '', ''])]);
  ws['!cols'] = [{ wch: 5 }, { wch: 34 }, { wch: 20 }, { wch: 20 }]; ws['!views'] = [{ RTL: true }];
  const wb = X.utils.book_new(); wb.Workbook = { Views: [{ RTL: true }] }; X.utils.book_append_sheet(wb, ws, 'كشف المعلمات');
  await saveBlob(`${ROSTER_SPEC.file} - سند.xlsx`, new Blob([X.write(wb, { bookType: 'xlsx', type: 'array' })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

export const rosterUp = done => formBox('رفع كشف أسماء المعلمات', [{ k: 'f', label: 'الكشف المعبّأ (Word أو Excel أو PDF)', type: 'file', accept: ACCEPT, req: 1 }], async (v, say) => {
  say('جارٍ قراءة الملف…'); const f = v.f[0];
  let rows;
  if (/\.(xlsx|xls|csv)$/i.test(f.name || '') || /sheet|excel|csv/.test(f.type || '')) rows = await readSheet(f);
  else { const g = await readGrid(f, ROSTER_SPEC, say); rows = g.tables.flatMap(t => pick(t, COLS)); }
  const cur = roster(), byName = new Map(cur.map(x => [normA(x.n), x])), seen = new Set(), R = [];
  for (const r of rows) {
    const n = clip(r.n, 60), k = normA(n); if (!n || n.length < 3 || seen.has(k) || /^\d+$/.test(n)) continue; seen.add(k);
    const old = byName.get(k), s = clip(r.s, 40) || old?.s || '', ro = clip(r.r, 40) || old?.r || '';
    if (old && old.s === s && old.r === ro) continue;
    R.push({ n, s, r: ro, old, cells: [n, s || '—', ro || '—', old ? 'تحديث' : 'جديدة'] });
  }
  if (!R.length) throw new Error(rows.length ? 'كل الأسماء في الملف موجودة في الكشف بالبيانات نفسها.' : 'لم أجد أسماء في الملف. عبّئي عمود «الاسم» في القالب ثم ارفعيه.');
  setTimeout(() => review('مراجعة أسماء الكشف', `قرأت ${cnt(R.length, 'اسمًا واحدًا', 'اسمين', 'أسماء', 'اسمًا')}. أزيلي التحديد عن أي اسم لا تريدينه، ثم احفظي. الأسماء الموجودة في الكشف تبقى كما هي.`, ['الاسم', 'التخصص', 'الصفة', 'الحالة'], R, async P => {
    const L = roster().map(x => ({ ...x })), idx = new Map(L.map((x, i) => [normA(x.n), i]));
    for (const p of P) { const i = idx.get(normA(p.n)); if (i != null) Object.assign(L[i], { s: p.s, r: p.r }); else { idx.set(normA(p.n), L.length); L.push({ id: nid(), n: p.n, s: p.s, r: p.r }); } }
    const out = await saveList(L); toast(`حُفظ الكشف: ${cnt(out.length, 'اسم واحد', 'اسمان', 'أسماء', 'اسمًا')}`); done?.();
  }, 'حفظ في الكشف'), 0);
}, { ok: 'قراءة الملف', intro: 'تقرأ المنصة الأسماء وتعرضها عليك للمراجعة قبل الحفظ. يصلح قالب سَنَد بصيغة Word أو Excel، أو أي جدول Excel فيه عمود «الاسم».' });

// عرض الكشف وتعديله: الاسم والتخصص والصفة، وإضافة اسم وحذفه
export function rosterEdit(done) {
  const P = new Set(all('profiles').map(p => normA(p.name)));
  const line = (x = {}) => h`<div class="rsr" data-row="${x.id || ''}"><input name="n" value="${x.n || ''}" maxlength="60" placeholder="الاسم الثلاثي" aria-label="الاسم"><input name="s" value="${x.s || ''}" maxlength="40" placeholder="التخصص" aria-label="التخصص"><input name="r" value="${x.r || ''}" maxlength="40" placeholder="الصفة" aria-label="الصفة">${x.n && P.has(normA(x.n)) ? h`<span class="tag g" title="لها حساب في سَنَد">${ic('check')}مسجّلة</span>` : h`<span></span>`}<button type="button" class="icb" data-del aria-label="حذف الاسم">${ic('trash')}</button></div>`;
  const L = roster();
  const b = modal('كشف أسماء المعلمات', h`<p class="lead">${L.length ? `في الكشف ${cnt(L.length, 'اسم واحد', 'اسمان', 'أسماء', 'اسمًا')}. تظهر هذه الأسماء في «قائمة المدعوات» وبيان الحضور، حتى من لم تسجّل في سَنَد.` : 'الكشف فارغ. أضيفي الأسماء هنا، أو نزّلي القالب من صفحة القوالب وارفعيه.'}</p>
    <p class="mut sm">${ic('lock')} الاسم والتخصص والصفة فقط، دون جوالات أو هويات. يراه أعضاء المدرسة في سَنَد.</p>
    <form class="rsf" data-r><div class="rsr rsh"><b>الاسم</b><b>التخصص</b><b>الصفة</b><span></span><span></span></div><div data-list>${L.map(line)}</div>
    <div class="row"><button type="button" class="btn ghost mini" data-add>${ic('plus')}إضافة اسم</button><button type="button" class="btn ghost mini" data-up>${ic('up')}رفع كشف</button></div>
    <div class="err" role="alert" hidden></div><div class="acts"><button class="btn">حفظ الكشف</button><button class="btn ghost" type="button" data-x>إلغاء</button></div></form>`, { wide: true });
  const el = b.el, list = $('[data-list]', el), er = $('.err', el);
  el.addEventListener('click', e => {
    if (e.target.closest('[data-add]')) { list.insertAdjacentHTML('beforeend', String(line())); $$('[data-row]', list).pop().querySelector('input').focus(); }
    else if (e.target.closest('[data-del]')) e.target.closest('[data-row]').remove();
    else if (e.target.closest('[data-up]')) { b.close(); rosterUp(done); }
  });
  $('[data-r]', el).onsubmit = async e => {
    e.preventDefault(); er.hidden = true;
    const rows = $$('[data-row]', list).map(r => ({ id: r.dataset.row, n: r.querySelector('[name=n]').value, s: r.querySelector('[name=s]').value, r: r.querySelector('[name=r]').value })).filter(x => clip(x.n, 60));
    const dup = rows.map(x => normA(x.n)).find((k, i, a) => a.indexOf(k) !== i);
    if (dup) { er.hidden = false; er.textContent = 'في الكشف اسم مكرر. احذفي أحد التكرارين ثم احفظي.'; return; }
    const sb = $('.acts .btn', el); sb.disabled = true;
    try { const out = await saveList(rows); b.close(); toast(`حُفظ الكشف: ${cnt(out.length, 'اسم واحد', 'اسمان', 'أسماء', 'اسمًا')}`); done?.(); }
    catch (x) { er.hidden = false; er.textContent = x.message; } finally { sb.disabled = false; }
  };
}
