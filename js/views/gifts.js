// هديتي: أوراق A4 جاهزة للطباعة تحمل اسم صاحبتها وشعار سَنَد
import { h, raw, ic, $, $$, btn, head, toast, LOGO, modal, put, fmtS, confirmBox, pickDate, day as dayOf, iso as isoOf, wd, hij, greg, dateHint, today } from '../ui.js';
import { meetEvents } from '../remind.js';
import { all, S, school } from '../store.js';
import { sheets, canPrint } from '../pdf.js';
import { dayInfo, monthDays, monthName, hijriSpan, schoolMonths, DAYK, MOON as MN } from '../cal.js';
import { ROLES } from '../data.js';
import { refresh } from './home.js';
const THEME = { em: ['زمردي', '#0c3b43', '#0d7a60', '#e6f3ee', '#c9a24a'], sky: ['سماوي', '#173a63', '#2f6fb0', '#e6eef8', '#d0a24a'], rose: ['وردي ترابي', '#5b2d3d', '#a7566f', '#f7eaee', '#c79a56'], plum: ['بنفسجي هادئ', '#37305f', '#6b5da8', '#eeebf8', '#c9a24a'] };
const MOON = raw(MN);
const SIZE = { A4: ['A4، المقاس المعتاد', [210, 297]], A3: ['A3، كبير للتعليق على الحائط', [297, 420]], B5: ['B5، دفتر متوسط', [176, 250]], A5: ['A5، مفكرة يد', [148, 210]], A6: ['A6، مفكرة جيب', [105, 148]], two: ['ورقتان A5 في كل ورقة A4', [148, 210]] };
const opt = (onPage, print) => ({ size: SIZE[ui.sz][1], two: ui.sz === 'two', onPage, print });
const szn = () => ui.sz === 'two' ? 'A5 مزدوج' : ui.sz;
const ui = { sz: 'A4', th: 'em', name: null, mo: null, col: '#e05a8a', calOpen: false };
const DL = 'التاريخ ...... / ...... / ...... هـ  الموافق ...... / ...... / ...... م';
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const obs = () => S.me.role === 'observer';
const nm = () => ui.name ?? S.me.name, ttl = () => obs() ? nm() : `أ. ${nm()}`;
const leaf = (x, y, r, s, c, o) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="${c}" fill-opacity="${o}"/>`;
const corner = t => raw(`<div class="gl"><svg viewBox="0 0 300 200" width="300" height="200" aria-hidden="true">${leaf(40, 210, -18, 3.4, t[2], .13)}${leaf(110, 212, 12, 4.2, t[4], .14)}${leaf(180, 212, -10, 2.8, t[2], .1)}${leaf(240, 212, 18, 2.2, t[4], .1)}</svg></div>`);
const sheet = (title, sub, body, { land, cls = '' } = {}) => { const t = THEME[ui.th]; return h`<div class="gp ${land ? '' : 'port'} ${cls}" style="--a:${t[1]};--b:${t[2]};--s:${t[3]};--g:${t[4]}">${corner(t)}<div class="gh"><div><b class="gt">${title}</b><span>${sub}</span></div><div class="gn"><div><b>${ttl()}</b><span>${S.me.subject || ROLES[S.me.role]}</span></div><i>${LOGO}</i></div></div><div class="gb">${body}</div><div class="gf"><span>سَنَد | للدعم المدرسي</span><span>${S.quote?.text || 'من التشخيص إلى التحسين، ومن الدعم إلى التميز'}</span></div></div>`; };
const lines = (n, c = '', k = '') => h`<div class="ln ${c}" data-k="${k}">${Array.from({ length: n }, () => h`<i></i>`)}</div>`;
const box = (t, body, c = '') => h`<div class="bx ${c}"><b>${t}</b>${body}</div>`;
// جدول العادات: شبكة ثابتة، عمود للعادة وثلاثون عمودًا للأيام، وثمانية صفوف متساوية لا تتراكب
const habits = () => h`<div class="hg" data-k="hab" data-sel="i.hn"><b class="hh">العادة</b>${Array.from({ length: 30 }, (_, i) => h`<b>${i + 1}</b>`)}${Array.from({ length: 8 }, () => h`<i class="hn"></i>${Array.from({ length: 30 }, () => h`<i></i>`)}`)}</div>`;
const tbl = (hd, n, w, first = () => '') => h`<table class="tb"><colgroup>${w.map(x => h`<col style="width:${x}%">`)}</colgroup><thead><tr>${hd.map(x => h`<th>${x}</th>`)}</tr></thead><tbody>${Array.from({ length: n }, (_, i) => h`<tr>${hd.map((_, j) => h`<td>${j ? '' : first(i)}</td>`)}</tr>`)}</tbody></table>`;
const key = (dual, a = '', b = '9') => { const hd = P().hide, mine = [...new Map(P().ev.filter(e => e.s <= b && (e.e || e.s) >= a).map(e => [e.t + e.c, e])).values()].slice(0, 8); return h`<div class="ky">${dual ? h`<span class="kdu"><b>12</b>ميلادي</span><span class="kdu"><em>12</em>هجري</span>` : ''}${['study', 'holiday', 'exam', 'own'].filter(k => !hd[k]).map(k => h`<span><i class="y-${k}" style="${pst(P().col[k])}"></i>${DAYK[k]}</span>`)}${mine.map(e => h`<span><i class="y-me" style="${pst(e.c)}"></i>${e.t}</span>`)}${hd.ram ? '' : h`<span>${MOON}رمضان</span>`}</div>`; };
const month = d => { const y = d.getFullYear(), m = d.getMonth(), { off, D } = monthDays(y, m), E = all('events'); const rows = Math.ceil((off + D.length) / 7); return sheet(`${monthName(d)} ${y}`, hijriSpan(y, m), h`<div class="mg" style="--r:${rows}">${WD.map(w => h`<b class="w">${w}</b>`)}${Array.from({ length: off }, () => h`<span class="e"></span>`)}${D.map(x => { const i = dinfo(x, E); return h`<span class="y-${i.kind}" style="${i.st}"><b>${x.getDate()}</b><small>${i.hd}${i.ram ? h`${MOON}` : ''}</small><em>${i.label}</em></span>`; })}</div>${key(false, `${y}-${String(m + 1).padStart(2, '0')}-01`, `${y}-${String(m + 1).padStart(2, '0')}-31`)}`, { land: 1 }); };
const year = () => { const M = schoolMonths(), E = all('events'); return sheet('تقويم العام الدراسي', `${school().year ? school().year + ' هـ، ' : ''}${M[0].getFullYear()} – ${M[11].getFullYear()} م`, h`<div class="yg">${M.map(d => { const { off, D } = monthDays(d.getFullYear(), d.getMonth()); return h`<div><b>${monthName(d)} <small>${d.getFullYear()}</small></b><i class="yh">${hijriSpan(d.getFullYear(), d.getMonth())}</i><div class="mini7">${['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'].map(w => h`<u>${w}</u>`)}${Array.from({ length: off }, () => h`<span></span>`)}${D.map(x => { const i = dinfo(x, E); return h`<span class="y-${i.kind}" style="${i.st}"><b>${x.getDate()}</b><i>${i.hd}</i></span>`; })}</div></div>`; })}</div>${key(true)}`); };
// ───── ما تكتبه صاحبة الأوراق وتقويمها الخاص: يُحفظ في هذا الجهاز والمتصفح فقط (localStorage)، ولا يُرسل إلى المنصة ─────
const HOURS = ['7:00', '8:00', '9:00', '10:00', '11:00', '12:00', '1:00', '2:00', '3:00', '4:00'], SITES = 18;
const TICK = raw('<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
const grid = (hd, w, rows) => h`<table class="tb"><colgroup>${w.map(x => h`<col style="width:${x}%">`)}</colgroup><thead><tr>${hd.map(x => h`<th>${x}</th>`)}</tr></thead><tbody>${rows.map(r => h`<tr>${r.map(c => h`<td><div class="cl">${c ?? ''}</div></td>`)}</tr>`)}</tbody></table>`;
let FILL = null, P0 = null, P0k = '';
const PK = () => 'sanad-gifts-' + (S.me?.id || 'me');
function P() { if (P0k !== PK()) { try { P0 = JSON.parse(localStorage.getItem(PK())) || {}; } catch { P0 = {}; } P0k = PK(); } P0.ev ||= []; P0.hide ||= {}; P0.f ||= {}; P0.col ||= {}; return P0; }
const save = () => { try { localStorage.setItem(PK(), JSON.stringify(P())); } catch { toast('تعذّر الحفظ في هذا المتصفح', 'bad'); } };
const PAL = [['#e05a8a', 'وردي'], ['#7c5cc4', 'بنفسجي'], ['#d64545', 'أحمر'], ['#e07b28', 'برتقالي'], ['#c99a1e', 'ذهبي'], ['#2e9d5b', 'أخضر'], ['#1a9aa0', 'فيروزي'], ['#3570c9', 'أزرق'], ['#7a6a5a', 'بني']];
const HEX = /^#[0-9a-f]{6}$/i;
const mix = (c, t, k) => { const a = c.slice(1).match(/../g).map(x => parseInt(x, 16)), b = t.slice(1).match(/../g).map(x => parseInt(x, 16)); return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const pst = c => HEX.test(c) ? `--yb:${mix(c, '#ffffff', .7)};--yc:${mix(c, '#000000', .45)}` : '';
const DEF = { study: '#5b8fd9', holiday: '#3aa874', exam: '#ec8a2c', own: '#d7aa2e', off: '#9aa7ad' };
const SHOW = [['study', 'الأيام الدراسية'], ['holiday', 'الإجازات'], ['exam', 'الاختبارات'], ['own', 'مواعيد المدرسة'], ['off', 'نهاية الأسبوع'], ['day', 'أسماء الأيام العالمية'], ['ram', 'هلال رمضان']];
/** لون اليوم بعد تخصيص صاحبة التقويم: مناسبتها الخاصة أولًا، ثم ألوان التقويم التي أبقتها ظاهرة */
function dinfo(x, E) {
  const i = dayInfo(x, E), hd = P().hide, me = P().ev.filter(e => e.s <= i.s && (e.e || e.s) >= i.s).at(-1);
  let label = i.label; if (hd.day && i.X.some(e => e.kind === 'day' && e.title === label)) label = '';
  return me ? { ...i, kind: 'me', st: pst(me.c), label: me.t, ram: i.ram && !hd.ram } : { ...i, kind: hd[i.kind] ? 'none' : i.kind, st: hd[i.kind] ? '' : pst(P().col[i.kind]), label, ram: i.ram && !hd.ram };
}
const G = {
  cover: ['غلاف المفكرة', 'باسمك وشعار سَنَد', 0, () => { const t = THEME[ui.th]; return h`<div class="gp port cov" style="--a:${t[1]};--b:${t[2]};--s:${t[3]};--g:${t[4]}">${raw(`<div class="cvl"><svg viewBox="0 0 794 500" width="794" height="500" aria-hidden="true">${[[60, -16, 8], [190, 14, 10.4], [330, -10, 7], [470, 12, 9.4], [610, -14, 7.6], [740, 12, 10]].map(([x, r, s], i) => leaf(x, 520, r, s, i % 2 ? t[4] : '#ffffff', i % 2 ? .2 : .09)).join('')}</svg></div>`)}${LOGO}<span class="c1">مفكرتي</span><b class="c2">${ttl()}</b><span class="c3">${S.me.subject || ROLES[S.me.role]}</span><i class="c4"></i><span class="c3">${school().year ? `العام الدراسي ${school().year} هـ` : ''}</span><span class="c5">سَنَد | للدعم المدرسي</span></div>`; }],
  year: ['تقويم العام في ورقة', 'الدراسة والإجازات والاختبارات بالألوان', 0, year],
  month: ['التقويم الشهري', 'شهر في كل ورقة مع التاريخ الهجري', 1, () => month(ui.mo ? new Date(ui.mo + '-01T00:00') : new Date(new Date().getFullYear(), new Date().getMonth(), 1))],
  week: ['المفكرة الأسبوعية', 'خمسة أيام وأولويات الأسبوع', 0, () => sheet('مفكرة الأسبوع', FILL?.date || 'من ...... / ...... / ...... هـ  إلى ...... / ...... / ...... هـ (الموافق ...... / ...... إلى ...... / ...... م)', h`${box('أولويات هذا الأسبوع', lines(3, 'ck', 'pri'), 'hl')}<div class="w5">${WD.slice(0, 5).map((d, i) => box(d, lines(5, '', 'd' + i)))}${box('فكرة أطبقها', lines(5, '', 'idea'), 'hl')}</div>`)],
  day: ['المفكرة اليومية', 'مهام اليوم ومواعيده وملاحظاته', 0, () => sheet('مفكرة اليوم', FILL?.date || 'اليوم ............  ' + DL, h`<div class="d2"><div>${box('أهم ثلاثة أعمال', lines(3, 'ck', 'top'), 'hl')}${box('قائمة المهام', lines(9, 'ck', 'list'))}${box('شيء أسعدني اليوم', lines(3, '', 'joy'), 'hl')}</div><div>${box('جدول اليوم', h`<div class="hr" data-k="sched">${HOURS.map(x => h`<span><u>${x}</u><i></i></span>`)}</div>`)}${box('ملاحظات', lines(6, '', 'notes'))}</div></div>`)],
  sched: ['جدول الحصص', 'سبع حصص لخمسة أيام', 1, () => sheet('جدول الحصص الأسبوعي', 'الفصل الدراسي ....................', h`<div class="sc">${tbl(['اليوم', ...['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة']], 5, [13, 12.4, 12.4, 12.4, 12.4, 12.4, 12.4, 12.6], i => WD[i])}</div>`, { land: 1 })],
  goals: ['أهدافي وعاداتي', 'متابعة ثلاثين يومًا', 1, () => sheet('أهدافي وعاداتي', FILL?.date || 'شهر ....................', h`<div class="w3">${[1, 2, 3].map(i => box(`الهدف ${['الأول', 'الثاني', 'الثالث'][i - 1]}`, lines(4, '', 'g' + i), 'hl'))}</div><div class="hb">${habits()}</div>`, { land: 1 })],
  tasks: ['قائمة المهام', 'المهمة وموعدها وإنجازها', 0, () => sheet('قائمة المهام', FILL?.date || 'ابدئي بالأهم'.replace('ابدئي', obs() ? 'ابدأ' : 'ابدئي'), h`<div class="tk">${grid(['تم', 'المهمة', 'الموعد', 'ملاحظة'], [8, 52, 16, 24], Array.from({ length: 20 }, (_, i) => { const r = FILL?.rows?.[i] || {}; return [h`<i class="sq ${r.d ? 'on' : ''}">${r.d ? TICK : ''}</i>`, r.t, r.w, r.n]; }))}</div>`)],
  sites: ['المواقع وكلمات المرور', 'اسم الموقع يُكتب، والباقي بخط اليد', 0, () => sheet('المواقع وكلمات المرور', 'تُحفظ هذه الورقة في مكان آمن، ولا تُصوَّر ولا تُرسَل لأحد', h`<div class="sitn">${ic('lock')}<span>اسم المستخدم وكلمة المرور يُكتبان بخط اليد بعد الطباعة، ولا يُكتبان في المنصة حفاظًا على الأمان.</span></div><div class="tk sitt">${grid(['م', 'الموقع أو التطبيق', 'اسم المستخدم أو البريد', 'كلمة المرور', 'آخر تحديث'], [6, 30, 26, 24, 14], Array.from({ length: SITES }, (_, i) => [i + 1, FILL?.rows?.[i] || '', '', '', '']))}</div>`)],
  follow: ['كشف المتابعة', 'أسماء وعشرة أعمدة للمتابعة', 0, () => { const N = String(FILL?.names || '').split('\n').map(x => x.trim()).filter(Boolean), C = FILL?.cols || []; return sheet('كشف المتابعة', FILL?.date || 'الصف ....................  المادة ....................', h`<div class="fl">${grid(['م', 'الاسم', ...Array.from({ length: 10 }, (_, j) => C[j] || '')], [6, 34, ...Array(10).fill(6)], Array.from({ length: 28 }, (_, i) => [i + 1, N[i] || '', ...Array(10).fill('')]))}</div>`); }],
  meet: ['ملخص اجتماع', 'القرارات والمتابعة', 0, () => sheet('ملخص اجتماع', FILL?.date || DL + '  الموضوع ....................', h`${box('الحاضرات'.replace('الحاضرات', obs() ? 'الحضور' : 'الحاضرات'), lines(2, '', 'att'), 'sm1')}${box('أبرز ما نوقش', lines(9, '', 'disc'))}${box('القرارات والمتابعة', h`<div class="tk mt">${grid(['القرار', 'المسؤولية', 'الموعد'], [56, 24, 20], Array.from({ length: 7 }, (_, i) => { const r = FILL?.rows?.[i] || {}; return [r.t, r.w, r.d]; }))}</div>`, 'hl')}`)],
  notes: ['ورقة ملاحظات', 'صفحة مسطرة هادئة', 0, () => sheet('ملاحظات', FILL?.date || DL, lines(25, '', 'body'))],
};
// ───── الكتابة في الأوراق ثم طباعتها: بالكيبورد أو بالإملاء الصوتي ─────
const SAVED = 'ما يُكتب هنا يُحفظ تلقائيًا في هذا الجهاز وهذا المتصفح فقط، ولا يُرسل إلى المنصة.';
const LOCKMSG = 'لا يمكن كتابة اسم المستخدم أو كلمة المرور في المنصة حفاظًا على الأمان. يمكنك طباعة الورقة وكتابتهما بخط اليد.';
const SITEMSG = 'هذه الخانة لاسم الموقع فقط. البريد واسم المستخدم وكلمة المرور تُكتب بخط اليد بعد الطباعة.';
const WRITE = {
  day: [['date', 'اليوم والتاريخ', 0], ['top', 'أهم ثلاثة أعمال', 3], ['list', 'قائمة المهام', 9], ['joy', 'شيء أسعدني اليوم', 3], ['notes', 'ملاحظات', 6], ['sched', 'جدول اليوم', -1]],
  week: [['date', 'الأسبوع: من … إلى …', 0], ['pri', 'أولويات هذا الأسبوع', 3], ...WD.slice(0, 5).map((d, i) => ['d' + i, d, 5]), ['idea', 'فكرة أطبقها', 5]],
  tasks: [['date', 'عنوان القائمة أو تاريخها', 0]],
  notes: [['date', 'العنوان أو التاريخ', 0], ['body', 'الملاحظات', 25]],
  sites: [],
  goals: [['date', 'الشهر', 0], ['g1', 'الهدف الأول', 4], ['g2', 'الهدف الثاني', 4], ['g3', 'الهدف الثالث', 4], ['hab', 'العادات', -2, { n: 8, ph: 'العادة', max: 22 }]],
  follow: [['date', 'الصف والمادة', 0], ['cols', 'عناوين الأعمدة العشرة (مثل: واجب، مشاركة، اختبار قصير)', -2, { n: 10, ph: 'عمود', max: 10 }], ['names', 'الأسماء، اسم في كل سطر (حتى 28 اسمًا)', -3]],
  meet: [['date', 'التاريخ والموضوع', 0], ['att', 'الحضور', 2], ['disc', 'أبرز ما نوقش', 9], ['rows', 'القرارات والمتابعة', -4]],
};
const HMY = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'long', year: 'numeric' });
const DFMT = { day: v => `${wd(v)} ${hij(v)}، الموافق ${greg(v)}`, short: v => fmtS(v), week: v => { const e = dayOf(v); e.setDate(e.getDate() + 4); return `من ${wd(v)} ${fmtS(v)} إلى ${wd(e)} ${fmtS(isoOf(e))}`; }, month: v => `شهر ${HMY.format(dayOf(v)).replace(/\s*هـ$/, '')} هـ`, topic: v => `${wd(v)} ${hij(v)}، الموافق ${greg(v)} - الموضوع: ` };
const PKF = { day: 'day', week: 'week', tasks: 'day', notes: 'day', goals: 'month', meet: 'topic' };
const pk = (id, fm, label) => h`<button type="button" class="icb gpk" data-gpick="${id}" data-fm="${fm}" aria-label="اختيار ${label} من التقويم الهجري والميلادي" title="اختيار من التقويم">${ic('cal')}</button>`;
const setp = (o, path, v) => { const ks = path.split('.'); let t = o; ks.slice(0, -1).forEach((x, i) => { t = t[x] ||= /^\d+$/.test(ks[i + 1]) ? [] : {}; }); t[ks.at(-1)] = v; };
const SR = () => !!(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);
let WM = null;
function writer(k) {
  const f = P().f[k] ||= {}, id = x => `gw-${k}-${x}`, cap = n => n === 25 ? 'تتسع الورقة لـ 25 سطرًا، وإذا زاد المكتوب تُضاف ورقة أخرى' : n === 1 ? 'سطر واحد في الورقة' : n === 2 ? 'سطران في الورقة' : `${n} أسطر في الورقة`;
  const flds = WRITE[k].map(([key, label, n, o]) => n === 0 ? h`<div class="fld"><label for="${id(key)}">${label} <small class="mut">(اختياري، يظهر أعلى الورقة)</small></label>${key === 'date' && PKF[k] ? h`<span class="dt2"><input id="${id(key)}" data-gf="${key}" maxlength="90" autocomplete="off" value="${f[key] || ''}">${pk(id(key), PKF[k], label)}</span>` : h`<input id="${id(key)}" data-gf="${key}" maxlength="90" autocomplete="off" value="${f[key] || ''}">`}</div>`
    : n === -2 ? h`<div class="fld gwide"><label>${label}</label><div class="gwl">${Array.from({ length: o.n }, (_, i) => h`<input id="${id(key + i)}" data-gf="${key}.${i}" maxlength="${o.max}" autocomplete="off" aria-label="${o.ph} ${i + 1}" placeholder="${o.ph} ${i + 1}" value="${f[key]?.[i] || ''}">`)}</div></div>`
    : n === -3 ? h`<div class="fld gwide"><label for="${id(key)}">${label}</label><textarea id="${id(key)}" data-gf="${key}" rows="10" autocomplete="off">${f[key] || ''}</textarea></div>`
    : n === -4 ? h`<div class="fld gwide"><label>${label}</label><div class="gwt gwd"><div class="gwth" aria-hidden="true"><span>القرار</span><span>المسؤولية</span><span>الموعد</span></div>${Array.from({ length: 7 }, (_, i) => { const x = f.rows?.[i] || {}; return h`<div class="gwtr"><input id="${id('t' + i)}" data-gf="rows.${i}.t" maxlength="90" autocomplete="off" placeholder="القرار ${i + 1}" value="${x.t || ''}"><input id="${id('w' + i)}" data-gf="rows.${i}.w" maxlength="30" autocomplete="off" placeholder="المسؤولية" value="${x.w || ''}"><span class="dt2"><input id="${id('d' + i)}" data-gf="rows.${i}.d" maxlength="32" autocomplete="off" placeholder="الموعد" value="${x.d || ''}">${pk(id('d' + i), 'short', 'الموعد')}</span></div>`; })}</div></div>`
    : n === -1 ? h`<div class="fld"><label>${label}</label><div class="gwh">${HOURS.map((x, i) => h`<span><b>${x}</b><input id="${id(key + i)}" data-gf="${key}.${i}" maxlength="34" autocomplete="off" aria-label="${label} ${x}" value="${f[key]?.[i] || ''}"></span>`)}</div></div>`
    : h`<div class="fld ${n >= 25 ? 'gwide' : ''}"><label for="${id(key)}">${label} <small class="mut">(${cap(n)})</small></label><textarea id="${id(key)}" data-gf="${key}" rows="${Math.min(n, n > 9 ? 10 : 6)}" autocomplete="off">${f[key] || ''}</textarea></div>`);
  let body;
  if (k === 'sites') { const r = f.rows ||= []; body = h`<div class="glk" role="alert" hidden>${ic('lock')}<span></span></div><div class="gws">${Array.from({ length: SITES }, (_, i) => h`<div class="gwr"><b>${i + 1}</b><input id="${id(i)}" data-gf="rows.${i}" value="${r[i] || ''}" maxlength="40" placeholder="اسم الموقع أو التطبيق" autocomplete="off" aria-label="اسم الموقع ${i + 1}"><button type="button" class="lockf" data-lock aria-label="اسم المستخدم يُكتب بخط اليد بعد الطباعة">${ic('lock')}<span>اسم المستخدم</span></button><button type="button" class="lockf" data-lock aria-label="كلمة المرور تُكتب بخط اليد بعد الطباعة">${ic('lock')}<span>كلمة المرور</span></button></div>`)}</div>`; }
  else if (k === 'tasks') { const r = f.rows ||= [], last = r.reduce((a, x, i) => x && (x.t || x.w || x.n || x.d) ? i : a, -1), show = Math.max(6, last + 2); body = h`${flds}<div class="gwt"><div class="gwth" aria-hidden="true"><span>تم</span><span>المهمة</span><span>الموعد</span><span>ملاحظة</span></div>${Array.from({ length: 20 }, (_, i) => { const x = r[i] || {}; return h`<div class="gwtr" ${i >= show ? raw('hidden') : ''}><input type="checkbox" data-gf="rows.${i}.d" ${x.d ? raw('checked') : ''} aria-label="تمت المهمة ${i + 1}"><input id="${id('t' + i)}" data-gf="rows.${i}.t" maxlength="90" autocomplete="off" placeholder="المهمة ${i + 1}" value="${x.t || ''}"><span class="dt2"><input id="${id('w' + i)}" data-gf="rows.${i}.w" maxlength="32" autocomplete="off" placeholder="الموعد" value="${x.w || ''}">${pk(id('w' + i), 'short', 'الموعد')}</span><input id="${id('n' + i)}" data-gf="rows.${i}.n" maxlength="40" autocomplete="off" placeholder="ملاحظة" value="${x.n || ''}"></div>`; })}</div>${show < 20 ? h`<button type="button" class="btn ghost mini" data-more>${ic('plus')}سطر جديد</button>` : ''}`; }
  else body = h`<div class="gwf">${flds}</div>`;
  const w1 = WRITE[k][1] || [], first = k === 'sites' ? id(0) : k === 'tasks' ? id('t0') : w1[2] === -2 ? id(w1[0] + '0') : w1[2] === -4 ? id('t0') : id(w1[0]);
  const top = h`<div class="gwtop">${k !== 'sites' && SR() ? h`<button type="button" class="btn ghost mini mic gmic" data-mic="${first}" aria-pressed="false">${ic('mic')}الإملاء بالصوت في الخانة المحددة</button>` : ''}<p class="mut sm">${k === 'sites' ? 'يُكتب هنا اسم الموقع أو التطبيق فقط. اسم المستخدم وكلمة المرور يُكتبان بخط اليد بعد الطباعة.' : 'يمكن الكتابة بلوحة المفاتيح، وعلى الجوال والآيباد يمكن الضغط على الميكروفون في لوحة المفاتيح والكتابة بالصوت.'}</p></div>`;
  WM?.close();
  const m = modal(`${G[k][0]}: الكتابة ثم الطباعة`, h`${top}${body}<p class="mut sm gsv">${ic('lock')}${SAVED}</p><div class="row gwa">${btn('giftFPdf', 'تحميل PDF بما كُتب', 'down', { id: k, cls: 'gold' })}${canPrint() && ui.sz !== 'two' ? btn('giftFPrint', 'طباعة بما كُتب', 'print', { id: k, cls: 'ghost' }) : ''}${btn('giftFClear', 'مسح الكتابة', 'trash', { id: k, cls: 'ghost' })}</div>`, { wide: true, onClose: () => { WM = null; } });
  WM = m; const el = m.el;
  const warn = msg => { const b = $('.glk', el); if (b) { $('span', b).textContent = msg; b.hidden = false; } toast(msg, 'bad'); };
  const upd = e => { const t = e.target.closest?.('[data-gf]'); if (!t) return; let v = t.type === 'checkbox' ? t.checked : t.value; if (k === 'sites' && v.includes('@')) { v = v.replace(/@.*/s, '').trimEnd(); t.value = v; warn(SITEMSG); } setp(f, t.dataset.gf, v); save(); };
  el.addEventListener('input', upd); el.addEventListener('change', upd);
  el.addEventListener('focusin', e => { const t = e.target.closest?.('[data-gf]'), mb = $('.gmic', el); if (t && mb && t.type !== 'checkbox') mb.dataset.mic = t.id; });
  el.addEventListener('click', e => { const pb = e.target.closest('[data-gpick]'); if (pb) { const inp = document.getElementById(pb.dataset.gpick); pickDate(null, v => { inp.value = DFMT[pb.dataset.fm](v); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); inp.setSelectionRange?.(inp.value.length, inp.value.length); }, 'اختيار التاريخ'); return; } if (e.target.closest('[data-lock]')) warn(LOCKMSG); const nb = e.target.closest('[data-more]'); if (nb) { const r = $('.gwtr[hidden]', el); if (r) { r.hidden = false; $('input[maxlength="90"]', r).focus(); } if (!$('.gwtr[hidden]', el)) nb.remove(); } });
  el.addEventListener('keydown', e => { if (e.target.closest?.('[data-lock]') && e.key.length === 1) { e.preventDefault(); warn(LOCKMSG); } if (e.key === 'Enter' && e.target.matches('.gwtr input,.gwr input,.gwh input,.gwl input')) { e.preventDefault(); const L = $$('input:not([type=checkbox]):not([hidden])', el).filter(x => x.offsetParent), j = L.indexOf(e.target); L[j + 1]?.focus(); } });
  el.addEventListener('paste', e => { if (e.target.closest?.('[data-lock]')) { e.preventDefault(); warn(LOCKMSG); } });
}
/** يبني الورقة بما كُتب: يُلف النص على عرض السطر الفعلي في الورقة، وما يزيد في ورقة الملاحظات ينتقل إلى ورقة جديدة */
async function filled(k) {
  const f = P().f[k] || {}; await document.fonts.load('500 17px Tajawal', 'سند');
  const cx = document.createElement('canvas').getContext('2d'); cx.font = '500 17px Tajawal';
  const wrap = (t, w) => { const L = []; for (const pa of String(t || '').split('\n')) { let ln = '', c = false; for (const wd of pa.split(/\s+/).filter(Boolean)) { const n = ln ? ln + ' ' + wd : wd; if (!ln || cx.measureText(n).width <= w) ln = n; else { L.push({ t: ln, c }); ln = wd; c = true; } } L.push({ t: ln, c }); } while (L.length && !L.at(-1).t) L.pop(); return L; };
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;left:-30000px;top:0;visibility:hidden;pointer-events:none'; document.body.append(host);
  const pages = []; let lost = false, rest = null, guard = 0;
  try {
    do {
      FILL = { ...f }; put(host, G[k][3]()); FILL = null;
      const pg = host.firstElementChild; let more = null;
      for (const c of pg.querySelectorAll('[data-k]:not([data-k=""])')) {
        const key = c.dataset.k, slots = [...c.querySelectorAll(c.dataset.sel || 'i')], ck = c.classList.contains('ck');
        const L = rest ? rest[key] || [] : Array.isArray(f[key]) ? f[key].map(x => ({ t: x || '' })) : wrap(f[key], slots[0].clientWidth - (ck ? 32 : 10));
        L.slice(0, slots.length).forEach((x, j) => { if (x.c) slots[j].classList.add('cont'); if (x.t) { const s = document.createElement('span'); s.textContent = x.t; slots[j].append(s); } });
        if (L.length > slots.length) (more ||= {})[key] = L.slice(slots.length);
      }
      pages.push(raw(pg.outerHTML));
      if (more && k !== 'notes') lost = true;
      rest = k === 'notes' ? more : null;
    } while (rest && ++guard < 30);
  } finally { FILL = null; host.remove(); }
  return { pages, lost };
}
// ───── تقويمي الخاص ─────
const calCard = () => { const p = P(), hd = p.hide, ok = c => HEX.test(c) ? c : '#888888'; return h`<details class="card gcal" ${ui.calOpen ? raw('open') : ''}><summary><span class="gic">${ic('cal')}</span><span><b>تقويمي الخاص: إضافة مناسبة وتغيير الألوان</b><small>مناسباتك بألوانها، ولون كل نوع من أيام التقويم، وما يظهر ملوّنًا في تقويم العام والتقويم الشهري قبل الطباعة</small></span><span class="gopen"><i class="go1">فتح</i><i class="go2">إغلاق</i>${ic('go', 'gchev')}</span></summary>
  <div class="gcb"><div class="gcf"><div class="fld"><label for="ge-t">اسم المناسبة</label><input id="ge-t" maxlength="40" autocomplete="off" placeholder="مثال: زيارة إشرافية، يوم مفتوح، مناسبة عائلية"></div><div class="fld"><label for="ge-s">من تاريخ</label><span class="dt2"><input id="ge-s" type="date"><button type="button" class="icb" data-pick="ge-s" aria-label="اختيار تاريخ البداية من التقويم الهجري والميلادي" title="التقويم الهجري والميلادي">${ic('cal')}</button></span><small class="hj" data-hj="ge-s"></small></div><div class="fld"><label for="ge-e">إلى تاريخ <small class="mut">(اختياري)</small></label><span class="dt2"><input id="ge-e" type="date"><button type="button" class="icb" data-pick="ge-e" aria-label="اختيار تاريخ النهاية من التقويم الهجري والميلادي" title="التقويم الهجري والميلادي">${ic('cal')}</button></span><small class="hj" data-hj="ge-e"></small></div></div>
  <div class="fld"><label>لون المناسبة</label><div class="gcols">${PAL.map(([c, n]) => h`<button type="button" data-act="giftCol" data-id="${c}" aria-pressed="${String(c === ui.col)}" aria-label="${n}" title="${n}" style="--c:${c}"></button>`)}<label class="gcc" title="لون آخر"><input id="ge-c" type="color" value="${ok(ui.col)}" data-ch="giftColC" aria-label="اختيار لون آخر"><span>لون آخر</span></label></div></div>
  <div class="row gca">${btn('giftEvAdd', 'إضافة إلى التقويم', 'plus', { cls: 'gold' })}</div>
  ${p.ev.length ? h`<ul class="gevl">${[...p.ev].sort((a, b) => a.s < b.s ? -1 : 1).map(e => h`<li><i style="background:${ok(e.c)}"></i><span><b>${e.t}</b><small>${fmtS(e.s)}${e.e ? h` إلى ${fmtS(e.e)}` : ''}</small></span><button class="icb" data-act="giftEvDel" data-id="${e.id}" aria-label="حذف ${e.t}" title="حذف">${ic('trash')}</button></li>`)}</ul>` : h`<p class="mut sm">لا توجد مناسبات خاصة بعد.</p>`}
  <fieldset class="gsh"><legend>ألوان التقويم: ما يظهر ملوّنًا، ولون كل نوع</legend>${SHOW.map(([k, n]) => h`<div class="gshr"><label class="chk"><input type="checkbox" data-ch="giftShow" data-id="${k}" ${hd[k] ? '' : raw('checked')}><span>${n}</span></label>${DEF[k] ? h`<label class="gcc gkc" title="تغيير لون ${n}"><input type="color" value="${ok(p.col[k] || DEF[k])}" data-ch="giftKCol" data-id="${k}" aria-label="تغيير لون ${n}" ${hd[k] ? raw('disabled') : ''}></label>` : ''}</div>`)}${Object.keys(p.col).length ? h`<button type="button" class="btn ghost mini" data-act="giftKReset">${ic('refresh')}الألوان الأصلية</button>` : ''}</fieldset>
  <p class="mut sm gsv">${ic('lock')}مناسباتك واختياراتك تُحفظ في هذا الجهاز وهذا المتصفح فقط، ولا تُرسل إلى المنصة.</p>
  <div class="row gca">${btn('giftPdf', 'تقويم العام PDF', 'down', { id: 'year', cls: 'mini' })}${btn('giftPdf', 'الشهر المختار PDF', 'down', { id: 'month', cls: 'ghost mini' })}${canPrint() && ui.sz !== 'two' ? btn('giftPrint', 'طباعة تقويم العام', 'print', { id: 'year', cls: 'ghost mini' }) : ''}</div></div></details>`; };
const PACK = () => [G.cover[3](), year(), G.goals[3](), G.sched[3](), ...schoolMonths().slice(0, 11).map(month), G.week[3](), G.day[3](), G.tasks[3](), G.follow[3](), G.meet[3](), G.notes[3]()];
function page() {
  const th = THEME[ui.th], M = schoolMonths(), now = new Date(), cur = ui.mo || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return h`${head('هديتي', obs() ? 'أوراق أنيقة عليها اسمك وشعار سَنَد، جاهزة للطباعة بالمقاس الذي تختاره.' : 'هدية لك من سَنَد: أوراق أنيقة عليها اسمك، جاهزة للطباعة بالمقاس الذي تختارينه.')}
  <section class="card gfto"><div class="gic">${ic('gift')}</div><div class="form"><div class="fld"><label for="g-n">الاسم على الأوراق</label><input id="g-n" data-ch="giftName" maxlength="60" value="${nm()}"></div><div class="fld"><label for="g-s">مقاس الورق</label><select id="g-s" data-ch="giftSize">${Object.entries(SIZE).map(([k, v]) => h`<option value="${k}" ${k === ui.sz ? raw('selected') : ''}>${v[0]}</option>`)}</select></div><div class="fld"><label>اللون</label><div class="thm">${Object.entries(THEME).map(([k, t]) => h`<button data-act="giftTheme" data-id="${k}" aria-pressed="${String(k === ui.th)}" aria-label="${t[0]}" title="${t[0]}" style="--a:${t[1]};--b:${t[2]};--g:${t[4]}"></button>`)}<span class="mut">${th[0]}</span></div></div></div><div class="acts">${btn('giftPack', 'المفكرة الكاملة، 21 ورقة', 'down', { cls: 'gold' })}</div></section>
  ${calCard()}
  <div class="gfts">${Object.entries(G).map(([k, [t, s, land, f]]) => h`<article class="card gft"><div class="thumb ${land ? 'ld' : ''}" aria-hidden="true">${f()}</div><h3>${t}</h3><p class="mut sm">${s}</p>${k === 'month' ? h`<select aria-label="اختيار الشهر" data-ch="giftMonth">${M.map(d => { const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return h`<option value="${v}" ${v === cur ? raw('selected') : ''}>${monthName(d)} ${d.getFullYear()}، ${hijriSpan(d.getFullYear(), d.getMonth())}</option>`; })}</select>` : ''}<div class="row">${WRITE[k] ? btn('giftWrite', 'الكتابة فيها', 'edit', { id: k, cls: 'gold mini' }) : ''}${k === 'year' || k === 'month' ? btn('giftCalOpen', 'مناسباتي وألواني', 'edit', { cls: 'gold mini' }) : ''}${btn('giftPdf', k in WRITE ? 'فارغة PDF' : 'تحميل PDF', 'down', { id: k, cls: 'mini' })}${canPrint() && ui.sz !== 'two' ? btn('giftPrint', k in WRITE ? 'طباعة فارغة' : 'طباعة', 'print', { id: k, cls: 'ghost mini' }) : ''}</div></article>`)}</div>`;
}
// بطاقة الهدية في الصفحة الرئيسية
export const giftStrip = () => h`<a class="gstr" href="#gifts"><span class="gic">${ic('gift')}</span><span><b>لك هدية يا أ. ${S.me.first}</b><small>مفكرات وتقاويم عليها اسمك، جاهزة للطباعة</small></span>${ic('go')}</a>`;

// التقويم السريع من أيقونة الشريط العلوي: الشهر هجري وميلادي، بمواعيد المدرسة واجتماعاتي ومناسباتي وألواني من «تقويمي الخاص»
const cp = { m: null, s: '' };
const KN = { holiday: 'إجازة', exam: 'اختبارات', study: 'دراسة', day: 'يوم عالمي أو وطني', meet: 'اجتماع' };
function cpHtml() {
  const t = isoOf(today()), m = cp.m || (() => { const d = today(); return new Date(d.getFullYear(), d.getMonth(), 1); })(); cp.m = m;
  const { off, D } = monthDays(m.getFullYear(), m.getMonth()), E = [...all('events'), ...meetEvents()], sel = cp.s || t;
  const X = E.filter(e => e.start <= sel && (e.end || e.start) >= sel), mine = P().ev.filter(e => e.s <= sel && (e.e || e.s) >= sel), si = dayInfo(dayOf(sel), E);
  const a = isoOf(D[0]), b = isoOf(D.at(-1)), sub = sel === t ? 'اليوم' : wd(sel);
  return h`<div class="cpop"><div class="cpt">${ic('cal')}<div><b>${wd(t)} ${greg(t)}</b><small>${hij(t)}</small></div></div>
  <header class="cph"><button class="icb" data-cp="-1" aria-label="الشهر السابق">${ic('back')}</button><div><b>${monthName(m)} ${m.getFullYear()}</b><small>${hijriSpan(m.getFullYear(), m.getMonth())}</small></div><button class="icb" data-cp="1" aria-label="الشهر التالي">${ic('go')}</button></header>
  <div class="cal cpc">${['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].map(d => h`<span class="d">${d}</span>`)}${Array.from({ length: off }, () => h`<span></span>`)}${D.map(d => { const i = dinfo(d, E); return h`<button class="y-${i.kind} ${i.s === t ? 'now' : ''} ${i.s === sel ? 'sel' : ''}" style="${i.st || ''}" data-cpd="${i.s}" aria-pressed="${String(i.s === sel)}" aria-label="${wd(d)} ${greg(i.s)}، ${hij(i.s)}${i.label ? '، ' + i.label : ''}"><b>${d.getDate()}</b><small>${i.ram ? MOON : ''}${i.hd}</small>${i.label ? h`<i class="dt" aria-hidden="true"></i>` : ''}</button>`; })}</div>
  <div class="cpd"><b>${sub}: ${greg(sel)}، ${hij(sel)}</b>${mine.map(e => h`<span><i style="background:${HEX.test(e.c) ? e.c : '#d7aa2e'}"></i>${e.t}</span>`)}${si.feast ? h`<span><i class="y-holiday"></i>${si.feast}</span>` : ''}${X.map(e => h`<span><i class="y-${['holiday', 'exam', 'study'].includes(e.kind) ? e.kind : 'own'}"></i>${e.title}${e.at ? h` <small>الساعة ${e.at}</small>` : ''}${KN[e.kind] && e.kind !== 'meet' ? h` <small>${KN[e.kind]}</small>` : ''}</span>`)}${mine.length || X.length || si.feast ? '' : h`<small class="mut">${si.kind === 'off' ? 'نهاية الأسبوع' : si.kind === 'study' ? 'يوم دراسي، ولا مواعيد فيه' : 'لا مواعيد في هذا اليوم'}</small>`}</div>
  ${key(true, a, b)}
  <div class="acts"><button class="btn ghost mini" data-cpt>${ic('cal')}اليوم</button><a class="btn ghost mini" href="#calendar" data-x>${ic('docs')}التقويم الدراسي كاملًا</a><button class="btn gold mini" data-cpg>${ic('edit')}مناسباتي وألواني</button></div></div>`;
}
function calPop() {
  cp.m = null; cp.s = '';
  const md = modal('التقويم', cpHtml()), draw = () => { put(md.el, cpHtml()); };
  md.el.addEventListener('click', e => {
    const n = e.target.closest('[data-cp]'), d = e.target.closest('[data-cpd]');
    if (n) { cp.m = new Date(cp.m.getFullYear(), cp.m.getMonth() + +n.dataset.cp, 1); draw(); $(`[data-cp="${n.dataset.cp}"]`, md.el)?.focus(); }
    else if (d) { cp.s = d.dataset.cpd; draw(); $(`[data-cpd="${cp.s}"]`, md.el)?.focus(); }
    else if (e.target.closest('[data-cpt]')) { cp.m = null; cp.s = ''; draw(); }
    else if (e.target.closest('[data-cpg]')) { md.close(); ui.calOpen = true; if (location.hash !== '#gifts') location.hash = 'gifts'; else refresh(); setTimeout(() => { $('.gcal')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#ge-t')?.focus({ preventScroll: true }); }, 450); }
  });
}
export const views = { gifts: { html: page } };
export const acts = {
  calPop: () => calPop(),
  giftName: e => { ui.name = e.value.trim() || null; e.blur(); refresh(); }, giftSize: e => { ui.sz = e.value; e.blur(); refresh(); }, giftTheme: e => { ui.th = e.dataset.id; refresh(); }, giftMonth: e => { ui.mo = e.value; e.blur(); refresh(); },
  giftPdf: async e => { toast('جارٍ تجهيز هديتك…'); await sheets([G[e.dataset.id][3]()], `${G[e.dataset.id][0]} ${nm()} ${szn()}`, opt()); toast('هديتك جاهزة، طباعة موفقة'); },
  giftPrint: e => sheets([G[e.dataset.id][3]()], '', opt(null, true)),
  giftWrite: e => writer(e.dataset.id),
  giftFPdf: async e => { const k = e.dataset.id; toast('جارٍ تجهيز الورقة بما كُتب…'); const { pages, lost } = await filled(k); await sheets(pages, `${G[k][0]} ${nm()} ${szn()}`, opt()); toast(lost ? 'الورقة جاهزة، وبعض السطور الزائدة لم تتسع فيها' : (pages.length > 1 ? `جاهزة في ${pages.length} أوراق` : 'الورقة جاهزة، طباعة موفقة'), lost ? 'bad' : 'ok'); },
  giftFPrint: async e => { const { pages } = await filled(e.dataset.id); WM?.close(); sheets(pages, '', opt(null, true)); },
  giftFClear: async e => { const k = e.dataset.id; if (!(await confirmBox('مسح الكتابة', 'يُمسح كل ما كُتب في هذه الورقة من هذا الجهاز، ولا يمكن استرجاعه.', 'مسح'))) return; delete P().f[k]; save(); writer(k); },
  giftKCol: e => { if (HEX.test(e.value)) { P().col[e.dataset.id] = e.value; save(); ui.calOpen = true; refresh(); } },
  giftKReset: () => { P().col = {}; save(); ui.calOpen = true; refresh(); toast('رجعت ألوان التقويم الأصلية'); },
  giftCalOpen: () => { ui.calOpen = true; refresh(); requestAnimationFrame(() => { const c = $('.gcal'); c?.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#ge-t')?.focus({ preventScroll: true }); }); },
  giftShow: e => { P().hide[e.dataset.id] = !e.checked; save(); ui.calOpen = true; refresh(); },
  giftCol: e => { ui.col = e.dataset.id; $$('.gcols button').forEach(b => b.setAttribute('aria-pressed', String(b === e))); const c = $('#ge-c'); if (c) c.value = ui.col; },
  giftColC: e => { if (HEX.test(e.value)) { ui.col = e.value; $$('.gcols button').forEach(b => b.setAttribute('aria-pressed', 'false')); } },
  giftEvAdd: () => {
    const t = $('#ge-t').value.trim(), s = $('#ge-s').value, en = $('#ge-e').value;
    if (!t) { toast('اسم المناسبة مطلوب', 'bad'); return $('#ge-t').focus(); }
    if (!s) { toast('تاريخ المناسبة مطلوب', 'bad'); return $('#ge-s').focus(); }
    if (en && en < s) { toast('تاريخ النهاية يكون بعد تاريخ البداية أو في يومه', 'bad'); return $('#ge-e').focus(); }
    P().ev.push({ id: 'me' + Date.now().toString(36), t, s, e: en > s ? en : '', c: HEX.test(ui.col) ? ui.col : PAL[0][0] }); save(); ui.calOpen = true; refresh(); toast('أُضيفت المناسبة إلى تقويمك');
  },
  giftEvDel: e => { P().ev = P().ev.filter(x => x.id !== e.dataset.id); save(); ui.calOpen = true; refresh(); toast('حُذفت المناسبة'); },
  giftPack: async e => { e.disabled = true; const t = e.textContent; try { await sheets(PACK(), `مفكرتي ${nm()} ${szn()}`, opt((i, n) => { e.textContent = `تجهيز الورقة ${i} من ${n}`; })); toast('مفكرتك الكاملة جاهزة'); } finally { e.disabled = false; e.textContent = t; refresh(); } },
};
// للمعاينة والاختبار: صفحات الورقة كما تُطبع، فارغة أو بما كُتب
export const pagesOf = async (k, withText) => withText ? (await filled(k)).pages : [G[k][3]()];
