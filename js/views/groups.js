// مجموعات المدرسة للاجتماعات: اللجان الدائمة، ومعلمات كل مادة، ومعلمات كل صف.
// تصنّف مشرفة الدعم المعلمات مرة واحدة، فيختار من ينشئ اجتماعًا مجموعة كاملة بضغطة بدل الأسماء واحدًا واحدًا.
// يُحفظ في إعدادات المدرسة (صف groups): أسماء اللجان، ولكل معلمة مادتها وصفوفها ولجانها. لا جوال ولا هوية.
import { h, raw, ic, $, $$, put, modal, toast, cnt } from '../ui.js';
import { all, get, api, can, uid } from '../store.js';
import { SUBJECTS } from '../data.js';

export const GRADE_L = [['p1', 'الأول الابتدائي'], ['p2', 'الثاني الابتدائي'], ['p3', 'الثالث الابتدائي'], ['p4', 'الرابع الابتدائي'], ['p5', 'الخامس الابتدائي'], ['p6', 'السادس الابتدائي'], ['m1', 'الأول المتوسط'], ['m2', 'الثاني المتوسط'], ['m3', 'الثالث المتوسط']];
const GS = { p1: '١', p2: '٢', p3: '٣', p4: '٤', p5: '٥', p6: '٦', m1: '١م', m2: '٢م', m3: '٣م' };
const DEF = [{ id: 'excel', n: 'لجنة التميز' }, { id: 'achv', n: 'لجنة التحصيل العلمي' }];
const byName = (a, b) => (a.name || '').localeCompare(b.name || '', 'ar');
const clip = (x, n) => String(x || '').replace(/\s+/g, ' ').replace(/[<>{}\\]/g, '').trim().slice(0, n);
export const groupsData = () => { const g = get('settings', 'groups') || {}; return { comms: g.comms?.length ? g.comms : DEF, tags: g.tags || {} }; };
export const teachers = () => all('profiles').filter(p => p.role === 'teacher').sort(byName);
/** تصنيف المعلمة: مادتها (من تسجيلها إن لم تُصنَّف) وصفوفها ولجانها */
export const tagOf = p => { const t = groupsData().tags[p.id] || {}; return { s: t.s ?? (p.subject || ''), g: t.g || [], c: t.c || [] }; };
export const gradeTxt = k => GRADE_L.find(x => x[0] === k)?.[1] || '';

/** المجموعات الجاهزة للدعوة: [{ k, t, icon, ids }]، دون صاحب الاجتماع نفسه */
export function groupsList(me) {
  const P = all('profiles'), T = teachers(), no = id => id !== me, of = f => P.filter(f).map(p => p.id).filter(no), tg = (f) => T.filter(p => f(tagOf(p))).map(p => p.id).filter(no);
  const subs = [...new Set(T.map(p => tagOf(p).s).filter(Boolean))].sort((a, b) => (SUBJECTS.indexOf(a) + 1 || 99) - (SUBJECTS.indexOf(b) + 1 || 99));
  return [
    { k: 'sup', t: 'مشرفة الدعم', icon: 'shield', ids: of(p => p.role === 'supervisor') },
    { k: 'pri', t: 'المديرة', icon: 'school', ids: of(p => p.role === 'principal') },
    { k: 'obs', t: 'مشرف التنفيذ', icon: 'eye', ids: of(p => p.role === 'observer') },
    { k: 'all', t: 'جميع المعلمات', icon: 'users', ids: T.map(p => p.id).filter(no) },
    ...groupsData().comms.map(c => ({ k: 'c:' + c.id, t: c.n, icon: 'award', ids: tg(x => x.c.includes(c.id)), kind: 'c' })),
    ...subs.map(s => ({ k: 's:' + s, t: 'معلمات ' + s, icon: 'docs', ids: tg(x => x.s === s), kind: 's' })),
    ...GRADE_L.map(([k, n]) => ({ k: 'g:' + k, t: 'معلمات الصف ' + n, icon: 'cap', ids: tg(x => x.g.includes(k)), kind: 'g' })),
  ].filter(g => g.ids.length);
}
/** وصف المدعوين بالمجموعات التي اكتملت فيهم، ثم عدد البقية */
export function audText(ids, me) {
  const on = new Set(ids), G = groupsList(me).filter(g => g.ids.every(id => on.has(id)));
  // لا تُذكر مجموعة إن غطتها مجموعة أكبر اختيرت (مثل معلمات مادة داخل «جميع المعلمات»)
  const keep = G.filter(g => !G.some(o => o !== g && o.ids.length > g.ids.length && g.ids.every(id => o.ids.includes(id))));
  const covered = new Set(keep.flatMap(g => g.ids)), rest = ids.filter(id => !covered.has(id)).length;
  return [...keep.map(g => g.t), rest ? (keep.length ? 'و' : '') + cnt(rest, 'شخص واحد', 'شخصان', 'أشخاص', 'شخصًا') + (keep.length ? ' آخرون' : '') : ''].filter(Boolean).join('، ');
}

// ───── إدارة اللجان وتصنيف المعلمات (مشرفة الدعم) ─────
async function save(v) { if (get('settings', 'groups')) await api.patch('settings', 'groups', v); else await api.put('settings', v, 'groups'); }
function editor() {
  const D = groupsData(), T = teachers();
  const box = modal('المجموعات واللجان', h`<div data-gb></div>`, { wide: true }), root = $('[data-gb]', box.el);
  const draw = () => {
    const D2 = groupsData();
    put(root, h`
    <p class="lead">صنّفي المعلمات مرة واحدة: المادة والصفوف واللجان. بعدها تختارين في أي اجتماع «لجنة التميز» أو «معلمات الرياضيات» أو «معلمات الصف الثالث» بضغطة، فتصلهن الدعوة في تقويمهن مع تنبيه.</p>
    <section class="grpbox"><h3>${ic('award')}اللجان الدائمة</h3><form class="grpc" data-gc>${D2.comms.map(c => h`<input name="cn" data-id="${c.id}" value="${c.n}" aria-label="اسم اللجنة" maxlength="50">`)}<input name="cn" data-id="" placeholder="لجنة جديدة، مثل: لجنة النشاط" aria-label="لجنة جديدة" maxlength="50"><button class="btn ghost mini">${ic('check')}حفظ اللجان</button></form><small class="mut">لحذف لجنة امسحي اسمها ثم احفظي.</small></section>
    ${T.length ? h`<form data-gt><div class="scroll"><table class="tbl grpt"><thead><tr><th>المعلمة</th><th>المادة</th><th>الصفوف <small class="mut">(م = متوسط)</small></th>${D2.comms.map(c => h`<th>${c.n}</th>`)}</tr></thead><tbody>${T.map(p => { const t = tagOf(p); return h`<tr data-id="${p.id}"><td><b>${p.name}</b></td><td><select name="s" aria-label="مادة ${p.name}"><option value="">غير محددة</option>${[...new Set([...SUBJECTS, t.s].filter(Boolean))].map(s => h`<option ${s === t.s ? raw('selected') : ''}>${s}</option>`)}</select></td><td><span class="grpg">${GRADE_L.map(([k, n]) => h`<label title="${n}"><input type="checkbox" name="g" value="${k}" ${t.g.includes(k) ? raw('checked') : ''}><span>${GS[k]}</span></label>`)}</span></td>${D2.comms.map(c => h`<td><input type="checkbox" name="c" value="${c.id}" aria-label="${p.name} في ${c.n}" ${t.c.includes(c.id) ? raw('checked') : ''}></td>`)}</tr>`; })}</tbody></table></div>
    <div class="acts"><button class="btn">${ic('check')}حفظ التصنيف</button><button class="btn ghost" type="button" data-x>إغلاق</button></div></form>`
      : h`<p class="mut">لم تسجّل معلمات في سَنَد بعد. يظهر هنا كل حساب معلمة تعتمدينه.</p>`}`);
    $('[data-gc]', root).onsubmit = async ev => {
      ev.preventDefault(); const C = $$('input[name=cn]', ev.target).map(i => ({ id: i.dataset.id || 'c' + uid().slice(0, 6), n: clip(i.value, 50) })).filter(c => c.n);
      if (!C.length) return toast('أبقي لجنة واحدة على الأقل.', 'bad');
      const ids = new Set(C.map(c => c.id)), tags = Object.fromEntries(Object.entries(groupsData().tags).map(([k, t]) => [k, { ...t, c: (t.c || []).filter(x => ids.has(x)) }]));
      try { await save({ comms: C, tags }); toast('حُفظت اللجان'); draw(); } catch (x) { toast(x.message, 'bad'); }
    };
    const ft = $('[data-gt]', root); if (ft) ft.onsubmit = async ev => {
      ev.preventDefault(); const tags = { ...groupsData().tags };
      $$('tr[data-id]', ev.target).forEach(tr => { tags[tr.dataset.id] = { s: $('select', tr).value, g: $$('input[name=g]:checked', tr).map(i => i.value), c: $$('input[name=c]:checked', tr).map(i => i.value) }; });
      try { await save({ comms: groupsData().comms, tags }); toast('حُفظ تصنيف المعلمات'); box.close(); } catch (x) { toast(x.message, 'bad'); }
    };
  };
  draw(); return D;
}
export const acts = { grpEdit: () => { if (can('supervisor')) editor(); } };
