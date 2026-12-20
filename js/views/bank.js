// بنك الإجراءات: يجمع تلقائيًا ما تكتبه مشرفات الدعم من إجراءات إضافية، لتستفيد منه بقية المشرفات في خططهن
import { h, raw, ic, tag, btn, empty, head, formBox, confirmBox, toast, cnt } from '../ui.js';
import { all, get, can, S, api, uid, mine } from '../store.js';
import { AREAS, PLAN, areaName, areaRank } from '../data.js';
import { refresh } from './home.js';
const KIND = { weak: ['لنقاط الضعف', 'o'], strong: ['لنقاط القوة', 'g'], any: ['عام', ''] };
const ui = { a: '', k: '', q: '' };
export const norm = s => (s || '').replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\u0600-\u06ffA-Za-z0-9]+/g, ' ').trim().toLowerCase();
const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const c of s) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 2654435761); b = Math.imul(b ^ n, 1597334677); } return 'bk' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
// يُحفظ نص الإجراء وحقوله فقط: لا اسم المدرسة ولا درجاتها
export async function collect(L, type) {
  let n = 0; for (const i of L) { const text = (i.action || '').trim(), key = norm(text), id = hash(key); if (key.length < 6 || get('bank', id)) continue; try { await api.put('bank', { text, kind: i.kind || 'any', area: i.area || 'oth', indicator: i.indicator || '', type: type || '', resp: i.resp || '', evidence: i.evidence || '', measure: i.measure || '', impact: i.impact || '', uses: 0 }, id); n++; } catch (e) { if (!/duplicate|unique/i.test(e.message)) throw e; } }
  return n;
}
// ما يناسب مؤشرًا بعينه: المرتبط بالمؤشر نفسه أولًا، ثم بقية إجراءات مجاله
export const matches = p => {
  const have = new Set(p.sugs.map(s => norm(s.action))), k = p.weak ? 'weak' : 'strong', ind = norm(p.row.text), by = (a, b) => (b.uses || 0) - (a.uses || 0);
  const L = all('bank').filter(b => b.area === p.row.area && (b.kind === k || b.kind === 'any') && !have.has(norm(b.text))), same = b => norm(b.indicator) === ind;
  return { same: L.filter(same).sort(by), rest: L.filter(b => !same(b)).sort(by).slice(0, 12) };
};
const card = b => h`<article class="it"><b style="font-size:18px">${b.text}</b><div class="row">${tag(...(KIND[b.kind] || KIND.any))}${tag(areaName(b.area), 'b')}${b.uses ? h`<span class="tag gold">${ic('star')}استُخدم ${cnt(b.uses, 'مرة واحدة', 'مرتين', 'مرات', 'مرة')}</span>` : ''}</div>${b.indicator ? h`<p class="mut">المؤشر: ${b.indicator}</p>` : ''}${[['الشواهد', b.evidence], ['مؤشر القياس', b.measure]].filter(x => x[1]).map(([t, v]) => h`<p class="mut sm">${t}: ${v}</p>`)}<div class="row">${btn('bankToPlan', 'إضافة إلى خطة', 'plus', { id: b.id, cls: 'mini' })}<small class="mut">أضافته أ. ${b.author}</small><span class="sp">${mine(b) ? h`<button class="icb" data-act="bankEdit" data-id="${b.id}" aria-label="تعديل الإجراء">${ic('edit')}</button><button class="icb" data-act="bankDel" data-id="${b.id}" aria-label="حذف الإجراء">${ic('trash')}</button>` : ''}</span></div></article>`;
function page() {
  const A = all('bank'), q = norm(ui.q), L = A.filter(b => (!ui.a || b.area === ui.a) && (!ui.k || b.kind === ui.k) && (!q || q.split(' ').every(w => norm(b.text + ' ' + b.indicator).includes(w)))).sort((a, b) => (b.uses || 0) - (a.uses || 0) || areaRank(a.area) - areaRank(b.area) || b.created.localeCompare(a.created)), o = (v, t, c) => h`<option value="${v}" ${v === c ? raw('selected') : ''}>${t}</option>`;
  return h`${head('بنك الإجراءات', 'خبرات مشرفات الدعم في مكان واحد: كل إجراء إضافي يُكتب في خطة يُحفظ هنا تلقائيًا ليستفيد منه الجميع.', btn('bankNew', 'إضافة إجراء', 'plus'))}
  ${A.length ? h`<div class="flt"><div class="fld"><label for="bk-q">بحث</label><input id="bk-q" type="search" value="${ui.q}" data-ch="bankQ"></div><div class="fld"><label for="bk-a">المجال</label><select id="bk-a" data-ch="bankA">${o('', 'جميع المجالات', ui.a)}${AREAS.map(a => o(a.id, a.name, ui.a))}</select></div><div class="fld"><label for="bk-k">يخدم</label><select id="bk-k" data-ch="bankK">${o('', 'الكل', ui.k)}${Object.entries(KIND).map(([k, v]) => o(k, v[0], ui.k))}</select></div></div>${L.length ? h`<p class="mut">${cnt(L.length, 'إجراء واحد', 'إجراءان', 'إجراءات', 'إجراءً')}، الأكثر استخدامًا أولًا.</p><div class="list">${L.map(card)}</div>` : empty('search', 'لا نتائج', 'غيّري البحث أو التصنيف.')}` : empty('layers', 'البنك ينتظر أول إجراء', 'اكتبي إجراءً خاصًا بك عند إعداد أي خطة وسيُحفظ هنا، أو أضيفيه مباشرة.')}`;
}
const F = (b = {}) => [{ k: 'text', label: 'الإجراء', type: 'textarea', rows: 3, req: 1, value: b.text, ph: 'اكتبيه بصيغة عامة دون أسماء مدارس أو معلمات أو طالبات' }, { k: 'area', label: 'المجال', type: 'select', options: AREAS.map(a => [a.id, a.name]), value: b.area }, { k: 'kind', label: 'يخدم', type: 'select', options: Object.entries(KIND).map(([k, v]) => [k, v[0]]), value: b.kind || 'any' }, { k: 'indicator', label: 'المؤشر المرتبط (اختياري)', full: 1, value: b.indicator }, { k: 'resp', label: 'المسؤولية (اختياري)', value: b.resp }, { k: 'evidence', label: 'الشواهد (اختياري)', value: b.evidence }, { k: 'measure', label: 'مؤشر القياس (اختياري)', value: b.measure }, { k: 'impact', label: 'الأثر المتوقع (اختياري)', value: b.impact }];
export const views = { bank: { html: page } };
export const acts = {
  bankQ: e => { ui.q = e.value; e.blur(); refresh(); }, bankA: e => { ui.a = e.value; e.blur(); refresh(); }, bankK: e => { ui.k = e.value; e.blur(); refresh(); },
  bankNew: () => formBox('إضافة إجراء إلى البنك', F(), async v => { const n = await collect([{ ...v, action: v.text }]); if (!n) throw new Error('هذا الإجراء موجود في البنك من قبل، أو نصه قصير جدًا.'); toast('أُضيف إلى بنك الإجراءات'); refresh(); }, { wide: true }),
  bankEdit: e => { const b = get('bank', e.dataset.id); formBox('تعديل الإجراء', F(b), async v => { await api.patch('bank', b.id, v); toast('حُفظ الإجراء'); refresh(); }, { wide: true }); },
  bankDel: async e => { const b = get('bank', e.dataset.id); if (await confirmBox('حذف من البنك', 'سيُحذف الإجراء من البنك لدى جميع المشرفات. الخطط التي استخدمته لا تتأثر.', 'حذف')) { await api.del('bank', b.id); refresh(); } },
  bankToPlan: e => {
    const b = get('bank', e.dataset.id), P = all('plans').filter(p => p.items); if (!P.length) throw new Error('لا توجد خطة تفصيلية بعد. ابدئي من «إعداد خطة التحسين» وستجدين إجراءات البنك هناك.');
    formBox('إضافة إلى خطة', [{ k: 'p', label: 'الخطة', type: 'select', full: 1, options: P.map(p => [p.id, `${p.title}، ${PLAN[p.type]}`]) }, { k: 'from', label: 'من (اختياري)', type: 'date' }, { k: 'to', label: 'إلى (اختياري)', type: 'date' }], async v => { if (v.from && v.to && v.to < v.from) throw new Error('تاريخ النهاية يسبق البداية.'); const p = get('plans', v.p); if (p.items.some(i => norm(i.action) === norm(b.text))) throw new Error('هذا الإجراء موجود في الخطة من قبل.'); await api.patch('plans', p.id, { items: [...p.items, { id: uid(), action: b.text, indicator: b.indicator, area: b.area, resp: b.resp, evidence: b.evidence, measure: b.measure, impact: b.impact, target: '', from: v.from, to: v.to, progress: 0, bank: b.id }] }); await api.bankUse([b.id]); toast('أُضيف الإجراء إلى الخطة'); refresh(); }, { intro: b.text });
  },
};
