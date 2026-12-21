// أهدافي: ميثاق الأداء الوظيفي لمشرفة الدعم المدرسي، أهدافه ومقاييسه وأوزانه، ومتابعة إنجازها بالشواهد
import { h, raw, ic, tag, btn, bar, ring, empty, head, formBox, confirmBox, toast, fileLink, fmt, iso, today, hparts, celebrate, cnt, signPad } from '../ui.js';
import { all, get, S, api } from '../store.js';
import { exportPdf } from '../pdf.js';
import { refresh } from './home.js';

const ui = { y: null };
const year = () => ui.y || String(hparts(today()).y);
const mineAll = () => all('goals').filter(g => g.owner === S.me.id);
const goals = (y = year()) => mineAll().filter(g => g.kind === 'goal' && g.year === y).sort((a, b) => (a.n ?? 0) - (b.n ?? 0) || (a.created || '').localeCompare(b.created || ''));
const charterId = y => `charter-${y}-${S.me.id}`;
const charter = (y = year()) => get('goals', charterId(y)) || {};
const pct = g => { const t = +g.target || 0, d = +g.done || 0; return t > 0 ? Math.min(100, Math.round(100 * d / t)) : d > 0 ? 100 : 0; };
const total = G => { const w = G.reduce((s, g) => s + (+g.weight || 0), 0); return w ? Math.round(G.reduce((s, g) => s + (+g.weight || 0) * pct(g), 0) / w) : G.length ? Math.round(G.reduce((s, g) => s + pct(g), 0) / G.length) : 0; };
const weights = G => G.reduce((s, g) => s + (+g.weight || 0), 0);
// أهداف ميثاق مشرفة الدعم المدرسي المعتادة، نقطة بداية تعدّلها كل مشرفة
const TPL = y => [
  `إعداد عدد (1) تقرير تغذية راجعة عن خدمات دعم التميز المدرسي المقترحة حول مجالي نواتج التعلم والتدريس للمدارس المسندة خلال العام الدراسي ${y} هـ`,
  `إعداد عدد (1) تقرير دعم (بناء، تنفيذ، متابعة) الخطة التشغيلية وخطة التحسين بعد دراسة تحليل الواقع للمدارس المسندة خلال العام الدراسي ${y} هـ`,
  `إعداد عدد (1) تقرير أوعية تطوير مهني داعمة للمدارس المسندة لتحسين الممارسات التدريسية حسب احتياج كل مدرسة للعام الدراسي ${y} هـ`,
  `إعداد عدد (1) تقرير خدمة دعم التميز المدرسي للمدارس المسندة خلال العام الدراسي ${y} هـ`,
];

const card = (g, i) => {
  const p = pct(g), F = g.files || [], L = (g.log || []).slice(-3).reverse();
  return h`<article class="it gl"><div class="row"><span class="gn2">${i + 1}</span><b class="gtx">${g.text}</b></div>
  <div class="row">${tag(g.measure || 'تقرير', 'b')}${tag(`الوزن ${+g.weight || 0}%`, 'gold')}${tag(`المستهدف ${g.target ?? '—'}`)}${g.due ? tag(`الموعد: ${fmt(g.due)}`, p < 100 && g.due < iso(today()) ? 'r' : '') : ''}${p >= 100 ? tag('مكتمل', 'g') : ''}</div>
  <div class="pr two">${bar(p, p >= 100 ? 'ok' : '')}<b class="num">${p}%</b></div><small class="mut">المنجز ${+g.done || 0} من ${g.target ?? '—'}${g.measure ? ` (${g.measure})` : ''}</small>
  ${F.length ? h`<div class="row">${F.map(f => fileLink(f))}</div>` : ''}
  ${L.length ? h`<ul class="glog">${L.map(l => h`<li><b>${fmt(l.at)}</b>${l.note ? '، ' + l.note : ''}${l.files ? h` <small class="mut">(${cnt(l.files, 'شاهد واحد', 'شاهدان', 'شواهد', 'شاهدًا')})</small>` : ''}</li>`)}</ul>` : ''}
  <div class="acts">${btn('goalDo', 'تحديث الإنجاز وإرفاق شاهد', 'trend', { id: g.id, cls: 'mini' })}${btn('goalEdit', 'تعديل', 'edit', { id: g.id, cls: 'ghost mini' })}<button class="icb" data-act="goalDel" data-id="${g.id}" aria-label="حذف الهدف">${ic('trash')}</button></div></article>`;
};

function page() {
  const y = year(), G = goals(y), ch = charter(y), w = weights(G), t = total(G), yrs = [...new Set([...mineAll().map(g => g.year).filter(Boolean), String(hparts(today()).y)])].sort();
  const next = G.filter(g => g.due && pct(g) < 100 && g.due >= iso(today())).sort((a, b) => a.due.localeCompare(b.due))[0];
  return h`${head('أهدافي', `ميثاق الأداء الوظيفي للعام ${y} هـ: أهدافك ومقاييسها وأوزانها، ومتابعة إنجازها بالشواهد. لا يرى أهدافك أحد غيرك.`, [btn('goalNew', 'إضافة هدف', 'plus'), G.length ? btn('goalPdf', 'تصدير الميثاق PDF', 'down', { cls: 'ghost' }) : '', G.length ? btn('goalReport', 'تقرير الإنجاز PDF', 'chart', { cls: 'ghost' }) : ''])}
  ${yrs.length > 1 ? h`<div class="seg wrap">${yrs.map(x => h`<button data-act="goalYear" data-id="${x}" aria-pressed="${String(x === y)}">${x} هـ</button>`)}</div>` : ''}
  ${G.length ? h`<section class="card gsum">${ring(t, 'نسبة تحقيق الأهداف', 'محسوبة بالأوزان')}<div class="kp">
    <div class="kpi"><span class="ib">${ic('target')}</span><span><b>${G.length}</b><span>أهداف في الميثاق</span></span></div>
    <div class="kpi"><span class="ib">${ic('check')}</span><span><b>${G.filter(g => pct(g) >= 100).length}</b><span>أهداف مكتملة</span></span></div>
    <div class="kpi"><span class="ib">${ic('file')}</span><span><b>${G.reduce((s, g) => s + (g.files || []).length, 0)}</b><span>شواهد مرفقة</span></span></div>
    <div class="kpi"><span class="ib">${ic('clock')}</span><span><b class="sm">${next ? fmt(next.due) : 'لا موعد قريب'}</b><span>${next ? 'أقرب موعد إنجاز' : 'أضيفي موعدًا لكل هدف'}</span></span></div></div>
    ${w !== 100 ? h`<p class="err full">مجموع الأوزان ${w}%، ويُفترض أن يكون 100%. عدّلي أوزان الأهداف.</p>` : ''}</section>
  <section class="card"><header>${ic('shield')}<h2>بيانات الميثاق</h2><span class="sp row">${btn('goalCharter', 'تعديل', 'edit', { cls: 'ghost mini' })}${btn('goalSign', ch.sig ? 'إعادة توقيعي' : 'توقيعي على الميثاق', 'edit', { cls: 'mini' })}</span></header>
    <dl class="it" style="border:0;padding:0">${[['الاسم', 'أ. ' + (ch.name || S.me.name)], ['الفئة', ch.title2 || 'لمنسوبي قسم الإشراف التربوي (الكادر الإشرافي)'], ['تاريخ الاتفاق', ch.date ? fmt(ch.date) : 'لم يُحدد'], ['المشرف المنسق', ch.coord || 'لم يُحدد'], ['رئيس قسم الإشراف التربوي', ch.head || 'لم يُحدد']].map(([a, b]) => h`<div><dt>${a}</dt><dd>${b}</dd></div>`)}${ch.sig ? h`<div><dt>توقيعك</dt><dd><img class="sgi" src="${ch.sig}" alt="توقيعك"></dd></div>` : ''}</dl></section>
  <div class="list">${G.map(card)}</div>`
  : empty('target', 'أهدافك تبدأ من هنا', 'أضيفي أهداف ميثاق الأداء الوظيفي، وتابعي إنجاز كل هدف بالشواهد حتى نهاية العام.', h`<div class="row">${btn('goalTpl', `ابدئي بأهداف ميثاق ${y} المعتادة`, 'star', { cls: 'gold' })}${btn('goalNew', 'إضافة هدف بنفسي', 'plus', { cls: 'ghost' })}</div>`)}`;
}

const F = (g = {}) => [
  { k: 'text', label: 'الهدف', type: 'textarea', rows: 3, req: 1, value: g.text, ph: 'مثل: إعداد عدد (1) تقرير ... للمدارس المسندة خلال العام الدراسي' },
  { k: 'measure', label: 'معيار المقياس', req: 1, value: g.measure || 'تقرير', ph: 'تقرير، ورشة، زيارة…' },
  { k: 'weight', label: 'الوزن النسبي %', type: 'number', req: 1, value: g.weight ?? 25, attr: { min: 0, max: 100 } },
  { k: 'target', label: 'الناتج المستهدف', type: 'number', req: 1, value: g.target ?? 1, attr: { min: 1 } },
  { k: 'due', label: 'موعد الإنجاز (اختياري)', type: 'date', value: g.due },
];
const clean = v => { const w = Math.max(0, Math.min(100, +v.weight || 0)), t = Math.max(1, +v.target || 1); return { text: v.text, measure: v.measure, weight: w, target: t, due: v.due || '' }; };
const CF = (c = {}) => [
  { k: 'name', label: 'الاسم في الميثاق', req: 1, value: c.name || S.me.name },
  { k: 'date', label: 'تاريخ الاتفاق على الأهداف', type: 'date', value: c.date },
  { k: 'title2', label: 'الفئة', full: 1, value: c.title2 || 'لمنسوبي قسم الإشراف التربوي (الكادر الإشرافي)' },
  { k: 'coord', label: 'المشرف المنسق', value: c.coord },
  { k: 'head', label: 'رئيس قسم الإشراف التربوي', value: c.head },
];
const saveCharter = async part => { const y = year(), id = charterId(y), c = get('goals', id); if (c) await api.patch('goals', id, part); else await api.put('goals', { kind: 'charter', year: y, ...part }, id); };

export const views = { goals: { html: page } };
export const acts = {
  goalYear: e => { ui.y = e.dataset.id; refresh(); },
  goalNew: () => formBox('إضافة هدف', F(), async v => { const G = goals(); await api.put('goals', { kind: 'goal', year: year(), n: G.length ? Math.max(...G.map(g => g.n || 0)) + 1 : 1, done: 0, ...clean(v) }); toast('أُضيف الهدف'); refresh(); }, { wide: true }),
  goalTpl: async e => { e.disabled = true; try { const y = year(); for (const [i, text] of TPL(y).entries()) await api.put('goals', { kind: 'goal', year: y, n: i + 1, text, measure: 'تقرير', weight: 25, target: 1, done: 0, due: '' }); toast('أُضيفت أهداف الميثاق الأربعة، وعدّلي ما شئت منها'); } finally { e.disabled = false; refresh(); } },
  goalEdit: e => { const g = get('goals', e.dataset.id); formBox('تعديل الهدف', F(g), async v => { await api.patch('goals', g.id, clean(v)); toast('حُفظ الهدف'); refresh(); }, { wide: true }); },
  goalDel: async e => { const g = get('goals', e.dataset.id); if (!await confirmBox('حذف الهدف', 'سيُحذف الهدف وسجل إنجازه وشواهده نهائيًا.', 'حذف نهائي')) return; await api.del('goals', g.id); for (const f of g.files || []) await api.removeFile(f); refresh(); },
  goalDo: e => {
    const g = get('goals', e.dataset.id);
    formBox('تحديث الإنجاز', [{ k: 'done', label: `المنجز حتى الآن (من ${g.target})`, type: 'number', req: 1, value: +g.done || 0, attr: { min: 0 } }, { k: 'at', label: 'تاريخ الإنجاز', type: 'date', req: 1, value: iso(today()) }, { k: 'note', label: 'ما الذي أنجزتِه؟', type: 'textarea', rows: 3, ph: 'مثل: سلّمت تقرير التغذية الراجعة لمدرسة ...' }, { k: 'files', label: 'الشواهد: ملفات أو صور (اختياري)', type: 'file', multiple: 1 }], async (v, say) => {
      const N = []; for (const [i, f] of (v.files || []).entries()) { say(`رفع الشاهد ${i + 1} من ${v.files.length}…`); N.push(await api.upload(f, true)); }
      const was = pct(g), done = Math.max(0, +v.done || 0);
      await api.patch('goals', g.id, { done, files: [...(g.files || []), ...N], log: [...(g.log || []), { at: v.at, done, note: v.note, files: N.length }] });
      if (was < 100 && pct({ ...g, done }) >= 100) { celebrate(); toast('مبارك! اكتمل هذا الهدف'); } else toast('سُجّل الإنجاز'); refresh();
    }, { intro: g.text });
  },
  goalCharter: () => formBox('بيانات الميثاق', CF(charter()), async v => { await saveCharter(v); toast('حُفظت بيانات الميثاق'); refresh(); }, { wide: true }),
  goalSign: async () => { const s = await signPad('توقيعي على الميثاق', 'يظهر توقيعك في ملف الميثاق عند تصديره.'); if (!s) return; await saveCharter({ sig: s }); toast('حُفظ توقيعك'); refresh(); },
  goalPdf: async () => {
    const y = year(), G = goals(y), c = charter(y); if (!G.length) throw new Error('أضيفي الأهداف أولًا.'); toast('جارٍ إعداد الميثاق…');
    await exportPdf({ title: `ميثاق الأداء الوظيفي للعام ${y} هـ`, sub: c.title2 || 'لمنسوبي قسم الإشراف التربوي (الكادر الإشرافي)', portrait: true, name: `ميثاق الأداء ${y}`, parts: [
      { head: ['م', 'الأهداف', 'معيار المقياس', 'الوزن النسبي', 'الناتج المستهدف'], w: [6, 56, 13, 12, 13], rows: G.map((g, i) => [i + 1, g.text, g.measure, `${+g.weight || 0}%`, g.target]) },
      h`<p class="cht">تم الاتفاق على الأهداف المدونة أعلاه مع رئيس القسم والالتزام بتنفيذها في المواعيد المحددة وتقديم الشواهد الداعمة لذلك.</p><div class="chm"><div><b>الاسم:</b> أ. ${c.name || S.me.name}</div><div><b>التاريخ:</b> ${c.date ? fmt(c.date) : '...... / ...... / ...... هـ  الموافق ...... / ...... / ...... م'}</div><div class="row"><b>التوقيع:</b> ${c.sig ? h`<img class="sgi" src="${c.sig}" alt="">` : raw('........................')}</div></div>`,
      h`<div class="sg two blk"><div><b>المشرف المنسق</b>${c.coord || raw('&nbsp;')}<br><small>التوقيع: ........................</small></div><div><b>رئيس قسم الإشراف التربوي</b>${c.head || raw('&nbsp;')}<br><small>التوقيع: ........................</small></div></div>`,
    ] });
  },
  goalReport: async () => {
    const y = year(), G = goals(y), c = charter(y); toast('جارٍ إعداد تقرير الإنجاز…');
    const log = G.flatMap((g, i) => (g.log || []).map(l => [i + 1, fmt(l.at), l.done, l.note || '', l.files || 0])).sort((a, b) => a[0] - b[0]);
    await exportPdf({ title: `تقرير إنجاز أهداف ميثاق الأداء ${y} هـ`, sub: `أ. ${c.name || S.me.name}، نسبة تحقيق الأهداف ${total(G)}%`, portrait: true, name: `تقرير إنجاز الأهداف ${y}`, parts: [
      h`<div class="mini blk"><div><b>${total(G)}%</b>نسبة التحقيق الموزونة</div><div><b>${G.length}</b>الأهداف</div><div><b>${G.filter(g => pct(g) >= 100).length}</b>المكتملة</div><div><b>${G.reduce((s, g) => s + (g.files || []).length, 0)}</b>الشواهد</div></div>`,
      { head: ['م', 'الهدف', 'المقياس', 'الوزن', 'المستهدف', 'المنجز', 'الإنجاز', 'الشواهد'], w: [5, 43, 10, 8, 9, 8, 8, 9], rows: G.map((g, i) => [i + 1, g.text, g.measure, `${+g.weight || 0}%`, g.target, +g.done || 0, `${pct(g)}%`, (g.files || []).length]) },
      ...(log.length ? [h`<h3>سجل الإنجاز</h3>`, { head: ['الهدف', 'التاريخ', 'المنجز', 'ما تم إنجازه', 'الشواهد'], w: [8, 26, 8, 48, 10], rows: log }] : []),
    ] });
  },
};
