// لوحات التحكم: لوحة مستقلة لكل دور
import { h, raw, ic, ring, chip, tag, btn, bar, empty, pc, left, days, diff, fmtS, fmt, hij, wd, ago, modal, cnt, greet } from '../ui.js';
import { all, get, can, S, mine, school } from '../store.js';
import { AREAS, LEVELS, levelOf, SOURCES, FLOW, PLAN, areaName, areaRank, nextTarget, gradeName } from '../data.js';
import { SCENE } from '../gate.js';
import { journeyCard, honorStrip } from './honor.js';
import { bulStrip } from './bulletins.js';
import { starsCard, starsBoard } from './quiz.js';
import { iniInvite, iniStrip } from './initiatives.js';
import { achievements } from './achieve.js';
import { reportSlots } from './reports.js';
import { quoteStrip } from './quotes.js';
import { giftStrip } from './gifts.js';
import { meetEvents } from '../remind.js';
export const refresh = () => dispatchEvent(new Event('sanad:render'));
export const latest = t => all('reports').filter(r => r.type === t && r.status === 'approved').sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
export const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
export const planPct = p => { const a = (p.items || []).map(i => i.progress || 0); return a.length ? Math.round(avg(a)) : null; };
const ui = { area: 'out', level: 0, sort: 'asc' };
export function upcoming(n = 60) { // المواعيد القادمة: التقويم + إجراءات الخطط
  const E = [...all('events'), ...meetEvents()].map(e => ({ ...e, d: diff(e.start), ed: diff(e.end || e.start) })), P = all('plans').filter(p => p.status === 'published' || can('supervisor')).flatMap(p => (p.items || []).filter(i => i.to && (i.progress || 0) < 100).map(i => ({ title: 'استكمال: ' + i.action, kind: 'own', start: i.to, d: diff(i.to), ed: diff(i.to), route: 'plans' })));
  return [...E, ...P].filter(e => e.ed >= 0 && e.d <= n).sort((a, b) => a.d - b.d);
}
export const alertText = e => e.d < 0 ? `جارية الآن: ${e.title}` : e.d === 0 ? `اليوم: ${e.title}` : e.d === 1 ? `غدًا: ${e.title}` : `تبقى ${days(e.d)} على ${e.title}`;
const alerts = () => { const u = upcoming(), main = u.filter(e => e.kind !== 'day'), a = [...main.slice(0, 3), ...u.filter(e => e.kind === 'day' && e.d <= 14).slice(0, 1)]; return a.length ? h`<div class="alerts">${a.map(e => h`<a href="#${e.route || 'calendar'}">${ic(e.kind === 'holiday' ? 'sun' : e.kind === 'exam' ? 'edit' : 'clock')}<b>${alertText(e)}</b></a>`)}</div>` : ''; };
const hero = (t, p, side) => h`<section class="hero">${SCENE}<div><h1>${t}</h1><p>${p}</p>${alerts()}</div>${side ? h`<div class="rings">${side}</div>` : ''}</section>`;
const dateLine = () => { const d = new Date(); return `${wd(d)} ${fmt(d)}`; };
const kpi = (v, l, i, href, suf = '') => h`<a class="kpi hov" href="#${href}"><span class="ib">${ic(i)}</span><span><b>${v == null ? '—' : h`<span data-count="${v}" style="color:inherit;font:inherit;display:inline">${v}</span>${suf}`}</b><span>${l}</span></span></a>`;

// أزواج المؤشرات بين الخارجي والذاتي
export function pairs() {
  const x = latest('external'), s = latest('self'), M = new Map();
  x?.rows.forEach(r => M.set(r.code || r.text, { key: r.code || r.text, text: r.text, code: r.code, area: r.area, ext: r.score, note: r.note, domain: r.domain, standard: r.standard }));
  s?.rows.forEach(r => { const k = r.code || r.text, p = M.get(k); if (p) p.self = r.score; else M.set(k, { key: k, text: r.text, code: r.code, area: r.area, self: r.score, domain: r.domain, standard: r.standard }); });
  return [...M.values()].map(p => ({ ...p, main: p.ext ?? p.self }));
}
const track = p => h`<span class="tr" data-tip="${[p.ext != null && `الخارجي ${p.ext}%`, p.self != null && `الذاتي ${p.self}%`, p.ext != null && p.self != null && `الفرق ${+(p.self - p.ext).toFixed(2)} نقطة`].filter(Boolean).join('، ')}"><i class="th" style="right:${sc(90)}%"></i>${p.ext != null && p.self != null ? h`<i class="ln" style="right:${sc(Math.min(p.ext, p.self))}%;width:${Math.abs(p.ext - p.self) * 2}%"></i>` : ''}${p.self != null ? h`<i class="m s" style="right:${sc(p.self)}%"></i>` : ''}${p.ext != null ? h`<i class="m" style="right:${sc(p.ext)}%"></i>` : ''}</span>`;
const sc = v => Math.max(0, Math.min(100, (v - 50) * 2)); // المحور من 50 إلى 100
function analytics() {
  const P = pairs(); if (!P.length) return empty('chart', 'لا توجد تقارير معتمدة بعد', can('supervisor') ? 'ارفعي تقرير التقويم الخارجي أو الذاتي لتظهر المقارنات هنا.' : 'ستظهر النتائج فور اعتماد المشرفة للتقارير.', can('supervisor') ? h`<a class="btn" href="#reports">${ic('up')}رفع تقرير</a>` : '');
  const rows = AREAS.map(a => { const r = P.filter(p => p.area === a.id); return { a, n: r.length, ext: avg(r.filter(p => p.ext != null).map(p => p.ext)), self: avg(r.filter(p => p.self != null).map(p => p.self)), gap: r.filter(p => p.main < 90).length }; }).filter(r => r.n);
  if (!rows.some(r => r.a.id === ui.area)) ui.area = rows[0].a.id;
  const inA = P.filter(p => p.area === ui.area), list = inA.filter(p => !ui.level || levelOf(p.main).id === ui.level).sort((a, b) => ui.sort === 'asc' ? a.main - b.main : b.main - a.main);
  const L = LEVELS.map(l => ({ l, n: inA.filter(p => levelOf(p.main).id === l.id).length })).filter(x => x.n);
  return h`<section class="g21"><div class="card"><header>${ic('chart')}<h2>مقارنة المجالات: الخارجي والذاتي</h2></header><p class="mut sm">متوسط درجات المؤشرات في كل مجال. اختاري مجالًا لتتغير المؤشرات أدناه.</p><div class="lg"><span><i></i>التقويم الخارجي</span><span><i class="k2"></i>التقويم الذاتي</span></div>
  <div class="ab">${rows.map(r => h`<button data-act="dashArea" data-id="${r.a.id}" aria-pressed="${String(r.a.id === ui.area)}"><span class="nm">${ic(r.a.icon)}${r.a.name}</span><span class="bs">${[['ext', 'الخارجي'], ['self', 'الذاتي']].map(([k, n]) => r[k] == null ? '' : h`<span class="b1 ${k === 'self' ? 's' : ''}" data-tip="${r.a.name}، ${n}: ${r[k].toFixed(2)}% (${cnt(r.n, 'مؤشر واحد', 'مؤشران', 'مؤشرات', 'مؤشرًا')})"><span><u style="width:${r[k]}%"></u></span><b class="num ltr">${r[k].toFixed(1)}%</b></span>`)}</span></button>`)}</div></div>
  <div class="card"><header>${ic('layers')}<h2>مستويات مؤشرات ${areaName(ui.area)}</h2></header><div class="dist">${L.map(x => h`<button class="${x.l.cls}" style="flex:${x.n}" data-act="dashLevel" data-id="${x.l.id}" data-tip="${x.l.name} (${x.l.range}): ${x.n}" aria-label="تصفية بمستوى ${x.l.name}، العدد ${x.n}">${x.n}</button>`)}</div><div class="row">${L.map(x => h`<span class="lv ${x.l.cls}">${ic(x.l.icon)}${x.l.name} ${x.n}</span>`)}</div><p class="mut sm">تصنيف المؤشرات حسب درجة التقويم الخارجي، وحسب الذاتي لما لا يقابله مؤشر خارجي.</p>
  ${(() => { const d = P.filter(p => p.ext != null && p.self != null).sort((a, b) => (b.self - b.ext) - (a.self - a.ext))[0]; return d ? h`<div class="okm"><b>أوسع فرق بين التقريرين</b><br>${d.text}<br>الذاتي ${pc(d.self)} مقابل الخارجي ${pc(d.ext)}، بفرق ${+(d.self - d.ext).toFixed(2)} نقطة.</div>` : ''; })()}</div></section>
  <section class="card"><header>${ic('target')}<h2>مؤشرات ${areaName(ui.area)}</h2><span class="tag">${list.length}</span><span class="sp row">${ui.level ? btn('dashLevel', 'كل المستويات', 'x', { id: ui.level, cls: 'ghost mini' }) : ''}${btn('dashSort', ui.sort === 'asc' ? 'الأدنى أولًا' : 'الأعلى أولًا', 'sort', { cls: 'ghost mini' })}</span></header><div class="lg"><span><i class="dot"></i>خارجي</span><span><i class="k2"></i>ذاتي</span><span><i style="background:var(--goldf);width:4px"></i>حد التميز 90</span><span>المحور من 50 إلى 100</span></div>
  <div class="dm">${list.map(p => h`<button data-act="indicator" data-id="${p.key}"><span class="t">${p.text}<small>${p.code ? h`<span class="ltr">${p.code}</span>، ` : ''}${p.standard || ''}</small></span>${track(p)}<span class="row"><b class="num ltr">${pc(p.main)}</b>${chip(p.main)}</span></button>`)}</div></section>`;
}
const nf = { g: '', s: '' };
function nafs() {
  const r = latest('nafs'); if (!r) return ''; const G = [...new Set(r.rows.map(x => x.grade).filter(Boolean))], U = [...new Set(r.rows.map(x => x.subject).filter(Boolean))], R = r.rows.map((x, i) => ({ ...x, i })).filter(x => (!nf.g || x.grade === nf.g) && (!nf.s || x.subject === nf.s));
  const sg = (k, L, all) => L.length > 1 ? h`<div class="seg wrap">${[['', all], ...L.map(v => [v, k === 'g' ? gradeName(v) : v])].map(([v, t]) => h`<button data-act="nafsF" data-v="${k}" data-id="${v}" aria-pressed="${String(nf[k] === v)}">${t}</button>`)}</div>` : '';
  return h`<section class="card"><header>${ic('award')}<h2>${r.title}</h2><span class="sp"><a class="btn ghost mini" href="#reports">التفاصيل</a></span></header><div class="row">${sg('g', G, 'كل الصفوف')}${sg('s', U, 'كل المواد')}</div><div class="lg"><span><i class="k3"></i>نسبة الإتقان أو الاجتياز</span><span><i style="background:var(--gold);width:4px"></i>المستهدف</span></div><div class="nf">${R.sort((a, b) => a.score - b.score).map(x => h`<div data-tip="${x.text}: ${x.score}%${x.target ? `، المستهدف ${x.target}%، الفجوة ${+(x.target - x.score).toFixed(1)} نقطة` : ''}${x.prev ? `، ${x.prevYear || 'العام السابق'}: ${x.prev}%` : ''}"><span>${x.text}${x.prev ? h`<small class="mut"> (${x.prevYear || 2025}: ${x.prev}%)</small>` : ''}</span><span class="tk"><u style="width:${x.score}%"></u>${x.target ? h`<s style="right:${x.target}%"></s>` : ''}</span><b class="num ltr">${x.score}%</b></div>`)}</div><p class="mut sm">المصدر: ${r.source || 'إدخال المشرفة'}</p></section>`;
}
function strengths() {
  const P = pairs(); if (!P.length) return ''; const s = [...P].sort((a, b) => b.main - a.main).slice(0, 5), w = P.filter(p => p.main < 90).sort((a, b) => a.main - b.main).slice(0, 5);
  const li = (p, g) => h`<button class="pk" data-act="indicator" data-id="${p.key}" style="text-align:start;width:100%"><span>${p.text}<small>${areaName(p.area)}${g ? `، الفجوة عن التميز ${+(90 - p.main).toFixed(2)} نقطة` : ''}</small></span><b class="num ltr">${pc(p.main)}</b></button>`;
  return h`<section class="g2"><div class="card"><header>${ic('alert')}<h2>أولويات التحسين</h2></header><div class="list">${w.length ? w.map(p => li(p, 1)) : 'جميع المؤشرات في مستوى التميز.'}</div></div><div class="card"><header>${ic('award')}<h2>أبرز نقاط القوة</h2></header><div class="list">${s.map(p => li(p))}</div></div></section>`;
}
function execution() {
  const P = all('plans').filter(p => (p.items || []).length && (p.status === 'published' || can('supervisor')));
  const im = P.flatMap(p => p.items.filter(i => i.after != null && i.score != null).map(i => ({ ...i, gain: i.after - i.score })));
  return h`<section class="g2"><div class="card"><header>${ic('plan')}<h2>تنفيذ الخطط</h2></header>${P.length ? P.map(p => h`<a href="#plans" data-act="openPlan" data-id="${p.id}" style="color:inherit;text-decoration:none" class="list"><span class="row"><b>${p.title}</b><b class="num ltr sp">${planPct(p)}%</b></span>${bar(planPct(p))}<small class="mut">المكتمل ${p.items.filter(i => i.progress >= 100).length} من ${p.items.length}</small></a>`) : h`<p class="mut">لم تُنشر خطة تفصيلية بعد.</p>`}</div>
  <div class="card"><header>${ic('trend')}<h2>الأثر المتحقق</h2></header>${im.length ? h`<div class="list">${im.sort((a, b) => b.gain - a.gain).slice(0, 5).map(i => h`<div class="pk" style="cursor:default"><span>${i.indicator}<small>من ${pc(i.score)} إلى ${pc(i.after)}</small></span><b class="num ltr">${i.gain > 0 ? '+' : ''}${+i.gain.toFixed(2)}</b></div>`)}</div>` : h`<p class="mut">يظهر الأثر هنا بعد إدخال «الدرجة بعد التنفيذ» لإجراءات الخطة، فتُقارن بالدرجة قبل التنفيذ.</p>`}</div></section>`;
}
const teachers = () => all('profiles').filter(p => p.role === 'teacher');
export const progOf = (id, u) => get('progress', `${u}_${id}`)?.pct || 0;
function trainingBoard() {
  const G = all('programs').filter(p => p.status === 'approved'), Ts = teachers();
  return h`<section class="card"><header>${ic('play')}<h2>تقدم المعلمات في التدريب</h2><span class="sp"><a class="btn ghost mini" href="#training">البرامج</a></span></header>${!G.length ? h`<p class="mut">لا توجد برامج تدريبية منشورة بعد.</p>` : !Ts.length ? h`<p class="mut">لا توجد معلمات مسجلات بعد.</p>` : h`<div class="list">${Ts.map(t => { const v = Math.round(avg(G.map(g => progOf(g.id, t.id)))); return h`<div class="pr"><b style="min-width:130px">${t.name}</b>${bar(v)}<b class="num ltr">${v}%</b></div>`; })}</div>`}</section>`;
}
function queue() {
  const st = can('principal') ? 'submitted' : 'forwarded', q = [...all('proposals').map(p => ({ ...p, r: 'proposals', k: 'مقترح' })), ...all('programs').map(p => ({ ...p, r: 'training', k: 'ورشة' }))].filter(p => p.status === st), pe = can('supervisor') ? all('profiles').filter(p => p.role === 'pending') : [];
  if (!q.length && !pe.length) return '';
  return h`<section class="card"><header>${ic('bell')}<h2>بانتظار قرارك</h2><span class="tag gold">${q.length + pe.length}</span></header><div class="list">${pe.map(p => h`<a class="pk" href="#members" style="color:inherit;text-decoration:none"><span>طلب تسجيل: ${p.name}<small>${ago(p.created_at)}</small></span>${ic('go')}</a>`)}${q.map(p => h`<a class="pk" href="#${p.r}" style="color:inherit;text-decoration:none"><span>${p.title}<small>${p.k} من ${p.author}، ${ago(p.created)}</small></span>${ic('go')}</a>`)}</div></section>`;
}
const rings = () => { const x = latest('external'), s = latest('self'); return x || s ? [x && ring(x.overall ?? avg(x.rows.map(r => r.score)), 'الأداء العام في التقويم الخارجي', 'التقويم الخارجي', 120), s && ring(s.overall ?? avg(s.rows.map(r => r.score)), 'الأداء العام في التقويم الذاتي', 'التقويم الذاتي', 120)].filter(Boolean) : null; };
const gaps = () => pairs().filter(p => p.main < 90).length;
const exec = () => { const a = all('plans').filter(p => p.status === 'published').map(planPct).filter(v => v != null); return a.length ? Math.round(avg(a)) : null; };
const prog = () => { const G = all('programs').filter(p => p.status === 'approved'), t = teachers(); return G.length && t.length ? Math.round(avg(t.flatMap(x => G.map(g => progOf(g.id, x.id))))) : null; };
const supervisor = () => h`${hero(`${greet()} أ. ${S.me.first}`, h`${dateLine()}<br>${school().name || ''}`, rings())}${quoteStrip()}
 <section class="kp">${kpi(gaps(), 'المؤشرات دون حد التميز', 'alert', 'reports')}${kpi(exec(), 'متوسط تنفيذ الخطط المنشورة', 'plan', 'plans', '%')}${kpi(prog(), 'متوسط إنجاز التدريب', 'play', 'training', '%')}${kpi(all('proposals').filter(p => p.status === 'approved').length, 'مقترحات معتمدة من المعلمات', 'bulb', 'proposals')}</section>${queue()}${reportSlots()}${iniStrip()}${honorStrip()}${analytics()}${strengths()}${nafs()}${execution()}${trainingBoard()}${starsBoard()}${giftStrip()}`;
const principal = () => h`${hero(school().name || 'لوحة المدرسة', h`${greet()} أ. ${S.me.first}<br>${dateLine()}`, rings())}${quoteStrip()}${queue()}
 <section class="kp">${kpi(exec(), 'متوسط تنفيذ الخطط', 'plan', 'plans', '%')}${kpi(gaps(), 'المؤشرات دون حد التميز', 'alert', 'reports')}${kpi(teachers().length, 'معلمات مسجلات', 'users', 'communities')}${kpi(prog(), 'متوسط إنجاز التدريب', 'play', 'training', '%')}</section>${iniStrip()}${honorStrip()}${execution()}${strengths()}${analytics()}${nafs()}${trainingBoard()}${starsBoard()}${giftStrip()}`;
function teacher() {
  const G = all('programs').filter(p => p.status === 'approved'), me = S.me.id, next = G.map(g => ({ g, p: progOf(g.id, me) })).sort((a, b) => (a.p >= 95) - (b.p >= 95) || b.p - a.p), mn = all('proposals').filter(mine), ps = all('posts').sort((a, b) => b.created.localeCompare(a.created)).slice(0, 4), pr = pairs().filter(p => p.main < 90).sort((a, b) => a.main - b.main).slice(0, 4), certs = all('certificates').filter(mine).length, contrib = mn.length + all('posts').filter(mine).length + all('links').filter(mine).length;
  return h`${hero(`${greet()} أ. ${S.me.first}`, dateLine(), G.length ? [ring(Math.round(avg(next.map(n => n.p))), 'إنجازي في التدريب', 'إنجازي في التدريب', 120)] : null)}${quoteStrip()}${journeyCard()}${starsCard()}${giftStrip()}${bulStrip()}${iniInvite()}${honorStrip()}
  <section class="kp">${kpi(contrib, 'مشاركاتي في المنصة', 'chat', 'communities')}${kpi(mn.filter(p => p.status === 'approved').length, 'مقترحاتي المعتمدة', 'bulb', 'proposals')}${kpi(certs, 'شهاداتي', 'award', 'training')}${kpi(G.length, 'برامج تدريبية متاحة', 'play', 'training')}</section>
  <section class="g2"><div class="card"><header>${ic('play')}<h2>واصلي التعلم</h2></header>${next.length ? next.slice(0, 3).map(({ g, p }) => h`<a href="#training" data-act="openProgram" data-id="${g.id}" class="pk" style="color:inherit;text-decoration:none"><span><b>${g.title}</b>${bar(p)}<small>${p ? `أنجزتِ ${p}%` : 'لم تبدئي بعد'}</small></span>${ic('go')}</a>`) : h`<p class="mut">ستظهر البرامج هنا فور نشرها.</p>`}</div>
  <div class="card"><header>${ic('bulb')}<h2>مقترحاتي</h2><span class="sp">${btn('newProposal', 'مقترح جديد', 'plus', { cls: 'mini' })}</span></header>${mn.length ? mn.slice(0, 4).map(p => h`<a href="#proposals" class="pk" style="color:inherit;text-decoration:none"><span>${p.title}<small>${ago(p.updated)}</small></span>${tag(...FLOW[p.status])}</a>`) : h`<p class="mut">فكرتك قد تصبح جزءًا من خطة المدرسة. قدّميها وتابعي اعتمادها خطوة بخطوة.</p>`}</div></section>
  <section class="g2"><div class="card"><header>${ic('target')}<h2>أين تحتاجك المدرسة؟</h2></header><p class="mut sm">أعلى أولويات التحسين في التقارير المعتمدة.</p><div class="list">${pr.map(p => h`<button class="pk" data-act="indicator" data-id="${p.key}" style="text-align:start;width:100%"><span>${p.text}<small>${areaName(p.area)}</small></span>${chip(p.main)}</button>`)}</div></div>
  <div class="card"><header>${ic('users')}<h2>جديد المجتمعات</h2></header>${ps.length ? ps.map(p => h`<a href="#communities" data-act="openCommunity" data-id="${p.community}" class="pk" style="color:inherit;text-decoration:none"><span>${(p.text || '').slice(0, 110)}<small>${p.author}، ${ago(p.created)}</small></span></a>`) : h`<p class="mut">كوني أول من يفتح نقاشًا مع زميلاتك.</p><a class="btn" href="#communities">${ic('chat')}إلى المجتمعات</a>`}</div></section>${nafs()}`;
}
export const views = { home: { html: () => ({ supervisor, principal, teacher, observer: achievements })[S.me.role]() } };
export const acts = {
  nafsF: e => { nf[e.dataset.v] = e.dataset.id; refresh(); },
  dashArea: e => { ui.area = e.dataset.id; ui.level = 0; refresh(); }, dashLevel: e => { const v = +e.dataset.id; ui.level = ui.level === v ? 0 : v; refresh(); }, dashSort: () => { ui.sort = ui.sort === 'asc' ? 'desc' : 'asc'; refresh(); },
  indicator: e => {
    const p = pairs().find(x => x.key === e.dataset.id); if (!p) return; const it = all('plans').flatMap(q => (q.items || []).filter(i => p.code && i.code === p.code).map(i => ({ ...i, plan: q })));
    modal('بطاقة المؤشر', h`<div class="stackg"><div><b style="font-size:19px">${p.text}</b><p class="mut">${p.code ? h`<span class="ltr">${p.code}</span>، ` : ''}${[p.domain, p.standard, areaName(p.area)].filter(Boolean).join('، ')}</p></div><div class="row" style="justify-content:space-around">${p.ext != null ? ring(p.ext, 'الخارجي', 'التقويم الخارجي') : ''}${p.self != null ? ring(p.self, 'الذاتي', 'التقويم الذاتي') : ''}</div><div class="row">${chip(p.main)}${p.main < 90 ? tag(`الفجوة عن التميز ${+(90 - p.main).toFixed(2)} نقطة`, 'o') : tag('مؤشر قوة', 'g')}</div>${p.note ? h`<div><h3>توصية تقرير التقويم الخارجي</h3><p>${p.note}</p></div>` : ''}${it.length ? h`<div><h3>إجراءات في الخطط (${it.length})</h3><div class="list">${it.slice(0, 5).map(i => h`<div class="pk" style="cursor:default"><span>${i.action}<small>${i.plan.title}</small></span><b class="ltr">${i.progress || 0}%</b></div>`)}</div></div>` : ''}<div class="acts">${can('supervisor') ? h`<a class="btn" href="#build-improve" data-x>${ic('edit')}إعداد خطة</a>` : ''}${can('teacher') ? btn('newProposal', 'قدّمي مقترحًا', 'bulb', { id: p.area }) : ''}</div></div>`);
  },
};
