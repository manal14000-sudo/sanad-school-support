// التعزيز: رحلة المعلمة (غرسة تنمو)، لوحة التميز، التكريم، والترحيب بالاسم
import { h, raw, ic, $, tag, btn, bar, empty, head, formBox, confirmBox, toast, ago, fmt, cnt, celebrate, pref, sound, put, animate } from '../ui.js';
import { all, get, can, S, api, mine, school } from '../store.js';
import { thanks } from '../pdf.js';
import { refresh } from './home.js';
// النقاط تكافئ الأثر قبل العدد؛ النقاش والتعليق والاستحسان مجتمعة لا تتجاوز 10 نقاط في اليوم
export const POINTS = [['work', 'ورشة معتمدة', 30, 'bulb'], ['idea', 'مقترح معتمد', 20, 'plan'], ['doc', 'ممارسة موثقة', 15, 'award'], ['learn', 'شهادة تدريب', 15, 'play'], ['award', 'تكريم من الإدارة أو الإشراف', 10, 'star'], ['res', 'ورقة عمل أو مورد (موقع إثرائي 3)', 5, 'file'], ['talk', 'نقاش (التعليق 1)', 3, 'chat'], ['like', 'زميلة استفادت من مشاركتك', 1, 'heart']];
export const STAGES = [['بذرة', 0, 'بداية كل إنجاز'], ['نبتة', 20, 'أول الأثر ظهر'], ['غرسة', 60, 'حضور ثابت ومؤثر'], ['شجرة', 120, 'سند لزميلاتك'], ['شجرة مثمرة', 200, 'أثر يمتد للمدرسة']];
export const stageOf = p => STAGES.reduce((s, x, i) => p >= x[1] ? i : s, 0);
const LEAF = 'M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z';
const lf = (x, y, r, s, c) => `<path class="${c}" transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="${LEAF}"/>`;
export const plant = (st, size = 120) => { // ترتفع الساق وتكثر الأوراق مع كل مرحلة
  const top = [84, 62, 40, 12, -8][st]; let o = '';
  if (st === 0) o = lf(60, 86, 0, .5, 'g3');
  else { o = `<path class="g5" d="M60 84V${top}"/>` + lf(60, 74, -56, .8 + st * .05, 'g4') + lf(60, 68, 56, .8 + st * .05, 'g2'); if (st > 1) o += lf(60, top + 6, 0, .92, 'g3'); else o += lf(60, 64, 0, .5, 'g2'); if (st > 2) o += lf(60, 46, -54, .9, 'g2') + lf(60, 40, 54, .9, 'g4'); if (st > 3) o += lf(60, 18, -50, .8, 'g4') + lf(60, 12, 50, .8, 'g2') + [[24, 46], [98, 40], [30, 16], [92, 6]].map(([x, y]) => `<circle class="g3" cx="${x}" cy="${y}" r="5.5"/>`).join(''); }
  return raw(`<svg class="plant" viewBox="0 -50 120 164" width="${size}" height="${Math.round(size * 1.37)}" aria-hidden="true">${o}<path class="g1" d="M60 112C46 101 28 97 8 99V72C28 70 46 75 60 87Z"/><path class="g2" d="M60 112C74 101 92 97 112 99V72C92 70 74 75 60 87Z"/></svg>`);
};
const ui = { per: 'month' };
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };
const board = per => (S.mode === 'preview' ? compute(per === 'month' ? monthStart() : null) : S.board?.[per] || []).filter(r => r.points > 0).sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'ar'));
// نسخة مطابقة لدالة honor_board في قاعدة البيانات، لنسخة المعاينة
export function compute(since) {
  const E = [], add = (u, t, k, p) => { if (u && t && (!since || new Date(t) >= since)) E.push({ u, d: new Date(t).toISOString().slice(0, 10), k, p }); }, P = new Map(all('posts').map(p => [p.id, p]));
  all('programs').forEach(p => p.kind === 'workshop' && p.status === 'approved' && add(p.owner, p.created, 'work', 30)); all('proposals').forEach(p => p.status === 'approved' && add(p.owner, p.created, 'idea', 20));
  all('posts').forEach(p => p.files?.length || p.url ? add(p.owner, p.created, 'res', 5) : add(p.owner, p.created, 'talk', 3)); all('links').forEach(p => add(p.owner, p.created, 'res', 3));
  all('comments').forEach(c => { const o = P.get(c.post)?.owner; if (!c.kind) add(c.owner, c.created, 'talk', 1); else if (c.kind === 'like' && o !== c.owner) add(o, c.created, 'like', 1); else if (c.kind === 'doc' && c.authorRole === 'supervisor') add(o, c.created, 'doc', 15); });
  all('certificates').forEach(c => add(c.owner, c.created, 'learn', 15)); all('awards').forEach(a => add(a.to, a.created, 'award', 10));
  return all('profiles').filter(p => p.role === 'teacher').map(p => { const X = E.filter(e => e.u === p.id), n = {}, day = {}; let pts = 0; for (const e of X) { n[e.k] = (n[e.k] || 0) + 1; if (['talk', 'like'].includes(e.k)) day[e.d] = (day[e.d] || 0) + e.p; else pts += e.p; } pts += Object.values(day).reduce((s, v) => s + Math.min(10, v), 0); return { id: p.id, name: p.name, subject: p.subject, n, points: pts }; });
}
export const myRow = () => { const L = S.mode === 'preview' ? compute(null) : S.board?.all || []; return L.find(r => r.id === S.me.id) || { n: {}, points: 0 }; };
const AW = { star: ['نجمة الشهر', 'star'], lead: ['مبادرة ملهمة', 'bulb'], post: ['مشاركة متميزة', 'chat'], sheet: ['ورقة عمل متميزة', 'file'], impact: ['أثر في نواتج التعلم', 'target'], thanks: ['رسالة شكر', 'heart'] };
const awards = () => all('awards').sort((a, b) => b.created.localeCompare(a.created));
const steps = () => { // خطوات واضحة نحو الهدف، تُعلَّم تلقائيًا عند إنجازها
  const has = t => all(t).some(mine), n = myRow().n;
  return [[has('comments') || has('posts'), 'شاركي في نقاش مع زميلاتك', 'نقاش أو تعليق', 'communities', 'chat'], [!!n.res, 'أضيفي ورقة عمل أو موردًا نافعًا', 'ملف أو رابط', 'communities', 'file'], [!!n.learn, 'أكملي برنامجًا تدريبيًا واحصلي على شهادته', '15 نقطة', 'training', 'play'], [!!n.idea, 'قدّمي مقترحًا يُعتمد في خطة المدرسة', '20 نقطة', 'proposals', 'bulb'], [!!n.work, 'قدّمي ورشة لزميلاتك', '30 نقطة', 'training', 'users']];
};
const track = pts => { const st = stageOf(pts); return h`<ol class="trail" style="--p:${Math.min(100, (st + (st < 4 ? (pts - STAGES[st][1]) / (STAGES[st + 1][1] - STAGES[st][1]) : 0)) * 25)}%">${STAGES.map((s, i) => h`<li class="${i < st ? 'on' : i === st ? 'now' : ''}" ${i === st ? raw('aria-current="step"') : ''}>${plant(i, 54)}<b>${s[0]}</b><small>${s[1] ? cnt(s[1], 'نقطة', 'نقطتان', 'نقاط', 'نقطة') : 'البداية'}</small></li>`)}</ol>`; };
const nextLine = pts => { const st = stageOf(pts), nx = STAGES[st + 1]; return nx ? `بقي ${cnt(nx[1] - pts, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة')} لتصبح غرستك «${nx[0]}»` : 'وصلتِ إلى أعلى مرحلة، وأثرك يمتد لزميلاتك'; };
export const journeyCard = () => { const r = myRow(), st = stageOf(r.points), nx = steps().find(s => !s[0]); return h`<section class="card grow"><div class="gp">${plant(st, 128)}</div><div class="stackg"><div><h2>غرستك الآن: ${STAGES[st][0]}</h2><p class="mut">${nextLine(r.points)}</p></div>${bar(st < 4 ? 100 * (r.points - STAGES[st][1]) / (STAGES[st + 1][1] - STAGES[st][1]) : 100)}<div class="row"><b class="num">${cnt(r.points, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة')}</b>${nx ? h`<a class="btn mini" href="#${nx[3]}">${ic(nx[4])}خطوتك التالية: ${nx[1]}</a>` : ''}<a class="btn ghost mini" href="#journey">رحلتي كاملة</a></div></div></section>`; };
function journey() {
  const r = myRow(), S5 = steps(), done = S5.filter(s => s[0]).length, A = awards().filter(a => a.to === S.me.id);
  return h`${head('رحلتي', 'كل مشاركة تسقي غرستك. امضي خطوة خطوة حتى تثمر.')}${journeyCard()}<section class="card"><header>${ic('trend')}<h2>مراحل النمو</h2></header>${track(r.points)}</section>
  <div class="g2"><section class="card"><header>${ic('target')}<h2>خطواتي نحو الهدف</h2><span class="tag ${done === 5 ? 'g' : ''}">${done} من 5</span></header>${bar(done * 20)}<div class="list">${S5.map(s => h`<a class="pk step ${s[0] ? 'ok' : ''}" href="#${s[3]}"><span class="sb2">${ic(s[0] ? 'check' : s[4])}</span><span>${s[1]}<small>${s[0] ? 'أنجزتِها' : s[2]}</small></span>${s[0] ? '' : ic('go')}</a>`)}</div></section>
  <section class="card"><header>${ic('star')}<h2>كيف تنمو الغرسة؟</h2></header><div class="list">${POINTS.map(([k, t, p, i]) => h`<div class="pr" style="grid-template-columns:auto minmax(0,1fr) auto auto">${ic(i)}<span>${t}</span><span class="mut">${r.n[k] ? `${r.n[k]}×` : ''}</span><b>+${p}</b></div>`)}</div><p class="mut sm">نكافئ الأثر قبل العدد: للنقاشات والتعليقات والاستحسان سقف 10 نقاط يوميًا.</p></section></div>
  <section class="stackg"><h2>تكريماتي</h2>${A.length ? h`<div class="g3">${A.map(award)}</div>` : empty('award', 'تكريمك الأول في الطريق', 'عندما تكرّمك المشرفة أو المديرة تظهر رسالتها هنا، ويمكنك تنزيلها كشهادة شكر.')}</section>`;
}
const award = a => h`<article class="card aw"><header><span class="med">${ic(AW[a.kind]?.[1] || 'star')}</span><div><h3>${AW[a.kind]?.[0] || 'تكريم'}</h3><small class="mut">${ago(a.created)}</small></div></header><b>أ. ${a.toName}</b><p class="pre">${a.text}</p><small class="mut">من أ. ${a.author}</small><div class="row">${a.to === S.me.id || can('supervisor', 'principal') ? btn('awardPdf', 'شهادة شكر', 'down', { id: a.id, cls: 'ghost mini' }) : ''}${can('supervisor') || mine(a) ? btn('awardDel', 'حذف', 'trash', { id: a.id, cls: 'ghost mini' }) : ''}</div></article>`;
const CAT = [['work', 'رائدة الورش', 'ورش معتمدة', 'bulb'], ['res', 'صانعة الموارد', 'أوراق عمل وموارد', 'file'], ['idea', 'شريكة التحسين', 'مقترحات معتمدة', 'plan'], ['talk', 'صوت المجتمعات', 'نقاشات وتعليقات', 'chat'], ['learn', 'المتعلمة المثابرة', 'شهادات تدريب', 'play'], ['doc', 'صاحبة الممارسة الملهمة', 'ممارسات موثقة', 'award']];
const avatar = n => h`<span class="av teacher">${(n || '؟')[0]}</span>`;
function honor() {
  const B = board(ui.per), top = B.slice(0, 3), A = awards(), cats = CAT.map(c => { const m = Math.max(0, ...B.map(r => r.n[c[0]] || 0)); return { c, m, w: m ? B.filter(r => r.n[c[0]] === m).slice(0, 3) : [] }; }).filter(x => x.m), tot = B.reduce((s, r) => s + Object.entries(r.n).reduce((a, [k, v]) => a + (['like', 'award'].includes(k) ? 0 : v), 0), 0);
  return h`${head('لوحة التميز', 'نحتفي بمعلمات يصنعن الفرق: ورشة، أو ورقة عمل، أو فكرة، أو كلمة أفادت زميلة.', can('supervisor', 'principal') ? btn('awardNew', 'تكريم معلمة', 'star', { cls: 'gold' }) : h`<a class="btn" href="#journey">${ic('trend')}رحلتي</a>`)}
  <div class="seg">${[['month', 'هذا الشهر'], ['all', 'منذ البداية']].map(([k, t]) => h`<button data-act="honorPer" data-id="${k}" aria-pressed="${String(ui.per === k)}">${t}</button>`)}</div>
  ${!B.length && !A.length ? empty('star', 'اللوحة تنتظر أول اسم', 'تظهر هنا أسماء المعلمات فور مشاركتهن بورشة أو مورد أو مقترح أو نقاش.') : ''}
  ${top.length ? h`<section class="pod">${top.map((r, i) => h`<article class="p${i + 1}"><span class="rk">${['الأولى', 'الثانية', 'الثالثة'][i]}</span>${plant(stageOf(r.points), i ? 88 : 112)}<b>أ. ${r.name}</b><small>${r.subject || ''}</small><span class="tag gold">${cnt(r.points, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة')}</span></article>`)}</section><p class="okm">${ui.per === 'month' ? 'هذا الشهر' : 'منذ البداية'}: ${cnt(tot, 'مشاركة واحدة', 'مشاركتان', 'مشاركات', 'مشاركة')} من ${cnt(B.length, 'معلمة واحدة', 'معلمتين', 'معلمات', 'معلمة')}. شكرًا لكل من أسهمت.</p>` : ''}
  ${cats.length ? h`<section class="stackg"><h2>نجمات المجالات</h2><div class="g3">${cats.map(({ c, m, w }) => h`<article class="card hov"><header><span class="med">${ic(c[3])}</span><div><h3>${c[1]}</h3><small class="mut">${c[2]}: ${m}</small></div></header>${w.map(r => h`<div class="row">${avatar(r.name)}<b>أ. ${r.name}</b></div>`)}</article>`)}</div></section>` : ''}
  ${A.length ? h`<section class="stackg"><h2>رسائل التكريم</h2><div class="g3">${A.slice(0, 12).map(award)}</div></section>` : ''}
  ${can('supervisor', 'principal') && B.length ? h`<section class="card"><header>${ic('users')}<h2>جميع المشاركات</h2></header><p class="mut sm">هذه القائمة تظهر لك وللإدارة فقط.</p><div class="list">${B.map(r => h`<div class="row">${avatar(r.name)}<b>${r.name}</b>${tag(STAGES[stageOf((S.mode === 'preview' ? compute(null) : S.board.all).find(x => x.id === r.id)?.points || 0)][0], 'g')}<span class="mut">${cnt(r.points, 'نقطة واحدة', 'نقطتان', 'نقاط', 'نقطة')}</span><span class="sp">${btn('awardNew', 'تكريم', 'star', { id: r.id, cls: 'ghost mini' })}</span></div>`)}</div></section>` : ''}`;
}
export const honorStrip = () => { const a = awards()[0], B = board('month').slice(0, 3); if (!a && !B.length) return ''; return h`<section class="card honor"><header><span class="med">${ic('star')}</span><h2>نجمات هذا الشهر</h2><span class="sp"><a class="btn ghost mini" href="#honor">لوحة التميز</a></span></header><div class="row">${B.map(r => h`<span class="tag gold">${ic('star')}أ. ${r.name}</span>`)}</div>${a ? h`<p><b>${AW[a.kind]?.[0]}: أ. ${a.toName}</b><br><span class="mut">${a.text}</span></p>` : ''}</section>`; };

// الترحيب بالاسم: مرة عند الدخول، ومرة في كل يوم جديد
export function welcome(force) {
  const key = 'sanad-hi-' + S.me.id, d = new Date().toDateString(); try { if (!force && localStorage.getItem(key) === d) return; localStorage.setItem(key, d); } catch { /* اختياري */ }
  const hr = new Date().getHours(), me = S.me, T = can('teacher'), r = T ? myRow() : null, A = T ? awards().find(a => a.to === me.id) : null, fresh = A && Date.now() - new Date(A.created) < 7 * 864e5, st = r ? stageOf(r.points) : 2;
  const msg = T ? (fresh ? `${AW[A.kind][0]} من أ. ${A.author}: «${A.text}»` : r.points ? nextLine(r.points) : 'غرستك بذرة اليوم، وأول مشاركة تجعلها تنمو') : can('principal') ? 'بمتابعتك ينمو أثر المدرسة كل يوم' : 'من التشخيص إلى التحسين، ومن الدعم إلى التميز';
  const w = document.createElement('div'); w.className = 'hi'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'ترحيب');
  put(w, h`<div>${plant(st, 150)}<h2>${hr >= 4 && hr < 12 ? 'صباح الخير' : 'مساء الخير'} يا أ. ${me.first}</h2><p>${msg}</p><button class="btn gold">هيا نبدأ</button></div>`);
  const x = () => { w.classList.add('bye'); setTimeout(() => w.remove(), 350); removeEventListener('keydown', k); }, k = e => e.key === 'Escape' && x(); w.onclick = x; addEventListener('keydown', k); document.body.append(w); $('button', w).focus({ preventScroll: true }); if (fresh) celebrate(); setTimeout(() => w.isConnected && x(), 7000);
}
// احتفال عند الانتقال إلى مرحلة جديدة
export function checkStage() { if (!can('teacher')) return; const p = myRow().points, st = stageOf(p), key = 'sanad-stage-' + S.me.id; let o = null; try { o = localStorage.getItem(key); localStorage.setItem(key, st); } catch { return; } if (o != null && st > +o) { celebrate(); toast(`مبارك! أصبحت غرستك «${STAGES[st][0]}»`); } }
export const views = { journey: { html: journey }, honor: { html: honor } };
export const acts = {
  honorPer: e => { ui.per = e.dataset.id; refresh(); },
  awardNew: e => { const T = all('profiles').filter(p => p.role === 'teacher'); if (!T.length) throw new Error('لا توجد معلمات مسجلات بعد.'); formBox('تكريم معلمة', [{ k: 'to', label: 'المعلمة', type: 'select', req: 1, options: T.map(p => [p.id, p.name]), value: e.dataset.id }, { k: 'kind', label: 'نوع التكريم', type: 'select', options: Object.entries(AW).map(([k, v]) => [k, v[0]]), value: e.dataset.v || 'post' }, { k: 'text', label: 'كلمة التكريم', type: 'textarea', rows: 4, req: 1, value: '', ph: 'اذكري ما فعلته تحديدًا وأثره، مثل: ورقة عمل الفهم القرائي أفادت الصف الثالث.' }], async v => { await api.put('awards', { ...v, toName: get('profiles', v.to).name }); celebrate(); toast('ظهر التكريم في لوحة التميز ووصلها إشعار'); refresh(); }, { ok: 'إرسال التكريم', intro: 'يظهر التكريم لجميع منسوبات المدرسة ويضيف 10 نقاط لغرستها.' }); },
  awardDel: async e => { const a = get('awards', e.dataset.id); if (await confirmBox('حذف التكريم', `سيُحذف تكريم أ. ${a.toName} من لوحة التميز.`, 'حذف')) { await api.del('awards', a.id); refresh(); } },
  awardPdf: async e => { const a = get('awards', e.dataset.id); toast('جارٍ تجهيز شهادة الشكر…'); await thanks({ ...a, title: AW[a.kind]?.[0] || 'تكريم' }); },
};
