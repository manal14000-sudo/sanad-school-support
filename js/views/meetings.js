// اجتماعاتي: محاضر الاجتماعات والورش واللقاءات، وبيان الحضور بتوقيع المعلمات من الجوال أو الآيباد، واعتماد المديرة، والتصدير PDF وWord
import { h, raw, ic, $, $$, put, tag, btn, empty, head, formBox, confirmBox, toast, fmt, wd, iso, today, cnt, signPad, modal, lib, saveBlob, expBtns, upBtn } from '../ui.js';
import { all, get, can, S, api, school, uid, viewing } from '../store.js';
import { exportPdf, logoOn } from '../pdf.js';
import { present } from '../present.js';
import { infographic, tint } from '../igcard.js';
import { ROLES } from '../data.js';
import { template, readMinutes } from '../tpl.js';
import { safeLink, passBox, ownMeet, roleOf } from '../remind.js';
import { groupsList, audText, groupsData, tagOf, teachers, GRADE_L } from './groups.js';
import { refresh } from './home.js';
import { qrBox } from './qrsign.js';
import { roster, rosterById, rTitle, isTeacher, unregistered, rosterEdit } from './roster.js';
import { normA } from '../forms.js';

// النوع: [الاسم، عنوان المحضر، الأيقونة، تسمية من يقود، الجمع، اللون]
export const TYPES = { meeting: ['اجتماع', 'محضر اجتماع', 'table', 'رئيسة الاجتماع', 'اجتماعات', '#2a659f'], workshop: ['ورشة عمل', 'تقرير ورشة عمل', 'tool', 'مقدمة الورشة', 'ورش', '#b9861f'], discuss: ['حلقة نقاش', 'محضر حلقة نقاش', 'chat', 'المنفذة', 'حلقات', '#127f88'], reading: ['قراءة موجهة', 'تقرير قراءة موجهة', 'docs', 'المنفذة', 'قراءات موجهة', '#6b5da8'], training: ['برنامج تدريبي', 'تقرير برنامج تدريبي', 'cap', 'المدربة', 'برامج تدريبية', '#0f8a6d'], plc: ['لقاء مجتمع تعلم', 'محضر لقاء مجتمع تعلم مهني', 'users', 'ميسّرة اللقاء', 'مجتمعات تعلم', '#a7566f'], meet: ['لقاء', 'محضر لقاء', 'support', 'مقدمة اللقاء', 'لقاءات', '#4f7486'], visit: ['زيارة', 'محضر زيارة', 'school', 'المشرفة الزائرة', 'زيارات', '#946912'], other: ['أخرى', 'محضر', 'docs', 'المسؤولة', 'أخرى', '#5a6a73'] };
const TY = k => TYPES[k] || TYPES.other;
const GOALS = m => ['discuss', 'reading', 'training'].includes(m.type) ? 'الهدف من التنفيذ' : 'الأهداف';
const ui = { id: null, f: '' };
const staff = () => can('supervisor');
const sees = () => can('supervisor', 'principal'); // المعلمة ترى توقيعها فقط
// تنشئ المديرة ومشرف التنفيذ اجتماعاتهم أيضًا: موعد ورابط ومدعوون، ويصل لكل مدعو في تقويمه مع تنبيه
const maker = () => can('supervisor', 'principal', 'observer');
const host = m => staff() || (m.owner && m.owner === S.me.id);
const obs = () => can('observer');
const g = (f, ma) => obs() ? ma : f;
// محضر وبيان حضور وتوقيعات: لاجتماعات مشرفة الدعم. اجتماعات المديرة ومشرف التنفيذ موعد ورابط ومدعوون
const minutes = m => !m.owner || roleOf(m.owner) === 'supervisor' || !roleOf(m.owner);
const isLive = m => m.live && Date.now() - Date.parse(m.live) < 3 * 36e5;
const lines = t => (t || '').split('\n').map(x => x.trim().replace(/^(?:[-•*]|\d{1,2}[.)\-])\s*/, '')).filter(Boolean);
const recsOf = t => lines(t).map(l => { const [text, resp = '', due = ''] = l.split('|').map(x => x.trim()); return { text, resp, due }; });
const tm = t => { if (!t) return ''; const [H, M] = t.split(':').map(Number); return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'صباحًا' : 'مساءً'}`; };
const when = m => [m.from && `من ${tm(m.from)}`, m.to && `إلى ${tm(m.to)}`].filter(Boolean).join(' ');
const signs = id => all('signs').filter(s => s.meeting === id);
const ORD = ['supervisor', 'principal', 'observer', 'teacher'];
const people = () => all('profiles').filter(p => ORD.includes(p.role)).sort((a, b) => ORD.indexOf(a.role) - ORD.indexOf(b.role) || (a.name || '').localeCompare(b.name || '', 'ar'));
const titleOf = p => p.subject || ROLES[p.role] || '';
// كشف الحضور: المدعوات بالترتيب ثم من وقّعت دون دعوة
function sheet(m) {
  // المدعوة: حساب في سَنَد، أو اسم من كشف المعلمات (r-…) يُطابق توقيعه بالمعرّف أو بالاسم إن وقّعت برمز QR
  const S_ = signs(m.id).filter(s => s.kind === 'attend'), used = new Set();
  const E = (m.expect || []).map(id => { const p = get('profiles', id); if (p) return { name: p.name, title: titleOf(p), who: p.id }; const r = String(id).startsWith('r-') && rosterById(id); return r ? { name: r.n, title: rTitle(r), who: r.id, ros: 1 } : null; }).filter(Boolean);
  const R = E.map(p => { const s = S_.find(x => !used.has(x.id) && (x.who === p.who || (p.ros && !x.who && normA(x.name) === normA(p.name)))); if (s) used.add(s.id); return { name: p.name, title: p.title, sign: s, who: p.who }; });
  return [...R, ...S_.filter(s => !used.has(s.id)).sort((a, b) => (a.created || '').localeCompare(b.created || '')).map(s => ({ name: s.name, title: s.title || '', sign: s, who: s.who }))];
}
const mySign = m => signs(m.id).find(s => s.who === S.me.id && (s.kind === 'attend' || s.kind === 'principal'));
const canSign = m => m.open && !staff() && !mySign(m);
// محاضر غيري بانتظار توقيعي: تظهر حتى أوقّع ثم تختفي، فلا تُحفظ في قائمتي
const toSign = () => viewing() ? [] : all('meetings').filter(m => !ownMeet(m) && canSign(m) && (!m.expect?.length || m.expect.includes(S.me.id) || can('principal')));
const waiting = () => toSign().length;
export const meetBadge = waiting;

const card = m => { const L = sheet(m), n = L.filter(r => r.sign).length; const t = TY(m.type); return h`<button class="card hov ini mtc" style="--k:${t[5]}" data-act="mtOpen" data-id="${m.id}"><span class="row"><span class="mti">${ic(t[2])}</span>${tag(t[0], 'kk')}${m.open ? tag('التوقيع مفتوح', 'gold') : ''}${!staff() && mySign(m) ? tag('وقّعتِ', 'g') : ''}${isLive(m) ? tag('جارٍ الآن', 'r') : ''}${!minutes(m) ? tag(m.owner === S.me.id ? 'أنشأته' : 'من ' + (ROLES[roleOf(m.owner)] || ''), 'b') : ''}</span><b class="t">${m.title}</b><span class="mut">${wd(m.date)} ${fmt(m.date)}</span>${when(m) || m.place ? h`<small class="mut">${[when(m), m.place].filter(Boolean).join('، ')}</small>` : ''}${minutes(m) ? (sees() ? h`<small class="mut">${ic('users')} ${n} ${L.length > n ? `من ${L.length}` : ''} وقّعن الحضور</small>` : '') : m.expect?.length ? h`<small class="mut">${ic('users')} ${audText(m.expect, m.owner)}</small>` : ''}${canSign(m) ? h`<span class="tag r" style="justify-self:start">${ic('edit')}بانتظار توقيعك</span>` : ''}</button>`; };

function list() {
  const P = toSign(), A = all('meetings').filter(ownMeet).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created || '').localeCompare(a.created || '')), F = [['', 'الكل', A.length], ...Object.entries(TYPES).map(([k, v]) => [k, v[4], A.filter(m => (m.type || 'other') === k).length, v]).filter(f => f[2] || ['discuss', 'workshop', 'meeting'].includes(f[0]))], L = A.filter(m => !ui.f || (m.type || 'other') === ui.f);
  const sub = staff() ? 'محاضر الاجتماعات والورش واللقاءات: الأهداف والمحاور والتوصيات، وبيان حضور توقّع فيه المعلمات من الجوال أو الآيباد، ثم التصدير PDF وWord. وتدعين لجنة أو معلمات مادة أو صف بضغطة.'
    : obs() ? 'اجتماعاتك أنت، ولا يراها غيرك. أنشئ اجتماعًا برابطه، فيصل لكل مدعو في تقويمه مع تنبيه، ويصله تنبيه آخر حين تبدأ الاجتماع.'
    : can('principal') ? 'اجتماعاتك أنتِ، ولا يراها غيرك. أنشئي اجتماعًا برابطه واختاري المدعوين، فيصل لكل مدعو في تقويمه مع تنبيه. ومحاضر غيرك تظهر هنا حتى توقّعيها فقط.'
    : 'المحاضر التي بانتظار توقيعك تظهر هنا حتى توقّعي، والاجتماعات التي تُدعين إليها تجدينها في تقويمك.';
  return h`${head(staff() ? 'اجتماعاتي' : 'الاجتماعات', sub, staff() ? h`${btn('mtNew', 'اجتماع جديد', 'plus')}${btn('grpEdit', 'المجموعات واللجان', 'users', { cls: 'ghost' })}${btn('mtTpl', 'تحميل قالب', 'down', { cls: 'ghost' })}${upBtn('mtUp', 'رفع محضر معبّأ')}` : maker() ? btn('mtNew', 'اجتماع جديد', 'plus') : '')}
  ${P.length ? h`<section class="card mtw"><header>${ic('edit')}<h2>بانتظار توقيعك</h2><span class="sp">${tag(String(P.length), 'gold')}</span></header><p class="mut sm">اقرئي المحضر ووقّعي، فيصل توقيعك إلى صاحبته ويختفي من هنا.</p><div class="g3">${P.map(card)}</div></section>` : ''}
  ${A.length ? h`<div class="seg wrap mtf">${F.map(([k, t, c, v]) => h`<button data-act="mtF" data-id="${k}" aria-pressed="${String(ui.f === k)}" style="${v ? '--k:' + v[5] : ''}">${v ? ic(v[2]) : ''}${t} <small>${c}</small></button>`)}</div><div class="g3">${L.map(card)}</div>`
  : empty('users', staff() ? 'لا اجتماعات بعد' : 'لا اجتماعات حتى الآن', staff() ? 'اختاري نوع الاجتماع وتاريخه، ثم أضيفي الأهداف والمحاور والتوصيات وافتحي التوقيع للحضور.' : obs() ? 'يظهر هنا كل اجتماع تنشئه. اضغط «اجتماع جديد» واختر المدعوين.' : maker() ? 'يظهر هنا كل اجتماع تنشئينه. اضغطي «اجتماع جديد» واختاري المدعوين.' : 'حين يُرسل إليك محضر للتوقيع يظهر هنا حتى توقّعي.', maker() ? btn('mtNew', 'اجتماع جديد', 'plus') : '')}`;
}

const sec = (t, L, o = 1) => (o ? L?.length : L) ? h`<section class="card"><header><h2>${t}</h2></header>${o ? h`<ol class="mtl">${L.map(x => h`<li>${x}</li>`)}</ol>` : L}</section>` : '';
// الأهداف والمحاور والموجهات والتوصيات: تُعرض شرائح وإنفوجرافيك
const hasBody = m => [m.goals, m.axes, m.guides, m.recs].some(x => x?.length);
const mtDeck = m => { const t = TY(m.type); return { title: m.title, short: m.title, kicker: `${t[0]} · ${wd(m.date)} ${fmt(m.date)}`, school: school().name || '', sub: [m.place, m.lead && `${t[3]}: ${m.lead}`].filter(Boolean).join(' · '), date: `${wd(m.date)} ${fmt(m.date)}`, logo: logoOn(), foot: t[1],
  endTitle: 'شكرًا لكن', endSub: m.recs?.length ? 'نلتزم بالتوصيات ونتابع تنفيذها معًا.' : 'شكرًا لحضوركن ومشاركتكن.',
  sections: [[GOALS(m), m.goals, 'target'], [m.type === 'workshop' ? 'محاور الورشة' : 'المحاور', m.axes, 'layers'], ['الموجهات', m.guides, 'bulb'], ['التوصيات', m.recs, 'check']].filter(([, L]) => L?.length)
    .map(([tt, L, icon], k) => tint({ t: tt, icon, items: L.map(x => typeof x === 'string' ? { text: x } : { text: x.text, sub: [x.resp && `المسؤولية: ${x.resp}`, x.due && `الموعد: ${x.due}`].filter(Boolean).join(' · ') }) }, k)) }; };
function detail(m) {
  const t = TY(m.type), L = sheet(m), n = L.filter(r => r.sign).length, S_ = signs(m.id), lead = S_.find(s => s.kind === 'lead'), pr = S_.find(s => s.kind === 'principal'), me = mySign(m), mn = minutes(m), hs = host(m);
  const start = hs && safeLink(m.link) ? btn('mtStart', isLive(m) ? 'الاجتماع جارٍ: افتح الرابط' : 'بدء الاجتماع الآن', 'play', { id: m.id, cls: 'gold' }) : '';
  return h`<div class="acts">${btn('mtBack', 'جميع الاجتماعات', 'back', { cls: 'bk' })}</div>
  ${head(m.title, `${t[0]}، ${wd(m.date)} ${fmt(m.date)}`, staff() ? h`${start}${hasBody(m) ? [btn('mtIg', 'إنفوجرافيك', 'image', { id: m.id, cls: 'gold' }), btn('mtShow', 'عرض', 'play', { id: m.id, cls: 'ghost' })] : ''}${S.mode === 'hosted' ? btn('mtQr', 'رمز الحضور QR', 'qr', { id: m.id, cls: 'gold' }) : ''}${btn('mtKiosk', 'التوقيع على هذا الجهاز', 'edit', { id: m.id, cls: S.mode === 'hosted' ? 'ghost' : 'gold' })}${expBtns('mtAtt', 'بيان الحضور', { id: m.id })}${expBtns('mtPdf', 'تصدير المحضر', { id: m.id })}${btn('mtWord', 'Word', 'file', { id: m.id, cls: 'ghost' })}` : h`${hasBody(m) ? [btn('mtIg', 'إنفوجرافيك', 'image', { id: m.id, cls: 'ghost' }), btn('mtShow', 'عرض', 'play', { id: m.id, cls: 'ghost' })] : ''}${start}${hs ? btn('mtExpect', 'المدعوون', 'users', { id: m.id, cls: 'ghost' }) : ''}${mn && canSign(m) ? btn('mtSign', can('principal') ? 'اعتماد المديرة وتوقيعها' : 'وقّعي حضورك', 'edit', { id: m.id, cls: 'gold' }) : ''}${!mn ? '' : me ? tag('تم توقيعك', 'g') : !m.open ? tag('التوقيع مغلق') : ''}`)}
  <div class="g2"><section class="card"><header>${ic(t[2])}<h2>بيانات ${t[0]}</h2>${hs ? h`<span class="sp row">${btn('mtEdit', 'تعديل', 'edit', { id: m.id, cls: 'ghost mini' })}<button class="icb" data-act="mtDel" data-id="${m.id}" aria-label="حذف الاجتماع">${ic('trash')}</button></span>` : ''}</header>
    ${safeLink(m.link) ? h`<div class="lk">${ic('play')}<span><b>بث مباشر</b>${passBox(m.pass)}</span><a class="btn gold mini" href="${safeLink(m.link)}" target="_blank" rel="noopener noreferrer">${g('انضمي', 'انضم')}</a></div>` : ''}${isLive(m) ? h`<p class="okm">${ic('play')}بدأ الاجتماع، ووصل تنبيه للمدعوين.</p>` : ''}<dl class="it" style="border:0;padding:0">${[['النوع', t[0]], ['اليوم والتاريخ', `${wd(m.date)} ${fmt(m.date)}`], ['الوقت', when(m)], ['المكان', m.place], ['الفئة المستهدفة', m.target], [mn ? t[3] : 'صاحب الدعوة', mn ? m.lead : m.author], ['المدعوون', !mn && m.expect?.length ? audText(m.expect, m.owner) : '']].filter(r => r[1]).map(([a, b]) => h`<div><dt>${a}</dt><dd>${b}</dd></div>`)}</dl>${m.notes ? h`<p class="pre mut">${m.notes}</p>` : ''}</section>
  ${mn ? '' : guests(m, hs)}${!mn ? '' : h`<section class="card"><header>${ic('users')}<h2>بيان الحضور</h2>${sees() ? h`<span class="sp">${tag(`${n}${L.length > n ? ' من ' + L.length : ''} وقّعن`, n && n === L.length ? 'g' : 'b')}</span>` : ''}</header>${sees() ? '' : h`<p class="lead">${me ? 'سُجّل حضورك بهذا التوقيع:' : m.open ? 'لم توقّعي بعد. اضغطي «وقّعي حضورك» أعلاه.' : 'التوقيع على هذا الاجتماع مغلق.'}</p>${me ? h`<img class="sgi" src="${me.img}" alt="توقيعك">` : ''}`}
    ${staff() ? h`<div class="row">${btn('mtOpenSign', m.open ? 'إغلاق التوقيع' : 'فتح التوقيع للحضور', m.open ? 'lock' : 'check', { id: m.id, cls: 'ghost mini' })}${btn('mtExpect', 'قائمة المدعوات', 'users', { id: m.id, cls: 'ghost mini' })}</div><p class="mut sm">${m.open ? 'التوقيع مفتوح: تستطيع كل معلمة التوقيع بمسح «رمز الحضور QR» بجوالها دون دخول المنصة، أو من حسابها، أو على هذا الجهاز.' : 'التوقيع مغلق، ولا تستطيع المعلمات التوقيع من أجهزتهن.'}</p>` : ''}
    ${!sees() ? '' : L.length ? h`<div class="att">${L.map((r, i) => h`<div class="ar"><span class="num">${i + 1}</span><span><b>${r.name}</b><small class="mut">${r.title}</small></span>${r.sign ? h`<img class="sgi" src="${r.sign.img}" alt="توقيع ${r.name}">` : h`<span class="mut sm">لم توقّع بعد</span>`}${r.sign && (staff() || r.sign.who === S.me.id) ? h`<button class="icb" data-act="mtUnsign" data-id="${r.sign.id}" aria-label="حذف توقيع ${r.name}">${ic('x')}</button>` : ''}</div>`)}</div>` : h`<p class="mut">لا أحد في الكشف بعد. ${staff() ? 'حددي المدعوات، أو افتحي التوقيع.' : ''}</p>`}
    ${!sees() ? '' : h`<div class="g2 apv"><div><b>${t[3]}</b>${lead ? h`<img class="sgi" src="${lead.img}" alt="التوقيع">` : staff() ? btn('mtLead', 'توقيعي', 'edit', { id: m.id, cls: 'ghost mini' }) : h`<span class="mut sm">لم يُوقّع بعد</span>`}</div><div><b>اعتماد مديرة المدرسة</b>${pr ? h`<img class="sgi" src="${pr.img}" alt="توقيع المديرة"><small class="mut">${pr.name}</small>` : h`<span class="mut sm">${can('principal') && m.open ? 'اضغطي «اعتماد المديرة وتوقيعها» أعلاه' : 'بانتظار توقيع المديرة'}</span>`}</div></div>`}</section>`}</div>
  ${sec(GOALS(m), m.goals)}${sec(m.type === 'workshop' ? 'محاور الورشة' : 'المحاور', m.axes)}${sec('الموجهات', m.guides)}
  ${m.recs?.length ? sec('التوصيات', h`<div class="scroll"><table class="tbl"><thead><tr><th>م</th><th>التوصية</th><th>المسؤولية</th><th>موعد التنفيذ</th></tr></thead><tbody>${m.recs.map((r, i) => h`<tr><td>${i + 1}</td><td>${r.text}</td><td>${r.resp}</td><td>${r.due}</td></tr>`)}</tbody></table></div>`, 0) : ''}`;
}
// المدعوون في اجتماعات المديرة ومشرف التنفيذ
function guests(m, hs) {
  const E = (m.expect || []).map(id => get('profiles', id)).filter(Boolean);
  return h`<section class="card"><header>${ic('users')}<h2>المدعوون</h2>${E.length ? tag(String(E.length), 'b') : ''}${hs ? h`<span class="sp">${btn('mtExpect', E.length ? 'تعديل المدعوين' : 'اختيار المدعوين', 'edit', { id: m.id, cls: 'ghost mini' })}</span>` : ''}</header>
  ${E.length ? h`<p class="mut sm">${audText(m.expect, m.owner)}</p><div class="att">${E.map((p, i) => h`<div class="ar"><span class="num">${i + 1}</span><span><b>${p.name}</b><small class="mut">${p.role === 'teacher' ? (tagOf(p).s || 'معلمة') : ROLES[p.role]}</small></span></div>`)}</div>`
    : h`<p class="mut">${hs ? g('لم تحددي المدعوين بعد. اضغطي «اختيار المدعوين» فيصلهم الاجتماع في تقويمهم مع تنبيه.', 'لم تحدد المدعوين بعد. اضغط «اختيار المدعوين» فيصلهم الاجتماع في تقويمهم مع تنبيه.') : 'لم يُحدد المدعوون بعد.'}</p>`}
  ${hs && safeLink(m.link) ? h`<p class="mut sm">${ic('bell')}${g('حين تضغطين', 'حين تضغط')} «بدء الاجتماع الآن» يصل تنبيه لكل مدعو أن الاجتماع بدأ، ومعه الرابط.</p>` : ''}</section>`;
}
const page = () => { const m = ui.id && get('meetings', ui.id); return m ? detail(m) : list(); };

const F = (m = {}) => [
  { k: 'type', label: 'نوع الاجتماع', type: 'select', options: Object.entries(TYPES).map(([k, v]) => [k, v[0]]), value: m.type || 'meeting' },
  { k: 'title', label: 'الموضوع أو العنوان', req: 1, value: m.title, ph: 'مثل: مناقشة نتائج نافس', mic: 1 },
  { k: 'date', label: 'التاريخ', type: 'date', req: 1, value: m.date || iso(today()) },
  { k: 'place', label: 'المكان', value: m.place, ph: 'مثل: مركز مصادر التعلم' },
  { k: 'from', label: 'من الساعة', type: 'time', value: m.from }, { k: 'to', label: 'إلى الساعة', type: 'time', value: m.to },
  { k: 'target', label: 'الفئة المستهدفة', value: m.target, ph: 'مثل: معلمات الصفوف العليا' },
  { k: 'link', label: 'رابط البث المباشر (اختياري)', type: 'url', value: m.link, ph: 'https://zoom.us/j/…', attr: { dir: 'ltr' }, hint: 'زوم أو تيمز. مع وقت البداية يظهر في «البث المباشر» وفي الصفحة الرئيسية.' },
  { k: 'pass', label: 'كلمة مرور البث (اختياري)', value: m.pass, attr: { dir: 'ltr', autocomplete: 'off' } },
  { k: 'lead', label: 'رئيسة الاجتماع أو مقدمة الورشة', value: m.lead ?? `أ. ${S.me.name}` },
  { k: 'goals', label: 'الأهداف', type: 'textarea', rows: 3, value: (m.goals || []).join('\n'), hint: 'اكتبي كل هدف في سطر.', mic: 1 },
  { k: 'axes', label: 'المحاور', type: 'textarea', rows: 3, value: (m.axes || []).join('\n'), hint: 'اكتبي كل محور في سطر.', mic: 1 },
  { k: 'guides', label: 'الموجهات (اختياري)', type: 'textarea', rows: 3, value: (m.guides || []).join('\n'), hint: 'المراجع والأدلة التي يُستند إليها، كل واحد في سطر.', mic: 1 },
  { k: 'recs', label: 'التوصيات', type: 'textarea', rows: 4, value: (m.recs || []).map(r => [r.text, r.resp, r.due].join(' | ').replace(/( \| )+$/, '')).join('\n'), hint: 'كل توصية في سطر. ولإضافة المسؤولة والموعد اكتبي: التوصية | المسؤولة | الموعد', mic: 1 },
  { k: 'notes', label: 'ملاحظات (اختياري)', type: 'textarea', rows: 2, value: m.notes, mic: 1 },
  { k: 'open', label: 'فتح التوقيع على بيان الحضور الآن', type: 'checkbox', value: m.open ?? true },
];
// المديرة ومشرف التنفيذ: موعد ورابط وملاحظات، بلا محضر ولا توقيعات
const FF = m => { const L = F(m); if (staff()) return L; return L.filter(f => !['open', 'recs', 'guides', 'lead', 'target'].includes(f.k)).map(f => f.k === 'goals' ? { ...f, label: 'الأهداف (اختياري)', hint: obs() ? 'اكتب كل هدف في سطر.' : f.hint } : f.k === 'axes' ? { ...f, label: 'المحاور (اختياري)', hint: obs() ? 'اكتب كل محور في سطر.' : f.hint } : f.k === 'link' ? { ...f, hint: 'زوم أو تيمز. يظهر للمدعوين في تقويمهم، وحين تبدأ الاجتماع يصلهم تنبيه بالرابط.'.replace('تبدأ', g('تبدئين', 'تبدأ')) } : f); };
const build = v => { if (v.link && !safeLink(v.link)) throw new Error('رابط البث يجب أن يبدأ بـ https://'); if (v.link && !v.from) throw new Error('حددي وقت البداية حتى يظهر البث في وقته.'); return { type: v.type, title: v.title, date: v.date, place: v.place, from: v.from, to: v.to, target: v.target, link: v.link, pass: v.pass, lead: v.lead, goals: lines(v.goals), axes: lines(v.axes), guides: lines(v.guides), recs: recsOf(v.recs), notes: v.notes, open: !!v.open }; };
const dup = e => /duplicate|23505|unique/i.test(e?.message || e?.code || '');
async function addSign(m, d, id) { try { await api.put('signs', { meeting: m.id, ...d }, id); } catch (e) { if (dup(e)) throw new Error('سبق تسجيل هذا التوقيع. احذفيه أولًا إن رغبتِ في إعادته.'); throw e; } }

// التوقيع على جهاز المشرفة (آيباد مثلًا): تمر الحاضرات واحدة تلو الأخرى
function kiosk(m) {
  const box = modal(`التوقيع على الحضور: ${m.title}`, h`<div data-k></div>`, { wide: true, onClose: refresh }), el = $('[data-k]', box.el);
  const draw = () => {
    const L = sheet(get('meetings', m.id) || m), left = L.filter(r => !r.sign && r.who);
    put(el, h`<p class="lead">اضغطي على اسمك ثم وقّعي بإصبعك أو بالقلم. وقّعت ${L.filter(r => r.sign).length} من ${L.length || 0}.</p>
    ${left.length ? h`<div class="kio">${left.map(r => h`<button type="button" class="pk" data-p="${r.who}"><span><b>${r.name}</b><small>${r.title}</small></span>${ic('edit')}</button>`)}</div>` : h`<p class="okm">وقّعت جميع المدعوات. يمكن إضافة حاضرة أخرى من الأسفل.</p>`}
    <form class="form kadd" data-n><div class="fld"><label for="k-n">حاضرة غير مدرجة: الاسم</label><input id="k-n" name="n" required maxlength="80"></div><div class="fld"><label for="k-t">التخصص أو الصفة</label><input id="k-t" name="t" maxlength="60" placeholder="مثل: معلمة رياضيات"></div><div class="acts full"><button class="btn mini">${ic('edit')}التوقيع</button></div></form>`);
  };
  const go = async (name, title, who) => { const s = await signPad(`توقيع ${name}`, `${TY(m.type)[0]}: ${m.title}، ${fmt(m.date)}`); if (!s) return; try { await addSign(m, { kind: 'attend', name, title, who: who || '', img: s }, `${m.id}_${who || 'x' + uid()}`); toast(`شكرًا ${name}، سُجّل توقيعك`); } catch (e) { toast(e.message, 'bad'); } draw(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = get('profiles', b.dataset.p), r = !p && rosterById(b.dataset.p); if (p) go(p.name, titleOf(p), p.id); else if (r) go(r.n, rTitle(r), r.id); });
  el.addEventListener('submit', e => { e.preventDefault(); const f = e.target.elements; if (!f.n.value.trim()) return; go(f.n.value.trim(), f.t.value.trim(), ''); });
  draw();
}

// ───── التصدير ─────
const parts = m => {
  const t = TY(m.type), L = sheet(m), S_ = signs(m.id), lead = S_.find(s => s.kind === 'lead'), pr = S_.find(s => s.kind === 'principal'), img = s => s ? h`<img class="sgi" src="${s.img}" alt="">` : raw('<br><small>التوقيع: ........................</small>');
  const meta = [['النوع', t[0]], ['الموضوع', m.title], ['اليوم والتاريخ', `${wd(m.date)} ${fmt(m.date)}`], ['الوقت', when(m)], ['المكان', m.place], ['الفئة المستهدفة', m.target], [t[3], m.lead]].filter(r => r[1]);
  const ol = (k, L) => L?.length ? [h`<div class="blk"><h3>${k}</h3><ol class="mtl">${L.map(x => h`<li>${x}</li>`)}</ol></div>`] : [];
  return [
    h`<table class="blk mtm"><tbody>${meta.map(([a, b]) => h`<tr><th>${a}</th><td>${b}</td></tr>`)}</tbody></table>`,
    ...ol(GOALS(m), m.goals), ...ol(m.type === 'workshop' ? 'محاور الورشة' : 'المحاور', m.axes), ...ol('الموجهات', m.guides),
    ...(m.recs?.length ? [h`<h3>التوصيات</h3>`, { head: ['م', 'التوصية', 'المسؤولية', 'موعد التنفيذ'], w: [6, 56, 22, 16], rows: m.recs.map((r, i) => [i + 1, r.text, r.resp, r.due]) }] : []),
    ...(m.notes ? [h`<div class="blk"><h3>ملاحظات</h3><p class="pre">${m.notes}</p></div>`] : []),
    h`<div class="sg two blk"><div><b>${t[3]}</b>${lead ? h`${lead.name}${img(lead)}` : h`${m.lead || raw('&nbsp;')}${img()}`}</div><div><b>مديرة المدرسة</b>${pr ? h`${pr.name}${img(pr)}` : h`${school().principal || raw('&nbsp;')}${img()}`}</div></div>`,
    { br: 1 }, ...attParts(m),
  ];
};
// بيان الحضور: العنوان واليوم والتاريخ، ثم الأسماء والتوقيعات، ثم توقيع المشرفة والمديرة والختم
const attParts = m => {
  const t = TY(m.type), L = sheet(m), S_ = signs(m.id), lead = S_.find(s => s.kind === 'lead'), pr = S_.find(s => s.kind === 'principal'), img = s => s ? h`<img class="sgi" src="${s.img}" alt="">` : raw('<br><small>التوقيع: ........................</small>');
  return [
    h`<div class="blk"><h3>بيان الحضور</h3><table class="mtm"><tbody><tr><th>${t[0]}</th><td>${m.title}</td></tr><tr><th>اليوم والتاريخ</th><td>${wd(m.date)} ${fmt(m.date)}</td></tr>${when(m) || m.place ? h`<tr><th>الوقت والمكان</th><td>${[when(m), m.place].filter(Boolean).join('، ')}</td></tr>` : ''}</tbody></table></div>`,
    { head: ['م', 'الاسم', 'التخصص أو الصفة', 'التوقيع'], w: [7, 41, 26, 26], rows: (L.length ? L : Array.from({ length: 12 }, () => ({ name: '', title: '' }))).map((r, i) => [i + 1, r.name, r.title, r.sign ? h`<img class="sgi" src="${r.sign.img}" alt="">` : '']) },
    h`<div class="sg blk"><div><b>${t[3]}</b>${lead ? h`${lead.name}${img(lead)}` : h`${m.lead || raw('&nbsp;')}${img()}`}</div><div><b>مديرة المدرسة</b>${pr ? h`${pr.name}${img(pr)}` : h`${school().principal || raw('&nbsp;')}${img()}`}</div><div><b>الختم</b>${raw('&nbsp;')}</div></div>`,
  ];
};
const fname = m => `${TY(m.type)[1]} ${m.title} ${m.date}`;
const b64 = u => Uint8Array.from(atob(u.split(',')[1]), c => c.charCodeAt(0));
const pngSize = b => { const v = new DataView(b.buffer); return [v.getUint32(16), v.getUint32(20)]; };
async function word(m) {
  const D = await lib('https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js', 'docx');
  const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, ImageRun, ShadingType } = D;
  const FONT = 'Arial', t = TY(m.type), L = sheet(m), S_ = signs(m.id), lead = S_.find(s => s.kind === 'lead'), pr = S_.find(s => s.kind === 'principal');
  const run = (x, o = {}) => new TextRun({ text: String(x ?? ''), font: FONT, size: o.size || 24, bold: o.bold, color: o.color, rightToLeft: true });
  const par = (x, o = {}) => new Paragraph({ children: [].concat(x).map(r => typeof r === 'string' ? run(r, o) : r), bidirectional: true, alignment: o.center ? AlignmentType.CENTER : undefined, spacing: { after: o.after ?? 100 } });
  const pic = (s, w = 150) => { const b = b64(s.img), [W, H] = pngSize(b), k = Math.min(w / W, 55 / H); return new ImageRun({ data: b, transformation: { width: Math.round(W * k), height: Math.round(H * k) } }); };
  const cell = (x, o = {}) => new TableCell({ children: [x instanceof Paragraph ? x : par(x, { bold: o.bold, color: o.color, after: 40 })], width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined, shading: o.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: o.fill } : undefined });
  const table = (hd, w, rows) => new Table({ visuallyRightToLeft: true, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ tableHeader: true, children: hd.map((x, i) => cell(x, { w: w[i], bold: true, color: 'FFFFFF', fill: '0C3B43' })) }), ...rows.map(r => new TableRow({ children: r.map((x, i) => cell(x, { w: w[i] })) }))] });
  const H3 = x => par(x, { bold: true, size: 28, color: '0D7A60', after: 80 });
  const ol = (k, L) => L?.length ? [H3(k), ...L.map((x, i) => par(`${i + 1}. ${x}`))] : [];
  const top = [par('سَنَد | للدعم المدرسي', { center: 1, bold: true, color: '0D7A60' }), ...(school().name ? [par(school().name, { center: 1, size: 20 })] : []), par(t[1], { center: 1, bold: true, size: 36, color: '0C3B43', after: 200 })];
  const meta = [['النوع', t[0]], ['الموضوع', m.title], ['اليوم والتاريخ', `${wd(m.date)} ${fmt(m.date)}`], ['الوقت', when(m)], ['المكان', m.place], ['الفئة المستهدفة', m.target], [t[3], m.lead]].filter(r => r[1]);
  const metaT = new Table({ visuallyRightToLeft: true, width: { size: 100, type: WidthType.PERCENTAGE }, rows: meta.map(([a, b]) => new TableRow({ children: [cell(a, { w: 28, bold: true, fill: 'E6F3EE' }), cell(b, { w: 72 })] })) });
  const signCell = (k, s, nm) => new TableCell({ width: { size: 50, type: WidthType.PERCENTAGE }, children: [par(k, { bold: true, center: 1, after: 40 }), par(nm || ' ', { center: 1, after: 40 }), s ? new Paragraph({ children: [pic(s)], alignment: AlignmentType.CENTER }) : par('التوقيع: ....................', { center: 1 })] });
  const signT = new Table({ visuallyRightToLeft: true, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [signCell(t[3], lead, lead?.name || m.lead), signCell('مديرة المدرسة', pr, pr?.name || school().principal)] })] });
  const signT2 = new Table({ visuallyRightToLeft: true, width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: [signCell(t[3], lead, lead?.name || m.lead), signCell('مديرة المدرسة', pr, pr?.name || school().principal), new TableCell({ width: { size: 20, type: WidthType.PERCENTAGE }, children: [par('الختم', { bold: true, center: 1 })] })] })] });
  const rows = (L.length ? L : Array.from({ length: 12 }, () => ({ name: '', title: '' }))).map((r, i) => [String(i + 1), r.name, r.title, r.sign ? new Paragraph({ children: [pic(r.sign, 110)], alignment: AlignmentType.CENTER }) : '']);
  const page = { page: { margin: { top: 900, bottom: 900, left: 900, right: 900 } } };
  const doc = new Document({ creator: 'سَنَد للدعم المدرسي', title: fname(m), styles: { default: { document: { run: { font: FONT, rightToLeft: true } } } }, sections: [
    { properties: page, children: [...top, metaT, par(''), ...ol(GOALS(m), m.goals), ...ol(m.type === 'workshop' ? 'محاور الورشة' : 'المحاور', m.axes), ...ol('الموجهات', m.guides), ...(m.recs?.length ? [H3('التوصيات'), table(['م', 'التوصية', 'المسؤولية', 'موعد التنفيذ'], [6, 56, 22, 16], m.recs.map((r, i) => [String(i + 1), r.text, r.resp, r.due])), par('')] : []), ...(m.notes ? [H3('ملاحظات'), ...m.notes.split('\n').map(x => par(x))] : []), par(''), signT] },
    { properties: page, children: [...top.slice(0, -1), par('بيان الحضور', { center: 1, bold: true, size: 32, color: '0C3B43' }), par(`${t[0]}: ${m.title}`, { center: 1, bold: true, after: 60 }), par(`${wd(m.date)} ${fmt(m.date)}${when(m) ? '، ' + when(m) : ''}${m.place ? '، ' + m.place : ''}`, { center: 1, after: 200 }), table(['م', 'الاسم', 'التخصص أو الصفة', 'التوقيع'], [7, 41, 26, 26], rows), par(''), signT2] },
  ] });
  await saveBlob(fname(m).replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim() + '.docx', await Packer.toBlob(doc));
}

export const views = { meetings: { html: page } };
export const acts = {
  mtShow: e => present(mtDeck(get('meetings', e.dataset.id))), mtIg: e => infographic(mtDeck(get('meetings', e.dataset.id))),
  mtF: e => { ui.f = e.dataset.id; refresh(); }, mtBack: () => { ui.id = null; refresh(); },
  mtOpen: e => { ui.id = e.dataset.id; if (location.hash !== '#meetings') location.hash = 'meetings'; else { refresh(); scrollTo(0, 0); } },
  mtNew: () => { if (!maker()) return; formBox('اجتماع جديد', FF({ type: staff() ? 'meeting' : 'meet' }), async v => { const x = await api.put('meetings', { ...build(v), lead: staff() ? v.lead : '', expect: [] }); ui.id = x.id; if (location.hash !== '#meetings') location.hash = 'meetings'; refresh(); setTimeout(() => acts.mtExpect({ dataset: { id: x.id }, fresh: 1 }), 60); }, { wide: true, intro: staff() ? 'اختاري النوع والتاريخ، ثم أضيفي الأهداف والمحاور والتوصيات. يمكنك إكمالها لاحقًا. بعد الحفظ تختارين المدعوات أفرادًا أو مجموعات.' : g('اختاري التاريخ والوقت، وضعي رابط الاجتماع إن كان عن بعد. بعد الحفظ تختارين المدعوين أفرادًا أو مجموعات.', 'اختر التاريخ والوقت، وضع رابط الاجتماع إن كان عن بعد. بعد الحفظ تختار المدعوين أفرادًا أو مجموعات.') }); },
  mtTpl: () => { const b = modal('تحميل قالب محضر', h`<p class="lead">عبّئي القالب في Word، ثم ارفعيه من «رفع محضر معبّأ» فيُعبّأ الاجتماع تلقائيًا لتراجعيه. لا تغيّري عناوين الجداول.</p><div class="kio">${Object.entries(TYPES).filter(([k]) => k !== 'other').map(([k, v]) => h`<button type="button" class="pk" data-t="${k}"><span><b>قالب ${v[0]}</b><small>Word</small></span>${ic('down')}</button>`)}</div>`, { wide: true }); b.el.addEventListener('click', async ev => { const t = ev.target.closest('[data-t]')?.dataset.t; if (!t) return; toast('جارٍ تجهيز القالب…'); try { await template(t, TYPES); toast('جهز القالب'); } catch (x) { toast(x.message, 'bad'); } }); },
  mtUp: () => formBox('رفع محضر معبّأ', [{ k: 'type', label: 'نوع المحضر', type: 'select', full: 1, options: [['', 'تحدده المنصة من الملف'], ...Object.entries(TYPES).map(([k, v]) => [k, v[0]])], value: '' }, { k: 'f', label: 'ملف المحضر (Word أو PDF)', type: 'file', accept: '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.pdf,application/pdf', req: 1 }], async (v, say) => {
    say('جارٍ قراءة الملف…'); const { m, missing, sanad } = await readMinutes(v.f[0], TYPES); if (v.type) m.type = v.type;
    setTimeout(() => formBox('مراجعة الاجتماع قبل الحفظ', F({ ...m, open: false }), async x => { const y = await api.put('meetings', { ...build(x), expect: [] }); ui.id = y.id; toast('حُفظ الاجتماع من الملف'); refresh(); }, { wide: true, intro: [sanad ? 'قرأت المنصة قالب سَنَد. راجعي البيانات ثم احفظي.' : 'هذا الملف ليس من قوالب سَنَد، فراجعي البيانات جيدًا قبل الحفظ.', missing.length ? `لم أجد في الملف: ${missing.join('، ')}. أكمليها هنا.` : ''].filter(Boolean).join(' ') }), 50);
  }, { ok: 'قراءة الملف', intro: 'ارفعي محضرًا من قالب سَنَد، فيُعبّأ الاجتماع تلقائيًا وتراجعينه قبل الحفظ.' }),
  mtEdit: e => { const m = get('meetings', e.dataset.id); if (!host(m)) return; formBox('تعديل الاجتماع', FF(m), async v => { const b = build(v); if (!staff()) { delete b.open; delete b.recs; delete b.guides; delete b.lead; delete b.target; } await api.patch('meetings', m.id, b); toast('حُفظ الاجتماع'); refresh(); }, { wide: true }); },
  // بدء الاجتماع: يفتح الرابط، ويصل تنبيه للمدعوين أن الاجتماع بدأ
  mtStart: async e => { const m = get('meetings', e.dataset.id), u = safeLink(m?.link); if (!u || !host(m)) return; const w = open(u, '_blank', 'noopener'); if (!isLive(m)) { try { await api.patch('meetings', m.id, { live: new Date().toISOString() }); toast('بدأ الاجتماع، ووصل تنبيه لكل مدعو ومعه الرابط'); refresh(); } catch (x) { toast(x.message, 'bad'); } } if (!w) toast('افتح الرابط من زر «انضم» في بيانات الاجتماع'.replace('افتح', g('افتحي', 'افتح')).replace('«انضم»', g('«انضمي»', '«انضم»'))); },
  mtDel: async e => { const m = get('meetings', e.dataset.id); if (!await confirmBox('حذف الاجتماع', `سيُحذف «${m.title}» وبيان حضوره وتوقيعاته نهائيًا.`, 'حذف نهائي')) return; for (const s of signs(m.id)) await api.del('signs', s.id); await api.del('meetings', m.id); ui.id = null; refresh(); },
  mtOpenSign: async e => { const m = get('meetings', e.dataset.id); await api.patch('meetings', m.id, { open: !m.open }); toast(m.open ? 'أُغلق التوقيع' : 'فُتح التوقيع، ووصل إشعار إلى المعلمات والمديرة'); refresh(); },
  mtExpect: e => {
    const m = get('meetings', e.dataset.id); if (!m || !host(m)) return; const own = m.owner || S.me.id;
    const G = groupsList(own), byK = Object.fromEntries(G.map(x => [x.k, x]));
    // مشرف التنفيذ: الأصل أن يجتمع بمشرفة الدعم والمديرة، ويضيف المعلمات أو اللجان إن أراد
    const pre = e.fresh && !m.expect?.length && obs() ? [...(byK.sup?.ids || []), ...(byK.pri?.ids || [])] : [];
    const draw = () => {
      const P = people().filter(p => p.id !== own), on = new Set([...(m.expect || []), ...pre]), U0 = staff() ? unregistered() : [], U = staff() ? [...U0, ...roster().filter(r => on.has(r.id) && !U0.includes(r))] : [];
      const chk = (id, name, sub, teacher) => h`<label class="chk"><input type="checkbox" name="p" value="${id}" data-r="${teacher ? 'teacher' : ''}" ${on.has(id) ? raw('checked') : ''}><span>${name} <small class="mut">${sub}</small></span></label>`;
      const sub = p => p.role === 'teacher' ? [tagOf(p).s, ...groupsData().comms.filter(c => tagOf(p).c.includes(c.id)).map(c => c.n)].filter(Boolean).join('، ') || 'معلمة' : ROLES[p.role];
      const subs = [...new Set(teachers().map(p => tagOf(p).s).filter(Boolean))];
      const chip = x => h`<button type="button" class="grpk" data-g="${x.k}" aria-pressed="false">${ic(x.icon)}${x.t} <small>${x.ids.length}</small></button>`;
      const sec = (t, L) => L.length ? h`<div class="grpr"><small>${t}</small><div class="grpks">${L.map(chip)}</div></div>` : '';
      return h`<p class="lead">${staff() ? 'اختاري مجموعة بضغطة، أو حددي الأسماء واحدة واحدة. تظهر المحددات في بيان الحضور بالترتيب، ويصلهن الاجتماع في تقويمهن مع تنبيه.' : g('اختاري مجموعة بضغطة، أو حددي الأسماء. يصل الاجتماع لكل مدعو في تقويمه مع تنبيه.', 'اختر مجموعة بضغطة، أو حدد الأسماء. يصل الاجتماع لكل مدعو في تقويمه مع تنبيه.')}</p>
      <div class="grp">${sec('الإدارة والإشراف', G.filter(x => ['sup', 'pri', 'obs', 'all'].includes(x.k)))}${sec('اللجان', G.filter(x => x.kind === 'c'))}${sec('معلمات مادة', G.filter(x => x.kind === 's'))}${sec('معلمات صف', G.filter(x => x.kind === 'g'))}
      ${subs.length ? h`<div class="grpr grpx"><small>معلمات مادة في صف محدد</small><div class="row"><select data-xs aria-label="المادة"><option value="">المادة</option>${subs.map(x => h`<option>${x}</option>`)}</select><select data-xg aria-label="الصف"><option value="">الصف</option>${GRADE_L.map(([k, n]) => h`<option value="${k}">${n}</option>`)}</select><button type="button" class="btn ghost mini" data-xadd>${ic('plus')}إضافتهن</button></div></div>` : ''}
      ${staff() && !groupsData().comms.some(c => teachers().some(p => tagOf(p).c.includes(c.id))) ? h`<p class="mut sm">${ic('bulb')}لتظهر اللجان ومعلمات كل صف هنا صنّفي المعلمات من «المجموعات واللجان» في صفحة الاجتماعات.</p>` : ''}</div>
      <div class="row">${staff() ? [btn('', 'تحديد كل المعلمات', 'check', { cls: 'ghost mini', data: 'all' })] : ''}${btn('', 'إلغاء التحديد', 'x', { cls: 'ghost mini', data: 'none' })}${staff() ? h`<button type="button" class="btn ghost mini" data-ros>${ic('users')}كشف أسماء المعلمات${roster().length ? ` (${roster().length})` : ''}</button>` : ''}</div>
      <form class="exl" data-e>${P.length ? h`<p class="exh">${ic('check')}${staff() ? 'مسجّلات في سَنَد' : 'مسجّلون في سَنَد'}</p>${P.map(p => chk(p.id, p.name, sub(p), p.role === 'teacher'))}` : ''}
      ${U.length ? h`<p class="exh">${ic('users')}من كشف الأسماء <small class="mut">لم يسجّلن في سَنَد، ويوقّعن على جهازك أو برمز QR</small></p>${U.map(r => chk(r.id, r.n, rTitle(r), isTeacher(r)))}` : ''}
      ${P.length || U.length ? '' : h`<p class="mut">لا أحد مسجّل في المنصة بعد.</p>`}
      <div class="acts"><span class="mut sm" data-cnt></span><button class="btn">حفظ المدعوين</button><button class="btn ghost" type="button" data-x>إلغاء</button></div></form>`;
    };
    const b = modal(staff() && minutes(m) ? 'قائمة المدعوات' : 'المدعوون', draw(), { wide: true });
    const boxes = () => $$('input[name=p]', b.el), set = (ids, v) => boxes().forEach(i => { if (ids.includes(i.value)) i.checked = v; });
    const sync = () => { const c = new Set(boxes().filter(i => i.checked).map(i => i.value)); $$('[data-g]', b.el).forEach(k => k.setAttribute('aria-pressed', String(byK[k.dataset.g].ids.every(id => c.has(id))))); const n = $('[data-cnt]', b.el); if (n) n.textContent = c.size ? `المحدد: ${c.size}` : ''; };
    b.el.addEventListener('change', sync); sync();
    b.el.addEventListener('click', ev => {
      if (ev.target.closest('[data-ros]')) { ev.preventDefault(); b.close(); rosterEdit(() => setTimeout(() => acts.mtExpect(e), 0)); return; }
      const k = ev.target.closest('[data-g]'); if (k) { ev.preventDefault(); const x = byK[k.dataset.g]; set(x.ids, k.getAttribute('aria-pressed') !== 'true'); sync(); return; }
      if (ev.target.closest('[data-xadd]')) { ev.preventDefault(); const sv = $('[data-xs]', b.el).value, gv = $('[data-xg]', b.el).value; if (!sv && !gv) return toast(g('اختاري المادة أو الصف', 'اختر المادة أو الصف'), 'bad'); const ids = teachers().filter(p => (!sv || tagOf(p).s === sv) && (!gv || tagOf(p).g.includes(gv))).map(p => p.id); if (!ids.length) return toast('لا معلمات بهذا التصنيف بعد', 'bad'); set(ids, true); sync(); toast(`أُضيفت ${cnt(ids.length, 'معلمة واحدة', 'معلمتان', 'معلمات', 'معلمة')}`); return; }
      const v = ev.target.closest('button[data-v]')?.dataset.v; if (!v) return; ev.preventDefault(); ev.stopPropagation(); boxes().forEach(i => { i.checked = v === 'all' ? i.dataset.r === 'teacher' || i.checked : false; }); sync();
    }, true);
    $('[data-e]', b.el).onsubmit = async ev => { ev.preventDefault(); const ids = [...ev.target.querySelectorAll('input[name=p]:checked')].map(i => i.value); try { await api.patch('meetings', m.id, { expect: ids }); b.close(); toast(ids.length ? `حُفظ المدعوون: ${audText(ids, own)}. وصلهم تنبيه، والاجتماع في تقويمهم` : 'لا مدعوين لهذا الاجتماع'); refresh(); } catch (x) { toast(x.message, 'bad'); } };
  },
  mtKiosk: e => kiosk(get('meetings', e.dataset.id)),
  mtQr: async e => { const id = e.dataset.id; await qrBox(get('meetings', id), () => { const L = sheet(get('meetings', id) || { id }); return [L.filter(r => r.sign).length, L.length]; }); refresh(); },
  mtSign: async e => { const m = get('meetings', e.dataset.id), pr = can('principal'); const s = await signPad(pr ? 'اعتماد المديرة' : 'توقيع الحضور', `${TY(m.type)[0]}: ${m.title}، ${wd(m.date)} ${fmt(m.date)}`); if (!s) return; await addSign(m, { kind: pr ? 'principal' : 'attend', name: S.me.name, title: S.me.subject || ROLES[S.me.role], who: S.me.id, img: s }, `${m.id}_${S.me.id}`); toast(pr ? 'تم اعتماد المحضر بتوقيعك' : 'شكرًا، سُجّل حضورك'); refresh(); },
  mtLead: async e => { const m = get('meetings', e.dataset.id); const s = await signPad(`توقيع ${TY(m.type)[3]}`); if (!s) return; await addSign(m, { kind: 'lead', name: S.me.name, title: ROLES[S.me.role], who: S.me.id, img: s }, `${m.id}_lead_${S.me.id}`); toast('حُفظ توقيعك'); refresh(); },
  mtUnsign: async e => { const s = get('signs', e.dataset.id); if (!await confirmBox('حذف التوقيع', `سيُحذف توقيع ${s.name} من بيان الحضور.`, 'حذف')) return; await api.del('signs', s.id); refresh(); },
  mtPdf: async e => { const m = get('meetings', e.dataset.id); toast('جارٍ إعداد الملف…'); await exportPdf({ title: TY(m.type)[1], sub: `${m.title}، ${fmt(m.date)}`, portrait: true, name: fname(m), parts: parts(m) }); toast('جهز ملف PDF'); },
  mtAtt: async e => { const m = get('meetings', e.dataset.id); toast('جارٍ إعداد بيان الحضور…'); await exportPdf({ title: 'بيان الحضور', sub: `${m.title}، ${fmt(m.date)}`, portrait: true, name: `بيان الحضور ${m.title} ${m.date}`, parts: attParts(m) }); toast('جهز بيان الحضور'); },
  mtWord: async e => { const m = get('meetings', e.dataset.id); toast('جارٍ إعداد ملف Word…'); await word(m); toast('جهز ملف Word'); },
};
