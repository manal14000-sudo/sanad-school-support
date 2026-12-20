// العبارة الملهمة: تكتبها مشرفات الدعم، وتختار المنصة واحدة كل يوم وتنشرها باسم كاتبتها في الواجهة
import { h, ic, tag, btn, empty, head, formBox, confirmBox, toast, fmt, cnt } from '../ui.js';
import { all, get, S, api, mine } from '../store.js';
import { refresh } from './home.js';
const TOPIC = { support: 'الدعم المدرسي', growth: 'التطوير المهني', school: 'تقدم المدارس', students: 'نجاح الطالبات' };
// عبارات المنصة نفسها، تظهر فقط إلى أن تكتب المشرفات عباراتهن
const OWN = ['كل مدرسة تتقدم وراءها من آمن بها قبل أن ترى النتائج.', 'الدعم الحقيقي يبدأ بسؤال: كيف نصل معًا؟', 'خطوة صغيرة كل يوم تصنع مدرسة مختلفة في نهاية العام.', 'المعلمة التي تتعلم تفتح لطالباتها أبوابًا لا تُغلق.', 'نقيس لنفهم، ونفهم لنحسّن، ونحسّن لتنجح كل طالبة.', 'في كل مؤشر منخفض فرصة تنتظر من يراها.', 'النجاح في المدرسة عمل فريق، وأثره يبقى جيلًا بعد جيل.'];
const dayNo = () => Math.floor((Date.now() + 108e5) / 864e5);
const own = () => ({ text: OWN[dayNo() % OWN.length], author: '' });
let wait;
export const loadQuote = () => wait ||= Promise.race([api.quote().catch(e => { console.warn('quote', e.message); }), new Promise(r => setTimeout(r, 4000))]).then(q => { S.quote = q?.text ? q : own(); return S.quote; });
export const quoteBox = q => h`<figure class="dq"><figcaption>${ic('bulb')}عبارة اليوم</figcaption><blockquote>${q.text}</blockquote><cite>${q.author ? h`أ. ${q.author}<small>مشرفة الدعم المدرسي</small>` : 'منصة سَنَد'}</cite></figure>`;
export const quoteStrip = () => { if (!S.quote) { loadQuote().then(refresh); return ''; } return quoteBox(S.quote); };
const again = async () => { wait = null; S.log = null; await loadQuote(); refresh(); };
const ui = { mine: false };
function page() {
  if (!S.log) { S.log = {}; api.quoteLog().then(l => { S.log = l; refresh(); }).catch(() => 0); }
  const Q = all('quotes').sort((a, b) => b.created.localeCompare(a.created)), L = ui.mine ? Q.filter(mine) : Q, d = S.quote;
  const st = q => q.hidden ? tag('مخفية', 'r') : d?.id === q.id ? tag('تُعرض اليوم', 'gold') : S.log[q.id] ? tag('عُرضت ' + fmt(S.log[q.id]), 'g') : tag('في انتظار دورها', 'b');
  return h`${head('العبارة الملهمة', 'اكتبي عبارة من تأليفك، وتختار المنصة عبارة كل يوم وتنشرها باسم كاتبتها في الصفحة الأولى للموقع.', btn('quoteNew', 'كتابة عبارة', 'plus'))}${quoteStrip()}
  ${Q.length ? h`<div class="row"><div class="seg"><button data-act="quoteMine" data-id="" aria-pressed="${String(!ui.mine)}">كل العبارات <small>${Q.length}</small></button><button data-act="quoteMine" data-id="1" aria-pressed="${String(ui.mine)}">عباراتي <small>${Q.filter(mine).length}</small></button></div></div><div class="list">${L.map(q => h`<article class="it"><b style="font-size:19px;line-height:1.8">${q.text}</b><div class="row"><span>أ. ${q.author}</span>${TOPIC[q.topic] ? tag(TOPIC[q.topic]) : ''}${st(q)}<span class="sp">${S.boss && !mine(q) ? btn('quoteHide', q.hidden ? 'إظهار' : 'إخفاء', 'eye', { id: q.id, cls: 'ghost mini' }) : ''}${mine(q) ? h`<button class="icb" data-act="quoteEdit" data-id="${q.id}" aria-label="تعديل العبارة">${ic('edit')}</button><button class="icb" data-act="quoteDel" data-id="${q.id}" aria-label="حذف العبارة">${ic('trash')}</button>` : ''}</span></div></article>`)}</div>` : empty('bulb', 'كوني صاحبة أول عبارة', 'إلى أن تُكتب العبارات تظهر في الواجهة عبارات باسم المنصة.')}`;
}
const F = (q = {}) => [{ k: 'text', label: 'العبارة', type: 'textarea', rows: 3, req: 1, value: q.text, ph: 'عبارة قصيرة من تأليفك، حتى 180 حرفًا' }, { k: 'topic', label: 'موضوعها', type: 'select', full: 1, options: Object.entries(TOPIC), value: q.topic }];
const ok = v => { const t = v.text.replace(/\s+/g, ' ').trim(); if (t.length < 10) throw new Error('العبارة قصيرة جدًا.'); if (t.length > 180) throw new Error(`العبارة ${t.length} حرفًا، والحد 180 حرفًا.`); if (/https?:|www\.|[\d٠-٩]{7,}/i.test(t)) throw new Error('اكتبي العبارة دون روابط أو أرقام تواصل.'); return { ...v, text: t }; };
const intro = 'تظهر العبارة واسمك لكل من يفتح الموقع، حتى قبل تسجيل الدخول.';
export const views = { quotes: { html: page } };
export const acts = {
  quoteMine: e => { ui.mine = !!e.dataset.id; refresh(); },
  quoteNew: () => formBox('عبارة ملهمة جديدة', F(), async v => { await api.put('quotes', ok(v)); toast('شكرًا لك، انضمت عبارتك إلى عبارات المنصة'); await again(); }, { ok: 'إرسال العبارة', intro }),
  quoteEdit: e => { const q = get('quotes', e.dataset.id); formBox('تعديل العبارة', F(q), async v => { await api.patch('quotes', q.id, ok(v)); toast('حُفظت العبارة'); await again(); }, { intro }); },
  quoteDel: async e => { const q = get('quotes', e.dataset.id); if (await confirmBox('حذف العبارة', `«${q.text}»`, 'حذف')) { await api.del('quotes', q.id); await again(); } },
  quoteHide: async e => { const q = get('quotes', e.dataset.id); await api.patch('quotes', q.id, { hidden: !q.hidden }); toast(q.hidden ? 'عادت العبارة للظهور' : 'أُخفيت العبارة من الواجهة'); await again(); },
};
