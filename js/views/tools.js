// أدوات مقدّمة خدمة الدعم المدرسي: «بوصلة الدعم» (دراسة الواقع وتخطيط الدعم) و«بصمة الأثر» (تنفيذ الدعم وقياس الأثر)
// تكتبها مشرفة الدعم وحدها، ويشاهدها مشرف التنفيذ ويكتب تغذية راجعة على كل بند، ولا تظهر للمعلمات ولا للمديرة.
import { h, raw, ic, tag, btn, empty, head, formBox, modal, confirmBox, toast, fmt, expBtns, upBtn, $, $$, iso, today, hparts, cnt, ago, signPad } from '../ui.js';
import { all, get, can, S, api, uid, school } from '../store.js';
import { exportPdf } from '../pdf.js';
import { refresh } from './home.js';
import { normA, AR, dateOf, DOCX } from '../forms.js';

// ───── الأسماء في مكان واحد ليسهل تغييرها ─────
export const KINDS = {
  t1: { name: 'بوصلة الدعم', sub: 'دراسة واقع المدرسة، وتحديد الاحتياج والأولويات، ثم تخطيط الدعم', icon: 'compass' },
  t2: { name: 'بصمة الأثر', sub: 'تنفيذ الدعم وتوثيقه، وقياس الأثر والمتابعة، والتجارب المميزة', icon: 'trend' },
};
const DOMAINS = ['الإدارة المدرسية', 'التعليم والتعلم', 'نواتج التعلم', 'البيئة المدرسية'];
const LEVEL = ['متحقق', 'متحقق جزئيًا', 'غير متحقق'];
const INFO = {
  t1: [['school', 'اسم المدرسة'], ['code', 'الرقم الوزاري'], ['building', 'نوع المبنى', ['حكومي', 'مستأجر']], ['stage', 'المرحلة / الجنس'], ['mode', 'نمط الدعم', ['حضوري', 'عن بعد']], ['students', 'عدد الطلبة'], ['classes', 'عدد الفصول'], ['staff', 'عدد شاغلي الوظائف التعليمية'], ['provider', 'اسم مقدّم/ة خدمة الدعم المدرسي'], ['date', 'تاريخ دراسة الواقع', 'date']],
  t2: [['school', 'اسم المدرسة'], ['code', 'الرقم الوزاري'], ['building', 'نوع المبنى', ['حكومي', 'مستأجر']], ['stage', 'المرحلة / الجنس'], ['mode', 'نمط الدعم', ['حضوري', 'عن بعد']], ['provider', 'اسم مقدّم/ة خدمة الدعم المدرسي'], ['date', 'تاريخ إعداد التقرير', 'date'], ['period', 'الفترة', ['منتصف الفصل', 'نهاية الفصل']]],
};
const LEVELS = [['self_all', 'التقويم الذاتي: الأداء العام'], ['self_tea', 'التقويم الذاتي: التعليم والتعلم'], ['self_out', 'التقويم الذاتي: نواتج التعلم'], ['ext_all', 'التقويم الخارجي: الأداء العام'], ['ext_tea', 'التقويم الخارجي: التعليم والتعلم'], ['ext_out', 'التقويم الخارجي: نواتج التعلم'], ['nafs', 'الاختبارات الوطنية: نافس'], ['tahsili', 'التحصيلي']];
// الأقسام وأعمدتها: [المفتاح، العنوان، العرض٪، نوع الحقل]
const SECS = {
  t1: [
    { k: 'reality', n: 1, title: 'دراسة واقع المدرسة', q: 'ماذا تقول بيانات المدرسة؟', tip: 'تُسجَّل الدلالات المهمة وتُستخدم المصادر المرتبطة باحتياج المدرسة.', cols: [['source', 'مصدر البيانات / الوثيقة', 16], ['findings', 'أبرز النتائج', 36, 'long'], ['strengths', 'جوانب القوة', 24, 'long'], ['chances', 'فرص التحسين', 24, 'long']],
      seed: ['التقويم المدرسي الذاتي والخارجي', 'نواتج التعلم والاختبارات (نافس / مركزية / فصلية / دولية عند انطباقها)', 'خطة تحسين المدرسة وما تحقق منها', 'بيانات / تقارير أخرى ذات صلة'] },
    { k: 'needs', n: 2, title: 'تحديد الاحتياج والأولويات', q: 'أين تحتاج المدرسة إلى دعم؟', cols: [['rank', 'ترتيب الأولوية', 9, 'num'], ['domain', 'المجال', 15, DOMAINS], ['topic', 'المؤشر / الموضوع ذو الأولوية', 36, 'long'], ['why', 'مبرر الأولوية', 40, 'long']] },
    { k: 'plan', n: 3, title: 'تخطيط الدعم', q: 'ماذا سنقدّم؟', tip: 'يُبنى التخطيط على الأولويات التي ظهرت في دراسة الواقع، قبل بدء التنفيذ.', cols: [['prio', 'الأولوية', 7, 'num'], ['topic', 'المؤشر / الموضوع ذو الأولوية', 22, 'long'], ['service', 'خدمة الدعم المخطط لها', 31, 'long'], ['method', 'أسلوب الدعم', 13], ['ind', 'مؤشر تحقق الدعم المتوقع', 18, 'long'], ['month', 'شهر التنفيذ', 9]] },
  ],
  t2: [
    { k: 'exec', n: 1, title: 'تنفيذ وتوثيق الدعم', q: 'كيف ننفّذ الدعم ونوثّقه؟', tip: 'يُسجَّل ما نُفّذ فعليًا من خدمات الدعم، ويُرفق شاهد التنفيذ برابط أو باركود.', cols: [['date', 'تاريخ التنفيذ', 10, 'date'], ['topic', 'المؤشر / الموضوع ذو الأولوية', 19, 'long'], ['service', 'خدمة الدعم المنفّذة فعليًا', 28, 'long'], ['method', 'أسلوب الدعم', 12], ['target', 'المستهدف', 12], ['evidence', 'شاهد التنفيذ / التوثيق', 19, 'long']] },
    { k: 'impact', n: 2, title: 'قياس الأثر والمتابعة', q: 'ما أثر الدعم؟ وكيف نتابع التحسن ونحافظ عليه؟', tip: 'لا يقتصر قياس الأثر على تنفيذ الدعم، بل على التغير الناتج عنه واستمراره، في ضوء مؤشر تحقق الدعم.', cols: [['topic', 'المؤشر / الموضوع ذو الأولوية', 22, 'long'], ['ind', 'مؤشر تحقق الدعم', 22, 'long'], ['level', 'مستوى تحقق الدعم', 14, LEVEL], ['next', 'الإجراء التالي', 28, 'long'], ['due', 'موعد المتابعة', 14]] },
    { k: 'exp', n: 3, title: 'التجارب والمبادرات المميزة', q: '', tip: 'تُسجَّل التجارب والمبادرات ذات القيمة المضافة، بما يسهم في نشر الممارسات المميزة وتبادل الخبرات.', cols: [['name', 'اسم التجربة أو المبادرة', 18], ['by', 'اسم مُعِدّ التجربة أو المبادرة', 15], ['start', 'تاريخ انطلاقها', 11, 'date'], ['desc', 'وصف مختصر للتجربة أو المبادرة', 28, 'long'], ['effect', 'وصف مختصر لأثر التجربة أو المبادرة', 28, 'long']] },
  ],
};
const ui = { id: null, kind: 't1', notes: false, lay: (() => { try { return localStorage.getItem('sanad-tl-lay') === 'h' ? 'h' : 'v'; } catch { return 'v'; } })() };
// العرض الأفقي: عنوان المجموعة صف بعرض الجدول (المجال، أو مصدر البيانات، أو الموضوع)، وتحته الصفوف مرقّمة ونصوصها في عمودين مريحين
const HEADK = ['domain', 'source', 'topic', 'name'];
function across(d, s, R, ed) {
  const hk = HEADK.find(k => s.cols.some(c => c[0] === k)), hc = s.cols.find(c => c[0] === hk), nk = s.cols.find(c => c[3] === 'num')?.[0], grp = hk === 'domain';
  const rest = s.cols.filter(c => c[0] !== hk && c[0] !== nk), long = rest.filter(c => c[3] === 'long'), meta = rest.filter(c => c[3] !== 'long');
  const tools = (r, i) => h`<span class="tla">${fb(d, 'row:' + r.id, `${s.title}: الصف ${i + 1}`)}${ed ? h`<button class="icb" data-act="tlRowEdit" data-id="${d.id}" data-v="${s.k}|${r.id}" aria-label="تعديل الصف">${ic('edit')}</button><button class="icb" data-act="tlRowDel" data-id="${d.id}" data-v="${s.k}|${r.id}" aria-label="حذف الصف">${ic('trash')}</button>` : ''}</span>`;
  const fields = r => h`${meta.some(c => r[c[0]]) ? h`<p class="tlhm">${meta.filter(c => r[c[0]]).map(c => h`<span><small>${c[1]}</small>${shown(c, r[c[0]])}</span>`)}</p>` : ''}<div class="tlhf">${long.map((c, j) => h`<div class="tlhc ${long.length % 2 && !j ? 'full' : ''}"><small>${c[1]}</small><div>${cell(c, r[c[0]]) || '—'}</div></div>`)}</div>`;
  const ix = r => R.indexOf(r), no = r => (nk && r[nk]) || ix(r) + 1;
  if (grp) { const G = [...new Set(R.map(r => r[hk] || ''))];
    return h`<div class="tlh2">${G.map(gv => h`<div class="tlgh"><small>${hc[1]}</small><b>${gv || 'غير محدد'}</b></div>${R.filter(r => (r[hk] || '') === gv).map(r => h`<div class="tlhr"><span class="tlhn">${no(r)}</span><div class="grow">${fields(r)}</div>${tools(r, ix(r))}</div>`)}`)}</div>`; }
  return h`<div class="tlh2">${R.map((r, i) => h`<div class="tlgh">${nk || hk === 'topic' ? h`<span class="tlhn">${no(r)}</span>` : ''}<span class="grow"><small>${hc[1]}</small><b>${shown(hc, r[hk]) || '—'}</b></span>${tools(r, i)}</div><div class="tlhr sub"><div class="grow">${fields(r)}</div></div>`)}</div>`;
}
const docs = k => all('tools').filter(d => d.kind === k && (!can('principal') || d.share)).sort((a, b) => (b.updated || b.created || '').localeCompare(a.updated || a.created || ''));
const notesOf = (id, item) => all('tool_notes').filter(n => n.tool === id && (!item || n.item === item)).sort((a, b) => (a.created || '').localeCompare(b.created || ''));
const open = id => notesOf(id).filter(n => n.authorRole === 'observer' && !n.done);
const mineEdit = d => can('supervisor') && d.owner === S.me.id;
const yearNow = () => String(hparts(today()).y);
const sec = (d, k) => SECS[d.kind].find(s => s.k === k);
// خانة فيها أكثر من إجراء أو جملة تُعرض تعدادًا نقطيًا: كل سطر وكل جملة تنتهي بنقطة بند مستقل
// (لا تُقسم الأرقام العشرية مثل 13.3 ولا الألقاب المختصرة مثل «أ.»)
export const points = v => String(v ?? '').split(/\n+/).map(l => l.trim().replace(/^(?:[-•*▪●◦]\s*|\d{1,2}[-.)]\s+)/, '')).filter(Boolean)
  .flatMap(l => l.split(/(?<=[^\s.]{2}[.؟!])\s+(?=\S)/)).map(x => x.trim()).filter(Boolean);
const bul = (c, v) => { if (c[3] === 'date' || c[3] === 'num' || Array.isArray(c[3]) || v == null) return null; const P = points(v); return P.length > 1 ? P : null; };
const shown = (c, v) => c[3] === 'date' ? (v ? fmt(v) : '') : (v ?? '');
const cell = (c, v) => { const P = bul(c, v); return P ? h`<ul class="tlbul">${P.map(x => h`<li>${x}</li>`)}</ul>` : shown(c, v); };
// للتصدير: HTML بتعداد نقطي في PDF والصورة، ونص بنقاط في Word
const cellX = (c, v) => { const P = bul(c, v); if (!P) return shown(c, v); const r = raw(h`<ul class="tlbul">${P.map(x => h`<li>${x}</li>`)}</ul>`); r.toString = () => P.map(x => '• ' + x).join('\n'); return r; };

// ───── الحساب الآلي للخلاصة الكمية ─────
function sums(d) {
  const R = d.rows || {}, dist = L => [...new Set(L.map(x => normA(x || '')).filter(Boolean))].length;
  if (d.kind === 't1') { const N = R.needs || [], P = R.plan || []; return [['عدد الأولويات المحددة', N.length], ['عدد خدمات الدعم المخطط لها', P.length], ['عدد الأولويات حسب المجال', DOMAINS.map(x => [x, N.filter(r => normA(r.domain) === normA(x)).length]).filter(x => x[1]).map(([a, b]) => `${a} ${b}`).join('، ') || '0'], ['عدد أساليب الدعم المخطط لها', dist(P.map(r => r.method))]]; }
  const E = R.exec || [], I = R.impact || [], link = d.link && get('tools', d.link), P = link?.rows?.plan || [];
  const pM = dist(P.map(r => r.method)), eM = dist(E.map(r => r.method)), lv = x => I.filter(r => normA(r.level) === normA(x)).length;
  return [['عدد خدمات الدعم المنفذة', E.length], ['عدد خدمات الدعم غير المنفذة', link ? Math.max(0, P.length - E.length) : '—'], ['الفجوة في الخدمات', link && P.length ? `${Math.max(0, Math.round(100 * (P.length - E.length) / P.length))}%` : '—'],
    ['عدد أساليب الدعم المنفذة', eM], ['عدد أساليب الدعم غير المنفذة', link ? Math.max(0, pM - eM) : '—'], ['الفجوة في الأساليب', link && pM ? `${Math.max(0, Math.round(100 * (pM - eM) / pM))}%` : '—'],
    ['مؤشرات الأولوية المتحققة', lv(LEVEL[0])], ['مؤشرات الأولوية المتحققة جزئيًا', lv(LEVEL[1])], ['مؤشرات الأولوية غير المتحققة', lv(LEVEL[2])]];
}

// ───── زر التغذية الراجعة على كل بند ─────
const fb = (d, item, label) => { const N = notesOf(d.id, item), o = N.filter(n => n.authorRole === 'observer' && !n.done).length;
  if (!N.length && !can('observer')) return ''; return h`<button class="tlf ${o ? 'on' : ''}" data-act="tlNotes" data-id="${d.id}" data-v="${item}" data-tip="${label}" aria-label="التغذية الراجعة: ${label}">${ic('chat')}${N.length ? h`<b>${N.length}</b>` : can('observer') ? 'تغذية راجعة' : ''}</button>`; };

function list() {
  const sup = can('supervisor');
  return h`${head('أدوات الدعم', sup ? 'أداتا مقدّمة خدمة الدعم المدرسي. يراهما مشرف التنفيذ للمشاهدة والتغذية الراجعة والتوقيع، ولا تظهران للمعلمات. ولا تراهما المديرة إلا إذا أرسلتِ الوثيقة لها للتوقيع والاعتماد.' : can('principal') ? 'وثائق أرسلتها لك مشرفة الدعم للاطلاع والتوقيع والاعتماد.' : 'أداتا مقدّمة خدمة الدعم المدرسي للمشاهدة. يمكنك كتابة تغذية راجعة على كل بند، والتوقيع على الوثيقة.', '')}
  <div class="tlk">${Object.entries(KINDS).map(([k, v]) => h`<button class="tlkc ${ui.kind === k ? 'on' : ''}" data-act="tlKind" data-id="${k}" aria-pressed="${String(ui.kind === k)}"><span class="tli">${ic(v.icon)}</span><span><b>${v.name}</b><small>${v.sub}</small></span><span class="tag">${docs(k).length}</span></button>`)}</div>
  ${sup ? h`<div class="row">${btn('tlNew', `${KINDS[ui.kind].name} جديدة`, 'plus', { data: ui.kind })}${upBtn('tlUp', 'رفع ملف جاهز', { data: ui.kind })}<small class="mut">الملف Word أو PDF أو PowerPoint، وتراجعين ما قُرئ منه قبل الحفظ.</small></div>` : ''}
  ${docs(ui.kind).length ? h`<div class="list">${docs(ui.kind).map(d => { const o = open(d.id).length; return h`<button class="it tlrow" data-act="tlOpen" data-id="${d.id}"><span class="tli">${ic(KINDS[d.kind].icon)}</span><span class="grow"><b>${d.title}</b><small class="mut">${d.info?.school || ''}${d.updated ? ` · آخر تحديث ${ago(d.updated)}` : ''}${can('observer') ? ` · ${d.author || ''}` : ''}</small></span>${o ? tag(cnt(o, 'ملاحظة واحدة لم تُعالج', 'ملاحظتان لم تُعالجا', 'ملاحظات لم تُعالج', 'ملاحظة لم تُعالج'), 'o') : ''}${ic('go')}</button>`; })}</div>`
    : empty(KINDS[ui.kind].icon, `لا توجد «${KINDS[ui.kind].name}» بعد`, sup ? 'أنشئيها وعبّئيها هنا، أو ارفعي ملفها الجاهز.' : 'تظهر هنا بعد أن تضيفها مشرفة الدعم.')}`;
}

function docView(d) {
  const ed = mineEdit(d), K = KINDS[d.kind], o = open(d.id), I = d.info || {};
  const infoT = h`<section class="card tlb"><header>${ic('file')}<h2>البيانات الأساسية</h2><span class="sp row">${fb(d, 'info', 'البيانات الأساسية')}${ed ? btn('tlInfo', 'تعديل', 'edit', { id: d.id, cls: 'ghost mini' }) : ''}</span></header>
    <dl class="tlinfo">${INFO[d.kind].map(([k, l, t]) => h`<div><dt>${l}</dt><dd>${t === 'date' ? (I[k] ? fmt(I[k]) : '—') : I[k] || '—'}</dd></div>`)}${d.kind === 't2' ? h`<div><dt>مرتبطة بـ «${KINDS.t1.name}»</dt><dd>${d.link && get('tools', d.link) ? get('tools', d.link).title : '—'}</dd></div>` : ''}</dl></section>`;
  const lv = d.levels || {}, levT = d.kind === 't1' ? h`<section class="card tlb"><header>${ic('chart')}<h2>مستوى المدرسة في التقويم المدرسي والاختبارات الوطنية</h2><span class="sp row">${fb(d, 'levels', 'المستويات')}${ed ? h`${btn('tlLevelsFill', 'من تقارير سَنَد', 'refresh', { id: d.id, cls: 'ghost mini' })}${btn('tlLevels', 'تعديل', 'edit', { id: d.id, cls: 'ghost mini' })}` : ''}</span></header>
    <dl class="tlinfo lv">${LEVELS.map(([k, l]) => h`<div><dt>${l}</dt><dd>${lv[k] ?? '' !== '' ? lv[k] : '—'}</dd></div>`)}</dl></section>` : '';
  const secs = SECS[d.kind].map(s => { const R = d.rows?.[s.k] || [];
    return h`<section class="card tlb"><header><span class="tln">${s.n}</span><div class="grow"><h2>${s.title}</h2>${s.q ? h`<small class="mut">${s.q}</small>` : ''}</div>${ed ? btn('tlRowAdd', 'إضافة صف', 'plus', { id: d.id, data: s.k, cls: 'ghost mini' }) : ''}</header>
    ${R.length && ui.lay === 'h' ? across(d, s, R, ed) : R.length ? h`<div class="tlw"><table class="tlt"><thead><tr>${s.cols.map(c => h`<th style="width:${c[2]}%">${c[1]}</th>`)}<th class="tla"></th></tr></thead><tbody>${R.map((r, i) => h`<tr>${s.cols.map(c => h`<td>${cell(c, r[c[0]])}</td>`)}<td class="tla">${fb(d, 'row:' + r.id, `${s.title}: الصف ${i + 1}`)}${ed ? h`<button class="icb" data-act="tlRowEdit" data-id="${d.id}" data-v="${s.k}|${r.id}" aria-label="تعديل الصف">${ic('edit')}</button><button class="icb" data-act="tlRowDel" data-id="${d.id}" data-v="${s.k}|${r.id}" aria-label="حذف الصف">${ic('trash')}</button>` : ''}</td></tr>`)}</tbody></table></div>` : h`<p class="mut">${ed ? 'لا صفوف بعد. أضيفيها من «إضافة صف».' : 'لم يُعبّأ هذا القسم بعد.'}</p>`}
    ${s.tip ? h`<p class="tltip">${ic('bulb')}<span><b>إضاءة:</b> ${s.tip}</span></p>` : ''}</section>`; });
  const X = d.extra || {}, sumT = h`<section class="card tlb"><header>${ic('table')}<h2>${d.kind === 't1' ? 'الخلاصة الكمية للتخطيط والتحديات المتوقعة' : 'الخلاصة الكمية للتنفيذ والتحديات الناشئة'}</h2><span class="sp row">${fb(d, 'summary', 'الخلاصة الكمية')}${ed ? btn('tlExtra', 'تعديل', 'edit', { id: d.id, cls: 'ghost mini' }) : ''}</span></header>
    <dl class="tlinfo">${sums(d).map(([a, b]) => h`<div><dt>${a}</dt><dd class="num">${b}</dd></div>`)}</dl><small class="mut">تُحسب الأعداد تلقائيًا من الجداول${d.kind === 't2' ? '، وغير المنفذ والفجوة من «بوصلة الدعم» المرتبطة' : ''}.</small>
    <div class="tlx"><div><b>${d.kind === 't1' ? 'أبرز التحديات المتوقعة' : 'أبرز التحديات الناشئة أثناء التنفيذ'}</b><p>${X.challenges || '—'}</p></div>${d.kind === 't1' ? h`<div><b>باركود خطة التحسين</b>${X.barcode ? h`<p><a href="${X.barcode}" target="_blank" rel="noopener">${X.barcode}</a></p><span class="tlqr" data-qr="${X.barcode}"></span>` : h`<p>—</p>`}</div>` : ''}</div></section>`;
  const sg = d.sign || {}, slot = (k, t, who) => { const x = sg[k]; return h`<div class="tlsg"><b>${t}</b>${x ? h`<img class="sgi" src="${x.img}" alt="توقيع ${x.name}"><small class="mut">${x.name}، ${fmt(x.at)}</small>` : who ? btn('tlSign', k === 'principal' ? 'التوقيع والاعتماد' : 'توقيعي', 'edit', { id: d.id, cls: 'gold mini' }) : h`<span class="mut sm">${k === 'principal' && !d.share ? 'لم تُرسل للمديرة بعد' : 'بانتظار التوقيع'}</span>`}</div>`; };
  const signT = h`<section class="card tlb"><header>${ic('edit')}<h2>التوقيعات</h2><span class="sp row">${fb(d, 'signs', 'التوقيعات')}${ed ? h`${btn('tlShare', d.share ? 'إلغاء الإرسال للمديرة' : 'إرسال للمديرة للتوقيع والاعتماد', d.share ? 'x' : 'go', { id: d.id, cls: d.share ? 'ghost mini' : 'gold mini' })}${btn('tlSigns', 'تعديل', 'edit', { id: d.id, cls: 'ghost mini' })}` : ''}</span></header><dl class="tlinfo"><div><dt>اسم مدير/ة المدرسة</dt><dd>${d.signs?.principal || school().principal || '—'}</dd></div><div><dt>اسم مقدّم/ة خدمة الدعم المدرسي</dt><dd>${I.provider || '—'}</dd></div></dl>
    ${ed && d.share ? h`<p class="tlo calm">${ic('go')}أُرسلت للمديرة، وتظهر لها في «أدوات الدعم» للاطلاع والتوقيع والاعتماد.</p>` : ''}
    <div class="g2 tlsgs">${slot('principal', 'اعتماد مديرة المدرسة', can('principal') && d.share)}${slot('observer', 'توقيع مشرف التنفيذ', can('observer'))}</div></section>`;
  return h`<section class="card tlh"><header><button class="icb" data-act="tlBack" aria-label="العودة إلى قائمة الأدوات">${ic('back')}</button><span class="tli">${ic(K.icon)}</span><div class="grow"><h1>${d.title}</h1><small class="mut">${K.name}: ${K.sub}</small></div>
    <span class="sp row"><span class="seg tllay" role="group" aria-label="طريقة عرض الجداول">${[['v', 'عمودي', 'table'], ['h', 'أفقي', 'layers']].map(([k, t, i]) => h`<button data-act="tlLay" data-id="${k}" aria-pressed="${String(ui.lay === k)}">${ic(i)}${t}</button>`)}</span>${expBtns('tlPdf', 'تصدير', { id: d.id, fmts: ['word', 'pdf'] })}${ed ? h`${btn('tlRename', 'تغيير العنوان', 'edit', { id: d.id, cls: 'ghost mini' })}<button class="icb" data-act="tlDel" data-id="${d.id}" aria-label="حذف الوثيقة">${ic('trash')}</button>` : ''}</span></header>
    ${o.length ? h`<p class="tlo">${ic('chat')}${ed ? `لديك ${cnt(o.length, 'ملاحظة واحدة', 'ملاحظتان', 'ملاحظات', 'ملاحظة')} من مشرف التنفيذ لم تُعالج. تجدينها عند البنود المعلَّمة.` : `${cnt(o.length, 'ملاحظة واحدة لم تُعالج', 'ملاحظتان لم تُعالجا', 'ملاحظات لم تُعالج', 'ملاحظة لم تُعالج')} بعد.`}</p>` : can('observer') ? h`<p class="tlo calm">${ic('chat')}للمشاهدة فقط. اضغط «تغذية راجعة» بجانب أي بند لكتابة ملاحظتك عليه.</p>` : ''}</section>
    ${infoT}${levT}${secs}${sumT}${signT}`;
}
function page() { const d = ui.id && get('tools', ui.id); if (ui.id && !d) ui.id = null; return d ? docView(d) : list(); }
async function fillQr() { const E = $$('#view .tlqr[data-qr]'); if (!E.length) return; try { const { qrSvg } = await import('./qrsign.js'); for (const e of E) e.innerHTML = await qrSvg(e.dataset.qr); } catch { /* الرابط يكفي */ } }
export const views = { tools: { html: page, ready: () => fillQr() } };

// ───── الحفظ ─────
const save = async (id, fn) => { const d = structuredClone(get('tools', id)); fn(d); const { id: _, owner, created, updated, author, authorRole, ...data } = d; await api.patch('tools', id, data); refresh(); };
const rowFields = (s, r = {}) => s.cols.map(([k, l, , t]) => Array.isArray(t) ? { k, label: l, type: 'select', options: ['', ...t].map(x => [x, x || '—']), value: r[k] || '' } : t === 'long' ? { k, label: l, type: 'textarea', rows: 3, value: r[k] || '', mic: 1 } : t === 'date' ? { k, label: l, type: 'date', value: r[k] || '' } : t === 'num' ? { k, label: l, type: 'number', value: r[k] ?? '', attr: { min: 0 } } : { k, label: l, value: r[k] || '' });
const blank = k => ({ kind: k, title: `${KINDS[k].name} ${yearNow()}هـ`, year: yearNow(), info: { school: school().name || '', provider: school().supervisor || S.me?.name || '', mode: 'حضوري', building: 'حكومي' }, levels: {}, rows: Object.fromEntries(SECS[k].map(s => [s.k, (s.seed || []).map(x => ({ id: uid(), source: x }))])), extra: {}, signs: { principal: school().principal || '' } });

// ───── قراءة ملف جاهز: Word أو PowerPoint أو PDF ─────
const CDN = 'https://cdn.jsdelivr.net/npm/';
const clean = s => String(s || '').replace(/[\u200e\u200f]/g, '').replace(/\(shared with the row above\)/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
async function tablesOf(file, onProg) {
  const name = file.name || '';
  if (/\.pdf$/i.test(name) || /pdf/.test(file.type || '')) return pdfTables(file, onProg);
  const { lib } = await import('../ui.js'), Z = await lib(CDN + 'jszip@3.10.1/dist/jszip.min.js', 'JSZip');
  let zip; try { zip = await Z.loadAsync(await file.arrayBuffer()); } catch { throw new Error('تعذر فتح الملف. ارفعي ملف Word (docx) أو PowerPoint (pptx) أو PDF.'); }
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', A = 'http://schemas.openxmlformats.org/drawingml/2006/main', T = [];
  const grab = (xml, NS, tbl, tr, tc, p, t) => { const doc = new DOMParser().parseFromString(xml, 'application/xml');
    for (const tb of doc.getElementsByTagNameNS(NS, tbl)) { if (tb.parentNode.closest?.(tbl)) continue; const R = [];
      for (const r of [...tb.getElementsByTagNameNS(NS, tr)].filter(r => r.parentNode === tb)) { const cells = [];
        for (const c of [...r.getElementsByTagNameNS(NS, tc)].filter(c => c.parentNode === r)) { const txt = [...c.getElementsByTagNameNS(NS, p)].map(q => [...q.getElementsByTagNameNS(NS, t)].map(x => x.textContent).join('')).filter(x => x.trim()).join('\n');
          const span = +(c.getElementsByTagNameNS(NS, 'gridSpan')[0]?.getAttributeNS(NS, 'val') || c.getAttribute('gridSpan') || 1); cells.push(clean(txt)); for (let i = 1; i < span; i++) cells.push(''); }
        R.push(cells); }
      T.push(R); } };
  if (zip.file('word/document.xml')) grab(await zip.file('word/document.xml').async('string'), W, 'tbl', 'tr', 'tc', 'p', 't');
  else { const S2 = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]); if (!S2.length) throw new Error('لم أجد في الملف جداول. ارفعي ملف Word أو PowerPoint أو PDF للأداة.'); for (const n of S2) grab(await zip.file(n).async('string'), A, 'tbl', 'tr', 'tc', 'p', 't'); }
  return T;
}
// PDF: حدود خلايا الجداول (خطوطها) تحدد الصفوف والأعمدة، والنص يوزع عليها
async function pdfTables(file, onProg) {
  const { pdfPages, fixText } = await import('../pdf.js'), P = await pdfPages(file, onProg, true), T = [];
  const glue = it => { const L = []; for (const i of [...it].sort((a, b) => b.y - a.y || b.x - a.x)) { const l = L.find(l => Math.abs(l.y - i.y) < 3); l ? l.i.push(i) : L.push({ y: i.y, i: [i] }); }
    return clean(L.map(l => { let s = '', prev = null; for (const i of l.i.sort((a, b) => b.x - a.x)) { s += prev && prev.x - (i.x + i.w) > 2.2 ? ' ' + i.s : i.s; prev = i; } return fixText(s).replace(/[\u064b-\u064d](?=[\u0621-\u064a])/g, ''); }).reduce((a, l) => !a ? l : a + (/^\s*(?:\d{1,2}\s*[-.)]|[•·▪●-])/.test(l) ? '\n' : ' ') + l, '')); };
  const uniq = (A, tol = 2) => A.sort((a, b) => b - a).filter((v, k, a) => !k || Math.abs(a[k - 1] - v) > tol);
  for (const page of P) {
    const Hs = page.Hs || [], Vs = page.Vs || [], grid = Hs.length > 3 && Vs.length > 3;
    if (!grid) { T.push(...page.map(i => [[i.s]])); continue; }
    // كل نص: صفه بين خطين أفقيين، وخليته بين خطين عموديين عند ارتفاعه
    const rows = new Map();
    for (const i of page) {
      const yc = i.y + (i.fs || 10) * .35, xc = i.x + i.w / 2;
      const V = uniq(Vs.filter(v => v.y0 - 1 <= yc && v.y1 + 1 >= yc).map(v => v.x)); if (V.length < 2 || xc > V[0] || xc < V.at(-1)) { const k = 'p' + Math.round(i.y); rows.set(k, rows.get(k) || { y: i.y, sig: 'p', cells: [[]] }); rows.get(k).cells[0].push(i); continue; }
      const top = Hs.filter(h => h.y > yc && h.x0 - 1 <= xc && h.x1 + 1 >= xc).map(h => h.y).sort((a, b) => a - b)[0] ?? 9999, bot = Hs.filter(h => h.y < yc && h.x0 - 1 <= xc && h.x1 + 1 >= xc).map(h => h.y).sort((a, b) => b - a)[0] ?? -1;
      const c = V.filter(x => x > xc).length - 1, sig = V.map(x => Math.round(x / 3)).join(','), k = sig + '|' + Math.round(top);
      const r = rows.get(k) || { y: top, bot, sig, n: V.length - 1, cells: Array.from({ length: V.length - 1 }, () => []) }; r.cells[c]?.push(i); rows.set(k, r);
    }
    // صفوف الصفحة من الأعلى، والجدول يتغير حين يتغير توزيع الأعمدة
    let cur = null, sig = null;
    for (const r of [...rows.values()].sort((a, b) => b.y - a.y)) { if (r.sig === 'p') { cur = null; sig = null; continue; }
      const v = r.cells.map(glue); if (!v.some(Boolean)) continue;
      if (r.sig !== sig) { cur = []; T.push(cur); sig = r.sig; } cur.push(v); }
  }
  return T;
}
const key = s => normA(s).replace(/[\s()/%:،.-]/g, '');
const like = (a, b) => !!a && !!b && (a === b || (b.length >= 3 && (a.startsWith(b) || b.startsWith(a.slice(0, Math.min(a.length, 6))))));
/** يطابق جداول الملف بأقسام الأداة والبيانات الأساسية والمستويات */
export function mapTables(T, kind) {
  const out = { info: {}, levels: {}, rows: {}, extra: {}, signs: {} }, cells = T.flatMap(t => t), labs = INFO[kind].map(([k, l]) => [k, key(l).slice(0, 8)]);
  // البيانات الأساسية: العنوان في خلية والقيمة تحتها أو بجانبها
  T.forEach(R => R.forEach((row, i) => row.forEach((c, j) => { const kc = key(c); if (!kc) return; const L = labs.find(([, l]) => kc.startsWith(l) || (kc.length >= 5 && l.startsWith(kc.slice(0, 8)))); if (!L || out.info[L[0]]) return;
    const below = R[i + 1]?.[j], side = row[j + 1], isLab = x => labs.some(([, l]) => key(x).startsWith(l));
    const v = below && !isLab(below) ? below : side && !isLab(side) ? side : ''; if (v && !/^\(?shared/.test(v)) out.info[L[0]] = v.replace(/^أ\.\s*/, 'أ. '); })));
  if (out.info.date) out.info.date = dateOf(out.info.date) || '';
  // المستويات: الأرقام بعد عناوينها بالترتيب
  if (kind === 't1') { const flat = cells.flat(), num = i => { for (let j = i + 1; j < Math.min(flat.length, i + 5); j++) if (flat[j] && !/[\u0621-\u064a]{3}/.test(flat[j].replace(/(قراءة|العلوم|الرياضيات)/g, ''))) return flat[j]; return ''; };
    const at = (re, n = 0) => { let k = -1; for (let i = 0; i < flat.length; i++) if (re.test(flat[i] || '')) { if (n-- === 0) { k = i; break; } } return k; };
    const si = at(/التقويم المدرسي الذاتي/), ei = at(/التقويم المدرسي الخارجي/); if (si >= 0) out.levels.self_all = num(si); if (ei >= 0) out.levels.ext_all = num(ei);
    const t0 = at(/^التعليم والتعلم$/), o0 = at(/^نواتج التعلم$/), t1 = at(/^التعليم والتعلم$/, 1), o1 = at(/^نواتج التعلم$/, 1), nf = at(/^نافس$/), th = at(/^التحصيلي$/);
    if (t0 >= 0) out.levels.self_tea = num(t0); if (o0 >= 0) out.levels.self_out = num(o0); if (t1 >= 0) out.levels.ext_tea = num(t1); if (o1 >= 0) out.levels.ext_out = num(o1);
    if (nf >= 0) out.levels.nafs = flat[nf + 1] || ''; if (th >= 0) out.levels.tahsili = flat[th + 1] || ''; }
  // الأقسام: جدول عنوانه يطابق أعمدة القسم، وصفوفه بعده
  for (const R of T) { const H = (R[0] || []).map(key);
    for (const s of SECS[kind]) { const idx = s.cols.map(c => { const k = key(c[1]); return H.findIndex(x => like(k, x) || like(x, k)); }); if (idx.filter(x => x >= 0).length < Math.max(2, Math.ceil(s.cols.length * .6))) continue;
      const rows = out.rows[s.k] ||= []; let prev = null;
      for (const r of R.slice(1)) { if (r.map(key).join('') === H.join('')) continue; const o = { id: uid() }; s.cols.forEach((c, j) => { o[c[0]] = idx[j] >= 0 ? clean(r[idx[j]] || '') : ''; });
        // الخلايا المدمجة: الأولوية والموضوع يمتدان من الصف السابق
        if (prev && (s.k === 'plan' || s.k === 'needs') && !o[s.cols[0][0]] && !o.topic) { o[s.cols[0][0]] = prev[s.cols[0][0]]; o.topic = prev.topic; }
        for (const c of s.cols) { if (c[3] === 'date') o[c[0]] = dateOf(o[c[0]]) || o[c[0]]; if (c[3] === 'num') { const n = /\d+/.exec(AR(o[c[0]])); o[c[0]] = n ? +n[0] : ''; } if (Array.isArray(c[3]) && o[c[0]]) { const m = c[3].find(x => normA(x).replace(/\s/g, '').startsWith(normA(o[c[0]]).replace(/\s/g, '').slice(0, 5)) || normA(o[c[0]]).includes(normA(x))); if (m) o[c[0]] = m; } }
        if (s.cols.slice(1).some(c => o[c[0]])) { rows.push(o); prev = o; } }
      break; } }
  // الخلاصة والتوقيعات
  T.forEach(R => R.forEach((row, i) => row.forEach((c, j) => { const k = key(c);
    if (/^ابرزالتحديات/.test(k)) { const v = R[i + 1]?.[j]; if (v && !/^\(?shared/.test(v)) out.extra.challenges = v; }
    if (/^اسممدير/.test(k)) { const v = c.split(/[:：]/).slice(1).join(':').trim() || row[j + 1]; if (v && !/التوقيع/.test(v)) out.signs.principal = v; }
    if (/باركود/.test(k)) { const v = R[i + 1]?.[j]; if (v && /^https?:\/\//.test(v)) out.extra.barcode = v; } })));
  return out;
}

// ───── التصدير: Word وPDF من مواصفات واحدة ─────
export function spec(d) {
  const I = d.info || {}, K = KINDS[d.kind], pairs = L => { const R = []; for (let i = 0; i < L.length; i += 2) R.push([L[i][0], L[i][1], L[i + 1]?.[0] || '', L[i + 1]?.[1] ?? '']); return R; };
  const info = INFO[d.kind].map(([k, l, t]) => [l, t === 'date' ? (I[k] ? fmt(I[k]) : '') : I[k] || '']);
  const parts = [h`<h3>البيانات الأساسية</h3>`, { head: ['البيان', 'القيمة', 'البيان', 'القيمة'], w: [22, 28, 22, 28], rows: pairs(info) }];
  if (d.kind === 't1') parts.push(h`<h3>مستوى المدرسة في التقويم المدرسي والاختبارات الوطنية</h3>`, { head: ['البيان', 'القيمة', 'البيان', 'القيمة'], w: [26, 24, 26, 24], rows: pairs(LEVELS.map(([k, l]) => [l, d.levels?.[k] ?? ''])) });
  for (const s of SECS[d.kind]) { const R = d.rows?.[s.k] || []; parts.push(h`<h3>${s.n}. ${s.title}${s.q ? ` (${s.q})` : ''}</h3>`, { head: s.cols.map(c => c[1]), w: s.cols.map(c => c[2]), rows: R.length ? R.map(r => s.cols.map(c => cellX(c, r[c[0]]))) : [s.cols.map(() => '')] }); }
  parts.push(h`<h3>${d.kind === 't1' ? 'الخلاصة الكمية للتخطيط والتحديات المتوقعة' : 'الخلاصة الكمية للتنفيذ والتحديات الناشئة'}</h3>`, { head: ['البيان', 'العدد', 'البيان', 'العدد'], w: [30, 20, 30, 20], rows: pairs(sums(d)) },
    { head: [d.kind === 't1' ? 'أبرز التحديات المتوقعة' : 'أبرز التحديات الناشئة أثناء التنفيذ', ...(d.kind === 't1' ? ['رابط خطة التحسين'] : [])], w: d.kind === 't1' ? [65, 35] : [100], rows: [[d.extra?.challenges || '', ...(d.kind === 't1' ? [d.extra?.barcode || ''] : [])]] },
    { head: ['اسم مدير/ة المدرسة', 'التوقيع', 'اسم مقدّم/ة خدمة الدعم المدرسي', 'التوقيع'], w: [30, 20, 30, 20], rows: [[d.signs?.principal || school().principal || '', '', I.provider || '', '']] });
  return { title: d.title, sub: `${K.name}: ${K.sub}`, name: d.title, parts };
}

export const acts = {
  tlKind: e => { ui.kind = e.dataset.id; refresh(); },
  tlLay: e => { ui.lay = e.dataset.id === 'h' ? 'h' : 'v'; try { localStorage.setItem('sanad-tl-lay', ui.lay); } catch { /* اختياري */ } refresh(); },
  tlOpen: e => { ui.id = e.dataset.id; refresh(); scrollTo(0, 0); },
  tlBack: () => { ui.id = null; refresh(); },
  tlNew: e => { const k = e.dataset.v || ui.kind, b = blank(k); formBox(`${KINDS[k].name} جديدة`, [{ k: 'title', label: 'العنوان', req: 1, full: 1, value: b.title }, ...(k === 't2' && docs('t1').length ? [{ k: 'link', label: `ربطها بـ «${KINDS.t1.name}» لحساب غير المنفذ والفجوة`, type: 'select', options: [['', 'بدون ربط'], ...docs('t1').map(x => [x.id, x.title])], value: docs('t1')[0]?.id || '' }] : [])], async v => {
    const src = v.link && get('tools', v.link); if (src) { b.info = { ...b.info, ...Object.fromEntries(['school', 'code', 'building', 'stage', 'mode', 'provider'].map(x => [x, src.info?.[x] || b.info[x] || ''])) }; b.rows.impact = (src.rows?.needs || []).map(r => ({ id: uid(), topic: r.topic || '' })); }
    const r = await api.put('tools', { ...b, title: v.title, link: v.link || '' }); ui.id = r.id; ui.kind = k; toast('أُنشئت. عبّئي البنود، وتُحفظ مباشرة.'); refresh(); }, { ok: 'إنشاء' }); },
  tlUp: e => { const k = e.dataset.v || ui.kind; formBox(`رفع ملف «${KINDS[k].name}»`, [{ k: 'f', label: 'الملف (Word أو PDF أو PowerPoint)', type: 'file', accept: DOCX + ',.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation', req: 1 }], async (v, say) => {
    say('جارٍ قراءة الملف…'); const f = v.f[0], T = await tablesOf(f, say), m = mapTables(T, k), n = SECS[k].map(s => [s, (m.rows[s.k] || []).length]), total = n.reduce((a, [, x]) => a + x, 0), infoN = Object.values(m.info).filter(Boolean).length;
    if (!total && !infoN) throw new Error('لم أجد في الملف بنود الأداة. تأكدي أنه ملف الأداة نفسها بجداولها، والأدق أن ترفعيه Word.');
    setTimeout(() => { const b = blank(k), M = modal('مراجعة ما قُرئ من الملف', h`<p class="lead">قرأت المنصة من «${f.name}»:</p><ul class="tlrev"><li>${ic('file')}البيانات الأساسية: ${infoN} من ${INFO[k].length}</li>${k === 't1' ? h`<li>${ic('chart')}المستويات: ${Object.values(m.levels).filter(Boolean).length} من ${LEVELS.length}</li>` : ''}${n.map(([s, x]) => h`<li>${ic('table')}${s.title}: ${cnt(x, 'صف واحد', 'صفان', 'صفوف', 'صفًا')}</li>`)}<li>${ic('bulb')}التحديات: ${m.extra.challenges ? 'وُجدت' : 'لم تُوجد'}</li></ul><p class="mut">تُحفظ وثيقة جديدة، وتراجعين كل بند وتعدّلينه بعدها. ${/\.pdf$/i.test(f.name) ? 'ملف PDF قد تتداخل فيه بعض الأعمدة، فراجعي الجداول جيدًا.' : ''}</p><div class="fld"><label for="tlt">العنوان</label><input id="tlt" value="${f.name.replace(/\.(docx|pptx|pdf)$/i, '')}"></div><div class="acts"><button class="btn" data-ok>${ic('check')}حفظ الوثيقة</button><button class="btn ghost" data-x>إلغاء</button></div>`, { wide: true });
      $('[data-ok]', M.el).onclick = async ev => { ev.target.disabled = true; try { const r = await api.put('tools', { ...b, title: $('#tlt', M.el).value.trim() || b.title, info: { ...b.info, ...Object.fromEntries(Object.entries(m.info).filter(([, x]) => x)) }, levels: m.levels, rows: { ...b.rows, ...Object.fromEntries(Object.entries(m.rows).filter(([, x]) => x.length)) }, extra: m.extra, signs: { ...b.signs, ...m.signs }, source: f.name }); M.close(); ui.id = r.id; ui.kind = k; toast('حُفظت الوثيقة من الملف'); refresh(); } catch (x) { ev.target.disabled = false; toast(x.message, 'bad'); } }; }, 50);
  }, { ok: 'قراءة الملف', intro: 'ارفعي ملف الأداة كما هو، فتُقرأ البيانات الأساسية والجداول والخلاصة، وتراجعينها قبل الحفظ.' }); },
  tlRename: e => { const d = get('tools', e.dataset.id); formBox('عنوان الوثيقة', [{ k: 'title', label: 'العنوان', req: 1, full: 1, value: d.title }], v => save(d.id, x => { x.title = v.title; })); },
  tlDel: async e => { const d = get('tools', e.dataset.id); if (!await confirmBox('حذف الوثيقة', `ستُحذف «${d.title}» وكل التغذية الراجعة عليها نهائيًا.`, 'حذف نهائي')) return; await api.del('tools', d.id); ui.id = null; toast('حُذفت الوثيقة'); refresh(); },
  tlInfo: e => { const d = get('tools', e.dataset.id); formBox('البيانات الأساسية', [...INFO[d.kind].map(([k, l, t]) => Array.isArray(t) ? { k, label: l, type: 'select', options: ['', ...t].map(x => [x, x || '—']), value: d.info?.[k] || '' } : t === 'date' ? { k, label: l, type: 'date', value: d.info?.[k] || '' } : { k, label: l, value: d.info?.[k] || '' }), ...(d.kind === 't2' ? [{ k: 'link', label: `مرتبطة بـ «${KINDS.t1.name}»`, type: 'select', options: [['', 'بدون ربط'], ...docs('t1').map(x => [x.id, x.title])], value: d.link || '' }] : [])], v => save(d.id, x => { const { link, ...rest } = v; x.info = rest; if (d.kind === 't2') x.link = link; }), { wide: true }); },
  tlLevels: e => { const d = get('tools', e.dataset.id); formBox('مستوى المدرسة في التقويم والاختبارات الوطنية', LEVELS.map(([k, l]) => ({ k, label: l, value: d.levels?.[k] ?? '', ...(k === 'nafs' ? { type: 'textarea', rows: 2 } : {}) })), v => save(d.id, x => { x.levels = v; }), { wide: true }); },
  tlLevelsFill: async e => { const d = get('tools', e.dataset.id), last = t => all('reports').filter(r => r.type === t && r.status !== 'draft').sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
    const dom = (r, re) => { const R = (r?.rows || []).filter(x => re.test(x.domain || '')); return R.length ? +(R.reduce((a, x) => a + (+x.score || 0), 0) / R.length).toFixed(2) : ''; }, all2 = r => r?.overall ?? (r?.rows?.length ? +(r.rows.reduce((a, x) => a + (+x.score || 0), 0) / r.rows.length).toFixed(2) : '');
    const s = last('self'), x = last('external'), n = last('nafs'); if (!s && !x && !n) throw new Error('لا توجد تقارير معتمدة في «تقارير التقويم» بعد.');
    await save(d.id, y => { y.levels = { ...y.levels, ...(s ? { self_all: all2(s), self_tea: dom(s, /التعليم والتعلم/), self_out: dom(s, /نواتج/) } : {}), ...(x ? { ext_all: all2(x), ext_tea: dom(x, /التعليم والتعلم/), ext_out: dom(x, /نواتج/) } : {}), ...(n ? { nafs: [...new Set(n.rows.map(r => r.subject).filter(Boolean))].map(u => { const R = n.rows.filter(r => r.subject === u); return `${u} ${+(R.reduce((a, r) => a + (+r.score || 0), 0) / R.length).toFixed(2)}`; }).join('، ') } : {}) }; }); toast('عُبّئت المستويات من تقارير سَنَد المعتمدة. راجعيها.'); },
  tlRowAdd: e => { const d = get('tools', e.dataset.id), s = sec(d, e.dataset.v); formBox(`إضافة صف: ${s.title}`, rowFields(s, s.k === 'needs' ? { rank: (d.rows?.needs?.length || 0) + 1 } : {}), v => save(d.id, x => { (x.rows[s.k] ||= []).push({ id: uid(), ...v }); }), { wide: true }); },
  tlRowEdit: e => { const d = get('tools', e.dataset.id), [k, rid] = e.dataset.v.split('|'), s = sec(d, k), r = d.rows[k].find(x => x.id === rid); formBox(`تعديل صف: ${s.title}`, rowFields(s, r), v => save(d.id, x => { Object.assign(x.rows[k].find(y => y.id === rid), v); }), { wide: true }); },
  tlRowDel: async e => { const d = get('tools', e.dataset.id), [k, rid] = e.dataset.v.split('|'); if (!await confirmBox('حذف الصف', 'سيُحذف هذا الصف من الجدول.', 'حذف')) return; await save(d.id, x => { x.rows[k] = x.rows[k].filter(y => y.id !== rid); }); },
  tlExtra: e => { const d = get('tools', e.dataset.id); formBox('الخلاصة والتحديات', [{ k: 'challenges', label: d.kind === 't1' ? 'أبرز التحديات المتوقعة' : 'أبرز التحديات الناشئة أثناء التنفيذ', type: 'textarea', rows: 4, value: d.extra?.challenges || '', mic: 1 }, ...(d.kind === 't1' ? [{ k: 'barcode', label: 'رابط خطة التحسين أو مصدر آخر (يظهر باركودًا)', type: 'url', value: d.extra?.barcode || '', ph: 'https://' }] : [])], v => { if (v.barcode && !/^https?:\/\//.test(v.barcode)) throw new Error('اكتبي رابطًا يبدأ بـ https://'); return save(d.id, x => { x.extra = { ...x.extra, ...v }; }); }, { wide: true }); },
  tlShare: async e => { const d = get('tools', e.dataset.id); if (!mineEdit(d)) return; await save(d.id, x => { x.share = !d.share; }); toast(d.share ? 'أُلغي الإرسال، ولم تعد الوثيقة تظهر للمديرة' : 'أُرسلت للمديرة، ويصلها تنبيه للتوقيع والاعتماد'); },
  tlSign: async e => { const d = get('tools', e.dataset.id), k = can('principal') ? 'principal' : 'observer'; const img = await signPad(k === 'principal' ? 'اعتماد مديرة المدرسة' : 'توقيع مشرف التنفيذ', d.title); if (!img) return; try { await api.signTool(d.id, img); toast(k === 'principal' ? 'اعتُمدت الوثيقة بتوقيعك' : 'حُفظ توقيعك على الوثيقة'); refresh(); } catch (x) { toast(/function|does not exist|42883/i.test(x.message || '') ? 'التوقيع يُفعَّل بعد تحديث قاعدة البيانات.' : x.message, 'bad'); } },
  tlSigns: e => { const d = get('tools', e.dataset.id); formBox('التوقيعات', [{ k: 'principal', label: 'اسم مدير/ة المدرسة', value: d.signs?.principal || school().principal || '' }], v => save(d.id, x => { x.signs = v; })); },
  tlPdf: async e => { const d = get('tools', e.dataset.id); toast('جارٍ إعداد الملف…'); await exportPdf(spec(d)); },
  // ───── التغذية الراجعة ─────
  tlNotes: e => notesBox(e.dataset.id, e.dataset.v, e.dataset.tip || e.getAttribute('aria-label')?.replace('التغذية الراجعة: ', '') || ''),
};
function notesBox(id, item, label) {
  const d = get('tools', id), N = notesOf(id, item), ed = mineEdit(d), obs = can('observer');
  const m = modal(`التغذية الراجعة: ${label}`, h`${N.length ? h`<ul class="tlnotes">${N.map(n => h`<li class="${n.authorRole === 'observer' ? 'obs' : 'rep'} ${n.done ? 'done' : ''}"><div class="row"><b>${n.author || ''}</b><small class="mut">${n.authorRole === 'observer' ? 'مشرف التنفيذ' : 'مقدّمة الدعم'} · ${ago(n.created)}</small>${n.done ? tag('تمت المعالجة', 'g') : ''}<span class="sp row">${ed && n.authorRole === 'observer' ? h`<button class="btn ghost mini" data-nd="${n.id}">${ic('check')}${n.done ? 'إلغاء المعالجة' : 'تمت المعالجة'}</button>` : ''}${n.owner === S.me.id || ed ? h`<button class="icb" data-nx="${n.id}" aria-label="حذف الملاحظة">${ic('trash')}</button>` : ''}</span></div><p>${n.text}</p></li>`)}</ul>` : h`<p class="mut">لا توجد تغذية راجعة على هذا البند بعد.</p>`}
    ${obs || ed ? h`<div class="fld full"><label for="tln">${obs ? 'تغذيتك الراجعة على هذا البند' : 'ردّك على الملاحظة'}</label><textarea id="tln" rows="3" placeholder="${obs ? 'اكتب ملاحظتك أو اقتراحك…' : 'اكتبي ردّك…'}"></textarea></div><div class="acts"><button class="btn" data-send>${ic('chat')}إرسال</button><button class="btn ghost" data-x>إغلاق</button></div>` : ''}`, { wide: true });
  const re = () => { m.close(); setTimeout(() => notesBox(id, item, label), 30); };
  m.el.addEventListener('click', async ev => { const t = ev.target.closest('[data-send],[data-nd],[data-nx]'); if (!t) return; t.disabled = true;
    try { if (t.hasAttribute('data-send')) { const v = $('#tln', m.el).value.trim(); if (!v) { t.disabled = false; return toast('اكتبي الملاحظة أولًا', 'bad'); } await api.put('tool_notes', { tool: id, item, label, text: v }); toast('أُرسلت'); re(); }
      else if (t.dataset.nd) { const n = get('tool_notes', t.dataset.nd); await api.patch('tool_notes', n.id, { done: !n.done }); re(); }
      else if (t.dataset.nx && await confirmBox('حذف الملاحظة', 'ستُحذف الملاحظة نهائيًا.', 'حذف')) { await api.del('tool_notes', t.dataset.nx); re(); } else t.disabled = false; } catch (x) { t.disabled = false; toast(x.message, 'bad'); } });
  return m;
}
