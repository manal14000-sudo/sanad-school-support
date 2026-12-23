// شاشة العرض: لوحة رسوم بيانية لشاشة المدرسة، مع تحديث درجات المؤشرات أولًا بأول
import { h, raw, ic, put, $, $$, LOGO, btn, empty, head, pc, formBox, confirmBox, toast, modal, fmt, cnt, fileLink } from '../ui.js';
import { all, get, can, S, api, school } from '../store.js';
import { AREAS, LEVELS, levelOf, SOURCES, areaName, areaRank, areaColor, gradeName, GRADES, QUADS } from '../data.js';
import { refresh, latest, avg, pairs } from './home.js';
const SRC = { self: ['التقويم الذاتي', 'eye', 'قابل للتحديث أولًا بأول كلما تقدم العمل'], external: ['التقويم الخارجي', 'shield', 'نتائج فريق التقويم وما تحقق بعدها'], nafs: ['نافس', 'award', 'نتائج المواد ومهاراتها'] };
const STATE = { strong: ['متميز، نحافظ عليه', 'award', 'st1'], done: ['أُنجز', 'check', 'st2'], work: ['نعمل عليه', 'clock', 'st3'], todo: ['لم نبدأ به', 'alert', 'st4'] };
const ORD = ['todo', 'work', 'done', 'strong'];
const stName = (k, N) => N && k === 'strong' ? 'بلغ المستهدف أو متوسط المملكة' : STATE[k][0];
const r2 = v => v == null ? null : +(+v).toFixed(2), r1 = v => v == null ? null : +(+v).toFixed(1);
const keyOf = x => x.code || x.text, hash = s => { let a = 0x811c9dc5, b = 0x1505; for (const c of s) { const n = c.codePointAt(0); a = Math.imul(a ^ n, 16777619); b = Math.imul(b, 33) ^ n; } return (a >>> 0).toString(36) + (b >>> 0).toString(36); };
export const trackId = (rep, x) => `tk_${rep}_${hash(keyOf(x))}`.slice(0, 120);
/** يجمع درجة التقرير مع آخر تحديث من المدرسة */
// نافس: لكل صف نتائجه وحدها، فلا يُحسب متوسط يخلط بين الصفوف
const ORDG = GRADES.map(g => g[0]);
export const gradesOf = r => r?.type === 'nafs' ? [...new Set(r.rows.map(x => x.grade).filter(Boolean))].sort((a, b) => ORDG.indexOf(a) - ORDG.indexOf(b)) : [];
const subj = s => /معًا$/.test(s || '') ? 'جميع المواد معًا' : s;
/** g: صف محدد، أو فارغ لعرض الصفوف متتابعة */
export function model(r, tracks, g = '') {
  const G = gradesOf(r); if (!G.includes(g)) g = G.length === 1 ? G[0] : '';
  if (G.length > 1 && !g) { const parts = G.map(k => one(r, tracks, k)); return { ...one(r, tracks, ''), grades: G, grade: '', parts }; }
  return { ...one(r, tracks, g), grades: G, grade: g };
}
function one(r, tracks, gr) {
  const N = r.type === 'nafs', T = new Map(tracks.map(t => [t.key, t]));
  const rows = r.rows.filter(x => !gr || x.grade === gr).map(x => { const t = T.get(keyOf(x)), now = t?.now ?? x.score, king = N ? x.king ?? (+/المملكة ([\d.]+)%/.exec(x.note || '')?.[1] || null) : null, line = N ? x.target || king : 90, goal = line || 75, state = now >= goal ? (x.score >= goal ? 'strong' : 'done') : t?.state === 'done' ? 'done' : t?.state === 'work' || now !== x.score ? 'work' : 'todo'; return { ...x, key: keyOf(x), base: x.score, now, goal, line, state, diff: r2(now - x.score), g: N ? x.subject || 'أخرى' : x.area, label: N && x.skill ? x.skill : x.text, sub: N ? [subj(x.subject), gradeName(x.grade)].filter(Boolean).join('، ') : '', at: t?.updated }; });
  const ids = N ? [...new Set(rows.map(x => x.g))] : AREAS.filter(a => rows.some(x => x.g === a.id)).map(a => a.id);
  const groups = ids.map(id => { const R = rows.filter(x => x.g === id), P = N ? R.filter(x => /الاجتياز|المتقنين/.test(x.skill || '')) : R, U = P.length ? P : R; return { id, name: N ? subj(id) : areaName(id), icon: N ? { 'الرياضيات': 'chart', 'العلوم': 'bulb', 'القراءة': 'docs' }[id] || 'target' : AREAS.find(a => a.id === id).icon, rows: R, base: r1(avg(U.map(x => x.base))), now: r1(avg(U.map(x => x.now))) }; });
  const b0 = avg(rows.map(x => x.base)), b1 = avg(rows.map(x => x.now)), base = r1(r.overall ?? b0), now = r1(Math.max(0, Math.min(100, (r.overall ?? b0) + (b1 - b0))));
  return { r, N, gr, rows, groups, base, now, moved: rows.some(x => x.diff), at: tracks.map(t => t.updated).filter(Boolean).sort().at(-1) };
}
const mine = (r, g) => model(r, all('tracks').filter(t => t.report === r.id), g);
const deck = (m, e) => (m.parts || [m]).flatMap((p, j) => slides(p, e).map(s => ({ ...s, pt: j, gr: p.gr })));

// ───── الرسوم ─────
const tip = t => raw(`data-tip="${String(t).replace(/["<>&]/g, '')}"`);
const pol = (a, r) => { const t = (a - 90) * Math.PI / 180; return [50 + r * Math.cos(t), 50 + r * Math.sin(t)]; };
const arc = (a, b, r) => { const [x, y] = pol(a, r), [u, v] = pol(Math.min(b, a + 359.9), r); return `M${x.toFixed(2)} ${y.toFixed(2)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${u.toFixed(2)} ${v.toFixed(2)}`; };
const gauge = (now, base, moved) => { const A = v => -135 + v * 2.7, [x, y] = pol(A(base), 35.5), [u, w] = pol(A(base), 48.5); return h`<div class="gg" role="img" aria-label="الأداء العام ${now}%، وفي التقرير ${base}%"><svg viewBox="0 0 100 86">${raw(`<path class="tr" d="${arc(-135, 135, 42)}"/><path class="nw" pathLength="100" d="${arc(-135, Math.max(-134, A(now)), 42)}"/>${moved ? `<line class="bs" x1="${x}" y1="${y}" x2="${u}" y2="${w}"/>` : ''}`)}</svg><div><b class="ltr">${now}%</b><span>الأداء العام</span></div></div>`; };
const donut = (v, base, moved) => h`<svg class="dn" viewBox="0 0 100 100" aria-hidden="true">${raw(`<circle class="tr" cx="50" cy="50" r="40"/><path class="nw" d="${arc(0, Math.max(1, v * 3.6), 40)}"/>${moved && base !== v ? (() => { const [x, y] = pol(base * 3.6, 32), [u, w] = pol(base * 3.6, 48); return `<line class="bs" x1="${x}" y1="${y}" x2="${u}" y2="${w}"/>`; })() : ''}`)}</svg>`;
const pie = (P, mid, sub) => { const n = P.reduce((s, p) => s + p.n, 0) || 1; let a = 0; return h`<div class="pie"><div class="pwh"><svg viewBox="0 0 100 100" aria-hidden="true">${raw(P.filter(p => p.n).map(p => { const s = p.n / n * 360, d = `<path class="${p.c}" d="${arc(a + (s < 359 ? 1.6 : 0), a + s - (s < 359 ? 1.6 : 0), 38)}"/>`; a += s; return d; }).join(''))}</svg><div><b>${mid}</b><span>${sub}</span></div></div><ul>${P.map(p => h`<li ${tip(`${p.t}: ${p.n}`)}><i class="${p.c}">${ic(p.i)}</i><span>${p.t}</span><b>${p.n}</b></li>`)}</ul></div>`; };
const hbar = (x, e) => h`<button class="hb" ${e ? raw(`data-ed="${encodeURIComponent(x.key)}"`) : raw('tabindex="-1"')} ${tip(`${x.label}: ${x.now}%${x.diff ? `، في التقرير ${x.base}%` : ''}`)}><span class="tx">${x.label}${x.sub ? h`<small>${x.sub}</small>` : ''}</span><span class="tk"><u style="width:${x.now}%"></u>${x.line ? h`<s style="right:${x.line}%"></s>` : ''}${x.diff ? h`<em style="right:${x.base}%"></em>` : ''}</span><b class="ltr">${x.now}%</b><i class="si ${STATE[x.state][2]}" title="${stName(x.state, !!x.subject)}">${ic(STATE[x.state][1])}</i></button>`;
const lgd = (m, goal = true) => h`<div class="lgd"><span><i class="k1"></i>${m.moved ? 'الآن، بتقدير المدرسة' : 'نتيجة التقرير'}</span>${m.moved ? h`<span><i class="k2"></i>نتيجة التقرير</span>` : ''}${goal ? h`<span><i class="k3"></i>${m.N ? 'المستهدف، أو متوسط المملكة للمهارات' : 'حد التميز 90'}</span>` : ''}</div>`;
const chunk = (L, n) => Array.from({ length: Math.ceil(L.length / n) }, (_, i) => L.slice(i * n, (i + 1) * n));
function slides(m, e) {
  const O = [], st = s => m.rows.filter(x => x.state === s), lv = k => LEVELS.map(l => ({ t: l.name, i: l.icon, c: l.cls, n: m.rows.filter(x => levelOf(x[k]).id === l.id).length })), weak = m.rows.filter(x => x.state === 'todo').sort((a, b) => a.now - b.now), up = m.rows.filter(x => x.diff > 0).sort((a, b) => b.diff - a.diff), dn = m.rows.filter(x => x.diff < 0).sort((a, b) => a.diff - b.diff);
  const ST = Object.entries(STATE).map(([k, [, i, c]]) => ({ t: stName(k, m.N), i, c, n: st(k).length }));
  O.push({ t: 'نظرة عامة', b: h`<div class="s1"><div class="pn">${m.N ? h`<h3>مراحل العمل</h3>${pie(ST, m.rows.length, 'نتيجة')}` : h`${gauge(m.now, m.base, m.moved)}${m.moved ? h`<p class="dl ${m.now >= m.base ? 'up' : 'dw'}">${m.now >= m.base ? '▲' : '▼'} ${Math.abs(r1(m.now - m.base))} نقطة عن التقرير</p>` : h`<p class="dl">كما ورد في التقرير</p>`}`}</div><div class="pn"><h3>${m.N ? 'نسبة الاجتياز حسب المادة' : 'متوسط كل مجال'}</h3><div class="rs">${m.groups.map(g => h`<button data-go="g-${m.groups.indexOf(g)}" ${tip(`${g.name}: ${g.now}%`)}><span class="rw">${donut(g.now, g.base, m.moved)}<b class="ltr">${g.now}%</b></span><span>${ic(g.icon)}${g.name}</span></button>`)}</div></div>${m.N ? '' : h`<div class="pn"><h3>مستويات المؤشرات</h3>${pie(lv('now'), m.rows.length, 'مؤشرًا')}</div>`}</div>` });
  O.push({ t: m.N ? 'المواد بالأعمدة' : 'المجالات بالأعمدة', b: h`<div class="pn fl">${lgd(m, !m.N)}<div class="cols"><div class="ax">${[100, 75, 50, 25, 0].map(v => h`<span style="bottom:${v}%">${v}</span>`)}</div><div class="pl">${m.N ? '' : h`<s style="bottom:90%"></s>`}${m.groups.map(g => h`<button data-go="g-${m.groups.indexOf(g)}" ${tip(`${g.name}: ${g.now}%${m.moved ? `، في التقرير ${g.base}%` : ''}`)}><span class="cb"><u style="height:${g.now}%"><b class="ltr">${g.now}%</b></u>${m.moved ? h`<em style="height:${g.base}%"><b class="ltr">${g.base}%</b></em>` : ''}</span></button>`)}</div><div class="xl">${m.groups.map(g => h`<span>${ic(g.icon)}${g.name}</span>`)}</div></div></div>` });
  if (!m.N) O.push({ t: 'أين وصلنا؟', b: h`<div class="s2"><div class="pn"><h3>حالة العمل على المؤشرات</h3>${pie(ST, st('strong').length + st('done').length, `من ${m.rows.length} بلغت الهدف`)}</div><div class="pn"><h3>${up.length ? 'أكثر المؤشرات تقدمًا' : 'خطوتنا الأولى'}</h3>${up.length ? h`<div class="mv">${up.slice(0, 5).map(x => h`<div><span>${x.label}</span><span class="fr"><b class="ltr">${x.base}%</b>${ic('go')}<b class="ltr nn">${x.now}%</b><i>+${x.diff}</i></span></div>`)}</div>` : h`<p class="big">عند تحديث درجة أي مؤشر يظهر هنا تقدمه عن التقرير.</p>`}${dn.length ? h`<h3 class="warn">${ic('alert')}تراجعت وتحتاج عودة</h3><div class="mv">${dn.slice(0, 2).map(x => h`<div><span>${x.label}</span><span class="fr"><b class="ltr">${x.base}%</b>${ic('go')}<b class="ltr">${x.now}%</b><i class="dw">${x.diff}</i></span></div>`)}</div>` : ''}</div></div>` });
  chunk(weak, 6).slice(0, 4).forEach((L, i, A) => O.push({ t: 'ما زال ينتظرنا' + (A.length > 1 ? ` (${i + 1} من ${A.length})` : ''), b: h`<div class="pn fl"><div class="row2"><p class="big">مؤشرات لم يبدأ العمل عليها: <b class="ltr">${weak.length}</b>، الأدنى درجة أولًا</p>${lgd(m)}</div><div class="hbs wide">${L.map(x => hbar(x, e))}</div></div>` }));
  const wk = st('work').sort((a, b) => a.now - b.now); if (wk.length) O.push({ t: 'نعمل عليه الآن', b: h`<div class="pn fl"><div class="row2"><p class="big">${cnt(wk.length, 'مؤشر واحد', 'مؤشران', 'مؤشرات', 'مؤشرًا')} قيد العمل</p>${lgd(m)}</div><div class="hbs wide">${wk.slice(0, 6).map(x => hbar(x, e))}</div></div>` });
  m.groups.forEach((g, k) => { const R = [...g.rows].sort((a, b) => a.now - b.now); chunk(R, 14).forEach((L, i, A) => O.push({ id: i ? '' : 'g-' + k, t: g.name + (A.length > 1 ? ` (${i + 1} من ${A.length})` : ''), b: h`<div class="pn fl"><div class="row2"><p class="big">${ic(g.icon)} المتوسط <b class="ltr">${g.now}%</b></p>${lgd(m)}</div><div class="hbs ${L.length > 7 ? 'two' : 'wide'}">${L.map(x => hbar(x, e))}</div></div>` })); });
  return O;
}

// ───── أولويات التحسين: مؤشرات دون التميز، الأدنى أولًا، وتختار المشرفة ما يُعرض منها ─────
const PK = 'sanad-prio';
export const prios = () => pairs().filter(p => p.main != null && p.main < 90).sort((a, b) => a.main - b.main);
const prioSaved = () => { try { const v = JSON.parse(localStorage.getItem(PK) || 'null'); return Array.isArray(v) ? v : null; } catch { return null; } };
export const prioSel = () => { const P = prios(), v = prioSaved(); return v ? P.filter(p => v.includes(p.key)) : P.slice(0, 5); };
const prioSave = keys => { try { localStorage.setItem(PK, JSON.stringify(keys)); } catch { /* المتصفح يمنع الحفظ */ } };
const prLevel = v => levelOf(v);
// التقدم في كل أولوية: «سابقًا» درجة التقرير، و«حاليًا» آخر تحديث من المدرسة (جدول تحديث المؤشرات نفسه)، والهدف 100%
const prRep = p => latest(p.ext != null ? 'external' : 'self');
export const prNow = p => { const r = prRep(p), t = r && get('tracks', trackId(r.id, { code: p.key })); return r2(t?.now ?? p.main); };
const tone = v => v >= 90 ? 'g4' : v >= 75 ? 'g3' : v >= 50 ? 'g2' : 'g1';
const prLeg = () => h`<div class="lgd"><span><i class="k0"></i>سابقًا: درجة التقويم</span><span><i class="k5"></i>حاليًا: أين وصلنا</span><span><i class="k3"></i>الهدف 100%</span></div>`;
function progSlides(L) {
  const done = L.filter(p => prNow(p) >= 100).length;
  return chunk(L, 6).map((C, j, A) => ({ sec: 'أولويات التحسين', ic: 'target', t: 'أين وصلنا في أولوياتنا؟' + (A.length > 1 ? ` (${j + 1} من ${A.length})` : ''), sub: done ? `${cnt(done, 'أولوية واحدة اكتملت', 'أولويتان اكتملتا', 'أولويات اكتملت', 'أولوية اكتملت')} من ${L.length}` : `${L.length} أولويات، والهدف 100% في كل واحدة`,
    b: h`<div class="pn fl pgw"><div class="row2"><p class="big">${ic('target')} الهدف <b class="ltr">100%</b> في كل أولوية، فنعرف كل يوم ما بقي علينا</p>${prLeg()}</div><div class="pgc"><div class="ax">${[100, 75, 50, 25, 0].map(v => h`<span style="bottom:${v}%">${v}</span>`)}</div><div class="pl"><s style="bottom:100%"></s>${C.map((p, i) => { const n = prNow(p); return h`<div class="g" style="--dc:${areaColor(p.area)}"><div class="cs"><span class="c0" style="height:${p.main}%"><b class="ltr">${p.main}%</b></span><span class="c1 ${tone(n)}" style="height:${Math.max(n, 1)}%"><b class="ltr">${n}%</b></span></div><small><i>${j * 6 + i + 1}</i><span>${p.text}</span></small></div>`; })}</div></div></div>` })); }
function prioSlides(L, o = 0) {
  if (!L.length) return [];
  const O = [{ sec: 'أولويات التحسين', ic: 'target', t: 'أولوياتنا', sub: `${cnt(L.length, 'أولوية واحدة', 'أولويتان', 'أولويات', 'أولوية')}، الأدنى درجة أولًا`, b: h`<div class="pn fl"><p class="big">${ic('target')} نركز على هذه المؤشرات حتى تبلغ مستوى التميز <b class="ltr">90%</b></p><div class="prl">${L.map((p, i) => h`<div style="--dc:${areaColor(p.area)}"><span class="n">${o + i + 1}</span><span class="t">${p.text}<small>${areaName(p.area)}</small></span><span class="br"><i style="width:${p.main}%"></i><s style="right:90%"></s></span><b class="ltr">${p.main}%</b></div>`)}</div></div>` }];
  L.forEach((p, i) => { const l = prLevel(p.main), gap = +(90 - p.main).toFixed(2);
    O.push({ sec: 'أولويات التحسين', ic: 'target', t: `الأولوية ${i + 1} من ${L.length}`, sub: areaName(p.area), b: h`<div class="pr1" style="--dc:${areaColor(p.area)}"><div class="rw big2">${donut(p.main, p.main, false)}<b class="ltr">${p.main}%</b></div><div class="tx"><span class="ar">${ic(AREAS.find(a => a.id === p.area)?.icon || 'layers')}${areaName(p.area)}</span><h3>${p.text}</h3>${l ? h`<span class="lv ${l.cls}">${ic(l.icon)}${l.name}</span>` : ''}${(() => { const n = prNow(p); return h`<div class="pg2"><div><span>سابقًا</span><i><u style="width:${p.main}%"></u></i><b class="ltr">${p.main}%</b></div><div><span>حاليًا</span><i><u class="${tone(n)}" style="width:${Math.max(n, 1)}%"></u></i><b class="ltr">${n}%</b></div></div><p class="gap">${ic(n >= 100 ? 'check' : 'trend')} ${n >= 100 ? 'اكتملت هذه الأولوية' : h`باقي <b class="ltr">${r2(100 - n)}%</b> لنبلغ الهدف`}</p>`; })()}${p.ext != null && p.self != null ? h`<p class="mut2">الخارجي <b class="ltr">${p.ext}%</b> · الذاتي <b class="ltr">${p.self}%</b></p>` : ''}</div></div>` }); });
  return O;
}
// ───── تحليل سوات كاملًا: كل قسم شرائح، والعبارات ملونة بمجالها ─────
const SWQ = { s: ['award', 'q4'], w: ['alert', 'q2'], o: ['rocket', 'q3'], t: ['shield', 'q1'] };
function swotSlides() {
  const X = all('swot'), P = X.filter(x => x.pick), U = P.length ? P : X, O = [];
  Object.entries(QUADS).forEach(([q, [t]]) => { const L = U.filter(x => x.quad === q).sort((a, b) => areaRank(a.area) - areaRank(b.area) || (a.n || 0) - (b.n || 0)); chunk(L, 6).forEach((C, i, A) => O.push({ sec: 'تحليل سوات', ic: 'grid', t: t + (A.length > 1 ? ` (${i + 1} من ${A.length})` : ''), sub: `${L.length} عبارة`, b: h`<div class="pn fl swq ${SWQ[q][1]}"><p class="big">${ic(SWQ[q][0])} ${t}</p><ul class="swl">${C.map(x => h`<li style="--dc:${areaColor(x.area)}"><span>${x.text}</span><em>${areaName(x.area)}</em></li>`)}</ul></div>` })); });
  return O;
}
// كل ما في المدرسة بالتتابع: الخارجي ثم الذاتي ثم الأولويات ثم سوات
function allSlides() {
  const O = []; for (const k of ['external', 'self']) { const r = latest(k); if (!r) continue; const m = mine(r); deck(m).forEach(s => O.push({ sec: SRC[k][0], ic: SRC[k][1], t: s.t, sub: [s.gr && gradeName(s.gr), r.cycle].filter(Boolean).join('، '), b: s.b })); }
  O.push(...progSlides(prioSel()), ...prioSlides(prioSel()), ...swotSlides()); return O;
}

// ───── للكتاب (تصدير الخطة): شرائح جاهزة تُرسم صفحات في الملف ─────
const BRIEF = ['نظرة عامة', 'المجالات بالأعمدة', 'المواد بالأعمدة', 'أين وصلنا؟'];
export const bookHas = k => !!latest(k);
export function bookSlides(k, full) {
  const r = latest(k); if (!r) return []; const m = mine(r), O = deck(m), mv = (m.parts || [m]).some(p => p.moved);
  return (full ? O : O.filter(s => BRIEF.includes(s.t) && (mv || s.t !== 'أين وصلنا؟'))).map(s => ({ sec: SRC[k][0], ic: SRC[k][1], t: s.t, sub: [s.gr && gradeName(s.gr), r.cycle].filter(Boolean).join('، '), b: s.b }));
}
export function bookPrios(full) { const L = prioSel(); if (!L.length) return [];
  const O = prioSlides(L), head = chunk(L, 8).map((C, j, A) => ({ ...O[0], t: 'أولوياتنا' + (A.length > 1 ? ` (${j + 1} من ${A.length})` : ''), b: prioSlides(C, j * 8)[0].b }));
  return [...progSlides(L), ...head, ...(full ? O.slice(1) : [])]; }

// ───── العرض الكامل ─────
let P = null; // المشغّل المفتوح
export function play({ data, name, types, pick, pickG, edit, close, light }) {
  P?.stop(); const el = document.createElement('div'); el.className = 'scr' + (light ? ' lt' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'شاشة العرض'); document.body.append(el); document.body.classList.add('scr-on');
  let i = 0, on = true, sec = 14, t = 0, m, O, hide, lock; const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const draw = soft => {
    m = data(); if (!m) { put(el, h`<div class="sc-e">${LOGO}<p>لا يوجد تقرير معتمد لعرضه بعد.</p>${close ? h`<button data-c="x">إغلاق</button>` : ''}</div>`); return; }
    O = m.slides || deck(m, !!edit); i = Math.min(i, O.length - 1); const s = O[i];
    put(el, h`<header>${LOGO}<div><h1>${m.slides ? h`${s.ic ? ic(s.ic) : ''}${s.sec}` : SRC[m.r.type][0]}<small>${(m.slides ? [s.sub, name()] : [s.gr && gradeName(s.gr), name(), m.r.cycle]).filter(Boolean).join('، ')}</small></h1></div><h2>${s.t}</h2></header><main class="${soft || reduce ? '' : 'in'}">${s.b}</main><footer><div class="dots">${O.map((x, k) => h`<button data-k="${k}" aria-label="${x.t}" aria-current="${String(k === i)}"></button>`)}</div><div class="ct">${!m.slides && types?.length > 1 ? types.map(k => h`<button data-s="${k}" aria-pressed="${String(k === m.r.type)}">${ic(SRC[k][1])}${SRC[k][0]}</button>`) : ''}${!m.slides && m.grades.length > 1 ? [...m.grades, ''].map(g => h`<button data-gr="${g}" aria-pressed="${String(g === m.grade)}">${g ? 'الصف ' + g : 'كل الصفوف'}</button>`) : ''}<button data-c="p" aria-label="السابق">${ic('back')}</button><button data-c="o" aria-label="${on ? 'إيقاف التنقل التلقائي' : 'تشغيل التنقل التلقائي'}">${ic(on ? 'pause' : 'play')}</button><button data-c="n" aria-label="التالي">${ic('go')}</button><button data-c="t">${sec} ث</button><button data-c="l" aria-label="لون فاتح أو داكن">${ic(el.classList.contains('lt') ? 'moon' : 'sun')}</button><button data-c="f" aria-label="ملء الشاشة">${ic('tv')}</button>${close ? h`<button data-c="x">${ic('x')}إغلاق</button>` : ''}</div><span class="by">سَنَد | للدعم المدرسي${m.at ? `، آخر تحديث ${fmt(m.at)}` : ''}</span></footer>`);
  };
  const go = k => { i = (k + O.length) % O.length; t = 0; draw(); }, wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); } catch { /* غير مدعوم */ } };
  const iv = setInterval(() => { if (on && O && !document.querySelector('.modal') && ++t >= sec) go(i + 1); }, 1000), show = () => { el.classList.remove('quiet'); clearTimeout(hide); hide = setTimeout(() => el.classList.add('quiet'), 4000); };
  el.addEventListener('pointermove', show); el.addEventListener('click', async e => {
    const b = e.target.closest('button'); show(); if (!b) return; if (b.dataset.k) return go(+b.dataset.k); if (b.dataset.go) { on = false; return go(Math.max(0, O.findIndex(x => x.id === b.dataset.go && x.pt === O[i].pt))); } if ('gr' in b.dataset) { pickG(b.dataset.gr); return go(0); } if (b.dataset.s) { pick(b.dataset.s); return go(0); } if (b.dataset.ed && edit) { on = false; edit(decodeURIComponent(b.dataset.ed)); return; }
    switch (b.dataset.c) { case 'p': go(i - 1); break; case 'n': go(i + 1); break; case 'o': on = !on; t = 0; draw(1); break; case 't': sec = { 8: 14, 14: 25, 25: 45, 45: 8 }[sec]; t = 0; draw(1); break; case 'l': el.classList.toggle('lt'); draw(1); break; case 'f': document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => 0); break; case 'x': stop(); }
  });
  const key = e => { if (document.querySelector('.modal')) return; const f = { ArrowLeft: () => go(i + 1), ArrowRight: () => go(i - 1), PageDown: () => go(i + 1), PageUp: () => go(i - 1), ' ': () => { on = !on; draw(1); }, Escape: () => close && !document.fullscreenElement && stop() }[e.key]; if (f && O) { e.preventDefault(); show(); f(); } };
  const vis = () => { if (!document.hidden) wake(); };
  const stop = () => { clearInterval(iv); clearTimeout(hide); removeEventListener('keydown', key); document.removeEventListener('visibilitychange', vis); lock?.release?.().catch(() => 0); if (document.fullscreenElement) document.exitFullscreen().catch(() => 0); el.remove(); document.body.classList.remove('scr-on'); P = null; close?.(); };
  addEventListener('keydown', key); document.addEventListener('visibilitychange', vis); wake(); draw(); show(); return P = { stop, redraw: () => draw(1), el };
}
export const redraw = () => P?.redraw();
/** شاشة التلفزيون عبر رابط العرض: دون حساب ودون أي أداة تعديل */
export async function tv(token, G = '') {
  put($('#root'), h`<div class="load">${LOGO}<p>جارٍ تجهيز شاشة العرض…</p></div>`); let D = null, err = 0;
  const pull = async () => { try { D = await api.screenData(token); err = 0; } catch (e) { console.warn('screen', e.message); err++; } };
  await pull(); if (!D) { put($('#root'), h`<div class="load">${LOGO}<h1>رابط الشاشة غير متاح</h1><p>${err ? 'تعذر الاتصال. سنحاول مرة أخرى خلال دقيقة.' : 'أُوقف هذا الرابط أو لا يوجد تقرير معتمد. اطلبي رابطًا جديدًا من إدارة المدرسة.'}</p></div>`); return setTimeout(() => tv(token, G), 60000); }
  put($('#root'), ''); const p = play({ data: () => D && model(D.report, D.tracks || [], G), name: () => D.school || '', pickG: g => { G = g; } });
  setInterval(async () => { const o = JSON.stringify(D); await pull(); if (!D) { p.stop(); location.reload(); } else if (JSON.stringify(D) !== o) p.redraw(); }, 60000);
}

// ───── صفحة الإعداد والتحديث ─────
const ui = { src: '', st: '', a: '', g: null }, editor = () => can('supervisor', 'principal');
const cur = () => { const A = Object.keys(SRC).filter(latest); if (ui.src === 'prio') return latest(A[0]) || null; if (!A.includes(ui.src)) ui.src = A[0] || ''; const r = ui.src && latest(ui.src), L = gradesOf(r); if (ui.g == null || ui.g && !L.includes(ui.g)) ui.g = L[0] || null; return r; };
// ملفات أولويات التحسين: ترفعها المديرة ومشرفة الدعم، ويراها الجميع
const prTrack = p => { const r = prRep(p), x = r?.rows.find(q => keyOf(q) === p.key); return r && x ? get('tracks', trackId(r.id, x)) : null; };
const prFiles = p => { const F = prTrack(p)?.files || []; return F.length ? h`<div class="prfl">${F.map(f => fileLink(f))}</div>` : ''; };
async function save(r, key, part) {
  const x = r.rows.find(q => keyOf(q) === key), id = trackId(r.id, x), o = get('tracks', id), v = part.now ?? o?.now ?? x.score;
  if (!(v >= 0 && v <= 100)) throw new Error('الدرجة من 0 إلى 100.');
  const d = { report: r.id, key, now: r2(v), state: part.state ?? o?.state ?? 'work', note: part.note ?? o?.note ?? '', files: part.files ?? o?.files ?? [], log: [...(o?.log || []), ...(v !== (o?.now ?? x.score) ? [{ d: new Date().toISOString(), v: r2(v), by: S.me.name }] : [])].slice(-30) };
  if (o) await api.patch('tracks', id, d); else await api.put('tracks', d, id); refresh(); redraw();
}
function editCard(r, key) {
  const x = mine(r).rows.find(q => q.key === key), o = get('tracks', trackId(r.id, x));
  formBox('تحديث المؤشر', [{ k: 'now', label: 'الدرجة الحالية بتقدير المدرسة (%)', type: 'number', req: 1, value: x.now, attr: { min: 0, max: 100, step: 'any' } }, { k: 'state', label: 'حالة العمل', type: 'select', options: [['todo', 'لم نبدأ به'], ['work', 'نعمل عليه'], ['done', 'أُنجز']], value: o?.state || (x.state === 'todo' ? 'todo' : x.state === 'work' ? 'work' : 'done') }, { k: 'note', label: 'ماذا تغيّر؟ (اختياري)', type: 'textarea', rows: 2, value: o?.note }], async v => { await save(r, key, v); toast(v.now > x.now ? 'تقدم جميل، تحدّثت الشاشة' : 'تحدّث المؤشر'); }, { intro: h`<b>${x.text}</b><br>درجة التقرير ${pc(x.base)}، وتبقى محفوظة كما هي.${(o?.log || []).length ? h`<br><small>آخر التحديثات: ${o.log.slice(-4).reverse().map(l => `${l.v}% في ${fmt(l.d)}`).join('، ')}</small>` : ''}` });
}
function page() {
  const r = cur(), A = Object.keys(SRC); if (!r) return h`${head('شاشة العرض', 'رسوم بيانية لنتائج المدرسة، جاهزة للعرض على شاشة الإدارة أو الساحة.')}${empty('chart', 'نحتاج تقريرًا معتمدًا أولًا', 'بعد اعتماد تقرير التقويم الذاتي أو الخارجي تظهر رسومه هنا.', can('supervisor') ? h`<a class="btn" href="#reports">إلى التقارير</a>` : '')}`;
  if (ui.src === 'prio') return prioPage(A);
  const m = mine(r, ui.g), O = deck(m), n = s => m.rows.filter(x => x.state === s).length, L = m.rows.filter(x => (!ui.st || x.state === ui.st) && (!ui.a || x.g === ui.a)).sort((a, b) => ORD.indexOf(a.state) - ORD.indexOf(b.state) || (m.N ? 0 : areaRank(a.g) - areaRank(b.g)) || a.now - b.now);
  return h`${head('شاشة العرض', 'اختاري التقويم، ثم اعرضي رسومه البيانية على شاشة الإدارة أو الساحة.', allBtn())}
  <div class="srcs">${A.map(k => { const q = latest(k), z = q && mine(q); return h`<button class="card hov" data-act="scSrc" data-id="${k}" aria-pressed="${String(k === ui.src)}" ${q ? '' : raw('disabled')}><span class="ib">${ic(SRC[k][1])}</span><span><b>${SRC[k][0]}</b><small>${q ? SRC[k][2] : 'لا يوجد تقرير معتمد'}</small></span>${q ? h`<strong class="ltr">${z.N ? z.rows.length : z.now + '%'}</strong>` : ''}</button>`; })}${prioCard()}</div>
  <section class="card scgo"><div class="prev" aria-hidden="true"><div class="scr in-page">${h`<header>${LOGO}<div><h1>${SRC[r.type][0]}${O[0].gr ? h`<small>${gradeName(O[0].gr)}</small>` : ''}</h1></div><h2>نظرة عامة</h2></header><main>${O[0].b}</main>`}</div></div><div class="list"><h2>${SRC[r.type][0]}</h2>${m.grades.length > 1 ? h`<div class="fld"><b>المرحلة والصف</b><div class="seg wrap">${[...m.grades, ''].map(g => h`<button data-act="scG" data-id="${g}" aria-pressed="${String(g === m.grade)}">${g ? gradeName(g) : 'كل الصفوف بالتتابع'}</button>`)}</div></div>` : m.grade ? h`<p><b>${gradeName(m.grade)}</b></p>` : ''}<p class="mut">${cnt(O.length, 'شاشة واحدة', 'شاشتان', 'شاشات', 'شاشة')} تتنقل تلقائيًا: دوائر وأعمدة ومستويات، وما أُنجز وما ينتظر.</p><div class="acts">${btn('scPlay', 'عرض على هذه الشاشة', 'tv', { cls: 'gold' })}${editor() && S.mode === 'hosted' ? btn('scLink', 'رابط لشاشة التلفزيون', 'link', { cls: 'ghost' }) : ''}</div><p class="mut sm">الرابط يفتح الرسوم وحدها على التلفزيون دون تسجيل دخول، ويتحدث تلقائيًا كل دقيقة.</p></div></section>
  <section class="card"><header>${ic('trend')}<h2>${editor() ? 'تحديث المؤشرات' : 'حالة المؤشرات'}</h2><span class="tag">${L.length}</span></header>${editor() ? h`<p class="mut">غيّري الدرجة كلما تقدم العمل أو تراجع، فتتغير الرسوم على الشاشة. درجة التقرير الأصلية لا تتأثر.</p>` : ''}
  <div class="seg wrap">${[['', 'الكل', m.rows.length], ...Object.entries(STATE).map(([k]) => [k, stName(k, m.N), n(k)])].map(([k, t, c]) => h`<button data-act="scSt" data-id="${k}" aria-pressed="${String(ui.st === k)}">${t} <small>${c}</small></button>`)}</div>
  <div class="flt"><div class="fld"><label for="sc-a">${m.N ? 'المادة' : 'المجال'}</label><select id="sc-a" data-ch="scA"><option value="">الكل</option>${m.groups.map(g => h`<option value="${g.id}" ${ui.a === g.id ? raw('selected') : ''}>${g.name}</option>`)}</select></div></div>
  ${L.length ? h`<div class="list tks">${L.map(x => h`<div class="it tkr"><div><b>${x.label}</b><small class="mut">${[m.N ? '' : areaName(x.g), x.sub, `التقرير ${x.base}%`].filter(Boolean).join('، ')}</small></div><span class="si ${STATE[x.state][2]}">${ic(STATE[x.state][1])}${stName(x.state, m.N)}</span>${editor() ? h`<div class="stp"><button class="icb" data-act="scStep" data-id="${x.key}" data-v="-1" aria-label="إنقاص درجة ${x.label}">−</button><input type="number" min="0" max="100" step="any" value="${x.now}" data-ch="scNow" data-id="${x.key}" aria-label="الدرجة الحالية: ${x.label}"><button class="icb" data-act="scStep" data-id="${x.key}" data-v="1" aria-label="زيادة درجة ${x.label}">+</button></div><button class="icb" data-act="scEdit" data-id="${x.key}" aria-label="تفاصيل ${x.label}">${ic('edit')}</button>` : h`<b class="ltr">${x.now}%</b>`}</div>`)}</div>` : h`<p class="mut">لا توجد مؤشرات بهذه التصفية.</p>`}
  ${editor() && all('tracks').some(t => t.report === r.id) ? h`<div>${btn('scReset', 'العودة إلى درجات التقرير', 'x', { cls: 'ghost mini' })}</div>` : ''}</section>`;
}
const allBtn = () => h`<button class="btn gold" data-act="scAll" title="يعرض الخارجي والذاتي والأولويات وسوات تلقائيًا بلا توقف">${ic('tv')}عرض الجميع</button>`;
const prioCard = () => { const P = prios(); return h`<button class="card hov" data-act="scPrio" aria-pressed="${String(ui.src === 'prio')}" ${P.length ? '' : raw('disabled')}><span class="ib">${ic('target')}</span><span><b>أولويات التحسين</b><small>${P.length ? 'مؤشرات دون التميز تُعرض شرائح بنسبها' : 'لا توجد أولويات بعد'}</small></span>${P.length ? h`<strong class="ltr">${prioSel().length}</strong>` : ''}</button>`; };
function prioPage(A) {
  const P = prios(), S_ = new Set(prioSel().map(p => p.key)), O = [0, ...progSlides(prioSel())];
  return h`${head('شاشة العرض', 'اختاري التقويم، ثم اعرضي رسومه البيانية على شاشة الإدارة أو الساحة.', allBtn())}
  <div class="srcs">${A.map(k => { const q = latest(k), z = q && mine(q); return h`<button class="card hov" data-act="scSrc" data-id="${k}" aria-pressed="false" ${q ? '' : raw('disabled')}><span class="ib">${ic(SRC[k][1])}</span><span><b>${SRC[k][0]}</b><small>${q ? SRC[k][2] : 'لا يوجد تقرير معتمد'}</small></span>${q ? h`<strong class="ltr">${z.N ? z.rows.length : z.now + '%'}</strong>` : ''}</button>`; })}${prioCard()}</div>
  <section class="card scgo"><div class="prev" aria-hidden="true">${O[1] ? h`<div class="scr in-page"><header>${LOGO}<div><h1>أولويات التحسين</h1></div><h2>${O[1].t}</h2></header><main>${O[1].b}</main></div>` : ''}</div><div class="list"><h2>أولويات التحسين</h2><p class="mut">لكل أولوية عمودان: «سابقًا» درجة التقويم، و«حاليًا» أين وصلتِ، والهدف 100%. وبعدها شريحة لكل أولوية، وتتقلب الشرائح لحالها.</p><div class="acts">${btn('scPrioPlay', 'عرض على هذه الشاشة', 'tv', { cls: 'gold' })}</div></div></section>
  <section class="card"><header>${ic('target')}<h2>اختيار الأولويات للعرض</h2><span class="tag">${S_.size} من ${P.length}</span><span class="sp row">${btn('scPrioAll', 'الكل', 'check', { cls: 'ghost mini' })}${btn('scPrioTop', 'أدنى 5', 'trend', { cls: 'ghost mini' })}</span></header>
  ${editor() && S_.size ? h`<div class="prnow"><h3>${ic('trend')} أين وصلنا الآن؟</h3><p class="mut sm">اكتبي نسبة إنجازك الحالية في كل أولوية، من 0 إلى 100. «سابقًا» يبقى درجة التقرير كما هي.</p>${prioSel().map(p => h`<div class="it" style="--dc:${areaColor(p.area)}"><span><b>${p.text}</b><small class="mut">سابقًا ${pc(p.main)}</small></span><label class="pn2"><span>حاليًا</span><input type="number" lang="en" dir="ltr" min="0" max="100" step="any" inputmode="decimal" value="${prNow(p)}" data-ch="scPrioNow" data-id="${p.key}" aria-label="النسبة الحالية: ${p.text}"><span>%</span></label><button class="btn ghost mini" data-act="scPrioFile" data-id="${p.key}">${ic('up')}إرفاق ملف</button>${prFiles(p)}</div>`)}</div>` : ''}
  <div class="list prpk">${P.map(p => h`<label class="it" style="--dc:${areaColor(p.area)}"><input type="checkbox" data-ch="scPrioPick" data-id="${p.key}" ${S_.has(p.key) ? raw('checked') : ''}><span><b>${p.text}</b><small class="mut">${areaName(p.area)}</small>${editor() ? '' : prFiles(p)}</span><b class="ltr">${pc(p.main)}</b></label>`)}</div></section>`;
}
export const views = { screen: { html: page }, prio: { html: () => { ui.src = 'prio'; return page(); } } };
export const acts = {
  scPrio: () => { ui.src = 'prio'; refresh(); },
  scPrioNow: async e => { const p = prios().find(x => x.key === e.dataset.id), r = p && prRep(p), v = +e.value; if (!r) return; if (!(e.value !== '' && v >= 0 && v <= 100)) { e.value = prNow(p); return toast('النسبة من 0 إلى 100'); } await save(r, p.key, { now: v, state: v >= 100 ? 'done' : 'work' }); toast('حُفظت النسبة الحالية'); },
  scPrioFile: e => { const p = prios().find(x => x.key === e.dataset.id), r = p && prRep(p); if (!r) return; formBox('إرفاق ملف للأولوية', [{ k: 'f', label: 'الملف (PDF أو صورة أو Word أو Excel)', type: 'file', req: 1, full: 1 }], async (v, say) => { say('جارٍ رفع الملف…'); const f = await api.upload(v.f[0]); await save(r, p.key, { files: [...(prTrack(p)?.files || []), f].slice(-12) }); toast('أُرفق الملف'); }, { ok: 'رفع', intro: p.text }); },
  scPrioPick: e => { const k = new Set(prioSel().map(p => p.key)); e.checked ? k.add(e.dataset.id) : k.delete(e.dataset.id); prioSave([...k]); refresh(); },
  scPrioAll: () => { prioSave(prios().map(p => p.key)); refresh(); }, scPrioTop: () => { prioSave(prios().slice(0, 5).map(p => p.key)); refresh(); },
  scPrioPlay: () => { if (!prioSel().length) return toast('اختاري أولوية واحدة على الأقل'); play({ data: () => ({ slides: [...progSlides(prioSel()), ...prioSlides(prioSel())] }), name: () => school().name || '', close: () => refresh() }); document.documentElement.requestFullscreen?.().catch(() => 0); },
  scAll: () => { if (!allSlides().length) return toast('لا يوجد محتوى للعرض بعد'); play({ data: () => ({ slides: allSlides() }), name: () => school().name || '', close: () => refresh() }); document.documentElement.requestFullscreen?.().catch(() => 0); },
  goScreen: () => { location.hash = 'screen'; }, scSrc: e => { ui.src = e.dataset.id; ui.st = ui.a = ''; refresh(); }, scG: e => { ui.g = e.dataset.id; ui.st = ui.a = ''; refresh(); }, scSt: e => { ui.st = e.dataset.id; refresh(); }, scA: e => { ui.a = e.value; e.blur(); refresh(); },
  scPlay: () => { cur(); const T = Object.keys(SRC).filter(latest); play({ data: () => latest(ui.src) && mine(latest(ui.src), cur() && ui.g), name: () => school().name || '', pickG: g => { ui.g = g; }, types: T, pick: k => { ui.src = k; }, edit: editor() ? k => editCard(latest(ui.src), k) : null, close: () => refresh() }); document.documentElement.requestFullscreen?.().catch(() => 0); },
  scNow: async e => { const v = e.value; e.blur(); if (v === '') return refresh(); try { await save(cur(), e.dataset.id, { now: +v }); toast('تحدّثت الشاشة'); } catch (x) { refresh(); throw x; } },
  scStep: async e => { const r = cur(), x = mine(r).rows.find(q => q.key === e.dataset.id); await save(r, x.key, { now: Math.max(0, Math.min(100, r2(x.now + +e.dataset.v))) }); },
  scEdit: e => editCard(cur(), e.dataset.id),
  scReset: async () => { const r = cur(); if (!await confirmBox('العودة إلى درجات التقرير', 'ستُمسح كل التحديثات التي أُدخلت على مؤشرات هذا التقويم، وتعود الرسوم إلى درجات التقرير.', 'مسح التحديثات')) return; for (const t of all('tracks').filter(t => t.report === r.id)) await api.del('tracks', t.id); toast('عادت الدرجات كما في التقرير'); refresh(); },
  scLink: async () => { const R = cur(), k = R.type, g = gradesOf(R).length > 1 ? ui.g : '', u = t => `${location.origin}${location.pathname}#tv=${t}${g ? '&g=' + encodeURIComponent(g) : ''}`; let t = await api.screenLink(k);
    const m = modal(`رابط شاشة ${SRC[k][0]}`, h`<p class="lead">افتحي هذا الرابط في متصفح التلفزيون أو جهاز العرض.${k === 'nafs' ? (g ? ` يبدأ بنتائج ${gradeName(g)}، ويمكن التبديل إلى بقية الصفوف من الشاشة.` : ' يعرض الصفوف متتابعة، كل صف وحده.') : ''}</p><input id="sc-u" readonly dir="ltr" value="${u(t)}" aria-label="رابط الشاشة"><div class="acts"><button class="btn" id="sc-c">${ic('link')}نسخ الرابط</button><a class="btn ghost" id="sc-o" target="_blank" rel="noopener" href="${u(t)}">${ic('tv')}تجربة</a></div><p class="okm">من يملك الرابط يرى رسوم ${SRC[k][0]} فقط، دون أسماء ودون إمكانية تعديل. لا ترسليه لمن لا تريدين أن يراها.</p><div class="acts"><button class="btn ghost mini" id="sc-n">رابط جديد وإلغاء القديم</button><button class="btn ghost mini" id="sc-x">إيقاف الرابط</button></div>`);
    const $m = q => $(q, m.el); $m('#sc-c').onclick = async () => { $m('#sc-u').select(); try { await navigator.clipboard.writeText($m('#sc-u').value); } catch { document.execCommand('copy'); } toast('نُسخ الرابط'); };
    $m('#sc-n').onclick = async () => { t = await api.screenLink(k, true); $m('#sc-u').value = $m('#sc-o').href = u(t); toast('رابط جديد، والقديم توقف'); }; $m('#sc-x').onclick = async () => { await api.screenOff(k); m.close(); toast('أُوقف الرابط'); }; },
};
