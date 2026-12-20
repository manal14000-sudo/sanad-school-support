// التدريب غير المتزامن: البرامج، متابعة المشاهدة، الشهادات، وورش المعلمات
import { h, raw, ic, $, $$, tag, btn, empty, head, formBox, confirmBox, toast, fileLink, ring, bar, cnt, celebrate, fmt, lib, fail } from '../ui.js';
import { quizBar } from './quiz.js';
import { all, get, can, S, api, uid, mine, buckets, pctOf } from '../store.js';
import { AREAS, areaName, FLOW } from '../data.js';
import { certificate, canPrint } from '../pdf.js';
import { refresh, progOf } from './home.js';
import { reviewBtns } from './plans.js';
import { safeUrl } from './community.js';
const ui = { id: null, vid: null, playing: false };
let W = null; // المشاهدة الجارية
const pid = p => `${S.me.id}_${p.id}`;
const dur = s => !s ? '' : s >= 60 ? cnt(Math.round(s / 60), 'دقيقة', 'دقيقتان', 'دقائق', 'دقيقة') : cnt(Math.round(s), 'ثانية', 'ثانيتان', 'ثوانٍ', 'ثانية');
const ytId = u => (/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(u || '') || [])[1];
const vpct = (p, v) => { const g = W?.p.id === p.id ? W.g : get('progress', pid(p)); return Math.round(100 * new Set((g?.v?.[v.id]?.segs || []).filter(s => s < buckets(v))).size / buckets(v)); };
const card = (p, i) => { const v = progOf(p.id, S.me.id); return h`<button class="card pcard hov" data-act="openProgram" data-id="${p.id}"><span class="cv k${i % 3}">${ic(p.kind === 'workshop' ? 'bulb' : 'play')}</span><span class="in"><span class="row">${p.status !== 'approved' ? tag(...FLOW[p.status]) : ''}${p.kind === 'workshop' ? tag('ورشة أ. ' + p.author, 'gold') : tag(areaName(p.area))}</span><h3>${p.title}</h3><small class="mut">${[p.hours && cnt(p.hours, 'ساعة', 'ساعتان', 'ساعات', 'ساعة'), cnt((p.videos || []).length, 'فيديو واحد', 'مقطعا فيديو', 'مقاطع', 'مقطعًا'), dur((p.videos || []).reduce((s, v) => s + (v.duration || 0), 0))].filter(Boolean).join('، ')}</small>${p.status === 'approved' && !can('supervisor', 'observer') ? h`${bar(v)}<small class="mut">${v ? `أنجزتِ ${v}%` : 'لم تبدئي بعد'}</small>` : ''}</span></button>`; };
function html() {
  const p = get('programs', ui.id); if (p) return program(p);
  const A = all('programs').sort((a, b) => (b.created || '').localeCompare(a.created || '')), R = A.filter(x => x.status === 'approved'), O = A.filter(x => x.status !== 'approved'), C = all('certificates').filter(mine);
  return h`${head('التدريب غير المتزامن', can('observer') ? 'البرامج والورش المنشورة في المدرسة.' : 'تعلّمي في وقتك، وأكملي من حيث توقفتِ، واحصلي على شهادتك.', can('supervisor') ? btn('progNew', 'برنامج جديد', 'plus') : can('teacher') ? btn('progNew', 'قدّمي ورشة لزميلاتك', 'bulb', { cls: 'gold' }) : '')}
  ${C.length ? h`<section class="card"><header>${ic('award')}<h2>شهاداتي</h2></header><div class="row">${C.map(c => btn('cert', c.title, 'down', { id: c.program, cls: 'ghost' }))}</div></section>` : ''}
  ${O.length ? h`<section class="stackg"><h2>${can('teacher') ? 'ورشي قيد الاعتماد' : 'مسودات وورش قيد الاعتماد'}</h2><div class="g3">${O.map(card)}</div></section>` : ''}
  ${R.length ? h`<section class="stackg"><h2>البرامج المتاحة</h2><div class="g3">${R.map(card)}</div></section>` : empty('play', 'لا توجد برامج منشورة بعد', can('supervisor') ? 'أضيفي برنامجًا بالفيديو والأوراق الإثرائية.' : 'ستظهر البرامج هنا فور نشرها.')}${can('supervisor', 'principal') && R.length ? board(R) : ''}`;
}
const board = R => { const T = all('profiles').filter(p => p.role === 'teacher'); return T.length ? h`<section class="card"><header>${ic('users')}<h2>إنجاز المعلمات</h2></header><div class="scroll"><table><thead><tr><th>المعلمة</th>${R.slice(0, 6).map(p => h`<th>${p.title}</th>`)}<th>الشهادات</th></tr></thead><tbody>${T.map(t => h`<tr><td><b>${t.name}</b></td>${R.slice(0, 6).map(p => { const v = progOf(p.id, t.id); return h`<td style="min-width:120px">${bar(v)}<span class="ltr">${v}%</span></td>`; })}<td>${all('certificates').filter(c => c.owner === t.id).length}</td></tr>`)}</tbody></table></div></section>` : ''; };
function program(p) {
  const own = mine(p), ed = can('supervisor') && (own || !p.owner) || (own && p.status === 'returned'), V = p.videos || [], v = V.find(x => x.id === ui.vid) || V[0], live = p.status === 'approved', g = get('progress', pid(p)), pct = pctOf(p, g), need = p.required ?? 95, cert = get('certificates', pid(p)), ok = pct >= need && (!p.needPapers || g?.papers), rv = (can('principal') && p.status === 'submitted' && !own) || (can('supervisor') && p.status === 'forwarded');
  ui.vid = v?.id; const yt = v?.url && ytId(v.url);
  return h`<header class="vh"><div class="row"><button class="icb" data-act="openProgram" data-id="" aria-label="العودة إلى البرامج">${ic('back')}</button><h1>${p.title}</h1>${live ? '' : tag(...FLOW[p.status])}</div><div class="acts">${ed && can('supervisor') && !live ? btn('progPub', 'نشر البرنامج', 'check', { id: p.id, cls: 'gold' }) : ''}${own && p.status === 'returned' ? btn('progSend', 'إعادة الإرسال', 'go', { id: p.id }) : ''}${ed ? [btn('progEdit', 'تعديل', 'edit', { id: p.id, cls: 'ghost' })] : ''}${can('supervisor') || (own && ['submitted', 'returned'].includes(p.status)) ? btn('progDel', 'حذف', 'trash', { id: p.id, cls: 'ghost' }) : ''}</div></header>
  ${p.note && p.status === 'returned' ? h`<p class="err"><b>ملاحظة المراجعة:</b> ${p.note}</p>` : ''}${rv ? h`<section class="card"><h2>قرارك بشأن الورشة</h2>${reviewBtns(p.id, 'programs')}</section>` : ''}
  <div class="g21"><div class="stackg"><section class="card">${v ? h`<div class="media" id="player" data-v="${v.id}">${yt ? (S.mode === 'preview' ? h`<a class="filec" href="${safeUrl(v.url)}" target="_blank" rel="noopener">${ic('play')}<span><b>مشاهدة على يوتيوب</b><small>تتبع مشاهدة يوتيوب يعمل في الموقع المنشور</small></span></a>` : h`<div id="yt" style="aspect-ratio:16/9"></div>`) : h`<video id="vd" controls controlslist="nodownload" preload="metadata" playsinline style="width:100%"></video>`}</div><h2>${v.title}</h2><div class="pr"><span>شاهدتِ</span><span id="vb">${bar(vpct(p, v))}</span><b class="ltr" id="vp">${vpct(p, v)}%</b></div>` : h`<p class="mut">لم تُضف مقاطع إلى هذا البرنامج بعد.</p>`}</section>${p.desc ? h`<section class="card"><h2>عن البرنامج</h2><p class="pre">${p.desc}</p></section>` : ''}</div>
  <aside class="stackg"><section class="card">${live ? h`<div style="justify-self:center" id="pr">${ring(pct, 'إنجازك في البرنامج', 'إنجازك في البرنامج', 130)}</div>${cert ? h`${btn('cert', 'تحميل الشهادة', 'down', { id: p.id, cls: 'gold' })}${canPrint() ? btn('cert', 'طباعة الشهادة', 'print', { id: p.id, data: 'print', cls: 'ghost' }) : ''}` : h`${btn('certGet', 'إصدار الشهادة', 'award', { id: p.id, cls: ok ? 'gold' : 'ghost' })}<p class="mut sm">شرط الشهادة: مشاهدة ${need}% من المحتوى${p.needPapers ? ' والاطلاع على الأوراق الإثرائية' : ''}. تُحسب الأجزاء المشاهَدة فعليًا فقط.</p>`}${quizBar('programs', p.id)}` : h`<p class="mut">يبدأ احتساب المشاهدة بعد اعتماد البرنامج.</p>`}</section>
  ${V.length > 1 ? h`<section class="card"><h2>المقاطع</h2><div class="list">${V.map((x, i) => h`<button class="pk" style="text-align:start;width:100%" data-act="pickVid" data-id="${x.id}" aria-pressed="${String(x.id === v.id)}"><span>${i + 1}. ${x.title}<small>${dur(x.duration)}، ${vpct(p, x)}%</small></span>${vpct(p, x) >= need ? ic('check') : ''}</button>`)}</div></section>` : ''}
  ${(p.papers || []).length ? h`<section class="card"><h2>الأوراق الإثرائية</h2><div class="list">${p.papers.map(f => fileLink(f))}</div>${live && p.needPapers ? h`<label class="chk"><input type="checkbox" data-ch="papersOk" data-id="${p.id}" ${g?.papers ? raw('checked') : ''}><span>اطلعت على الأوراق الإثرائية</span></label>` : ''}</section>` : ''}</aside></div>${live && can('supervisor', 'principal') ? board([p]) : ''}`;
}
// تُسجَّل كل خمس ثوانٍ مشاهَدة فعلًا، ويُحفظ آخر موضع
function track(p, v, t, playing) {
  if (can('observer')) return;
  const g = W.g, x = (g.v[v.id] ||= { segs: [], pos: 0 }); x.pos = Math.floor(t);
  if (playing) { const s = Math.floor(t / 5); if (s < buckets(v) && !W.set.has(v.id + s)) { W.set.add(v.id + s); x.segs.push(s); W.dirty = true; const n = vpct(p, v); if ($('#vp')) { $('#vp').textContent = n + '%'; $('#vb i').style.width = n + '%'; } } }
  if (Date.now() - W.saved > 12000 && W.dirty) flush();
}
let job = null;
const flush = () => job ||= (async () => {
  while (W?.dirty) {
    const w = W; w.dirty = false; w.saved = Date.now(); const id = pid(w.p), old = get('progress', id), was = old?.pct || 0, d = { program: w.p.id, v: structuredClone(w.g.v), papers: !!old?.papers };
    try { const r = old ? await api.patch('progress', id, d) : await api.put('progress', d, id), need = w.p.required ?? 95; if (r.pct >= need && was < need) { celebrate(); toast('أكملتِ مشاهدة البرنامج، بارك الله في جهدك'); } } catch (e) { w.dirty = true; fail(e); break; }
  }
})().finally(() => { job = null; });
const YT = () => globalThis.YT?.Player ? Promise.resolve() : new Promise((ok, no) => { globalThis.onYouTubeIframeAPIReady = ok; lib('https://www.youtube.com/iframe_api', 'YT').catch(no); });
async function ready() {
  const p = get('programs', ui.id), el = $('#player'); if (!p || !el) return; const v = p.videos.find(x => x.id === el.dataset.v), live = p.status === 'approved';
  if (W?.p.id !== p.id) { const g = structuredClone(get('progress', pid(p)) || { v: {} }); g.v ||= {}; W = { p, g, set: new Set(Object.entries(g.v).flatMap(([k, x]) => (x.segs || []).map(s => k + s))), saved: Date.now(), dirty: false }; }
  const pos = W.g.v[v.id]?.pos || 0, start = pos > 5 && pos < v.duration - 8 ? pos : 0;
  if (v.url && ytId(v.url)) {
    if (S.mode === 'preview') return; await YT(); if (!$('#yt')) return; let iv;
    const pl = new globalThis.YT.Player('yt', { videoId: ytId(v.url), width: '100%', height: '100%', playerVars: { rel: 0, start, playsinline: 1 }, events: { onStateChange: e => { ui.playing = e.data === 1; clearInterval(iv); if (e.data === 1) iv = setInterval(() => { if (!$('#player')) return clearInterval(iv); if (live) track(p, v, pl.getCurrentTime(), true); }, 1000); else if (live) flush(); } } }); return;
  }
  const d = $('#vd'); d.src = await api.url(v); d.addEventListener('loadedmetadata', () => { if (start) d.currentTime = start; }, { once: true }); let last = 0;
  d.ontimeupdate = () => { if (live && Math.abs(d.currentTime - last) < 2.5) track(p, v, d.currentTime, !d.paused && d.playbackRate <= 2); last = d.currentTime; };
  d.onplay = () => { ui.playing = true; }; d.onpause = () => { ui.playing = false; if (live) { track(p, v, d.currentTime, false); flush(); } }; d.onended = () => { ui.playing = false; if (live) { track(p, v, Math.max(0, v.duration - 1), true); flush().then(refresh); } };
  d.onerror = () => toast('تعذر تشغيل الفيديو. استخدمي صيغة MP4.', 'bad');
}
addEventListener('pagehide', () => flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
const duration = f => new Promise((ok, no) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => { const x = v.duration; URL.revokeObjectURL(v.src); Number.isFinite(x) && x > 0 ? ok(x) : no(new Error('تعذر قراءة مدة الفيديو.')); }; v.onerror = () => no(new Error(`المتصفح لا يستطيع تشغيل «${f.name}». حوّليه إلى MP4.`)); v.src = URL.createObjectURL(f); });
const fields = p => [{ k: 'title', label: 'عنوان البرنامج', req: 1, full: 1, value: p?.title }, { k: 'area', label: 'المجال', type: 'select', options: AREAS.map(a => [a.id, a.name]), value: p?.area || 'tea' }, { k: 'hours', label: 'الساعات التدريبية', type: 'number', value: p?.hours, attr: { min: 0, step: 'any' } }, { k: 'desc', label: 'وصف البرنامج وأهدافه', type: 'textarea', rows: 3, value: p?.desc }, { k: 'vids', label: p ? 'إضافة مقاطع فيديو' : 'مقاطع الفيديو (MP4)', type: 'file', multiple: 1, accept: 'video/mp4,video/webm' }, { k: 'yt', label: 'أو روابط يوتيوب مع المدة بالدقائق', type: 'textarea', rows: 2, ph: 'https://youtu.be/xxxxxxxxxxx 12', hint: 'كل رابط في سطر وبعده مدته. مناسب للمقاطع الكبيرة.' }, { k: 'paps', label: p ? 'إضافة أوراق إثرائية' : 'الأوراق الإثرائية', type: 'file', multiple: 1, accept: '.pdf,.ppt,.pptx,.doc,.docx,image/*' }, { k: 'required', label: 'نسبة المشاهدة المطلوبة للشهادة (%)', type: 'number', value: p?.required ?? 95, attr: { min: 1, max: 100 } }, { k: 'needPapers', label: 'يشترط الاطلاع على الأوراق الإثرائية', type: 'checkbox', value: p?.needPapers }];
async function collect(v, say, p) {
  const { vids, paps, yt, ...d } = v, videos = [...(p?.videos || [])], papers = [...(p?.papers || [])];
  for (const l of yt.split('\n').map(x => x.trim()).filter(Boolean)) { const [u, m] = l.split(/\s+/), id = ytId(u); if (!id || !(+m > 0)) throw new Error('اكتبي رابط يوتيوب ثم مسافة ثم المدة بالدقائق.'); videos.push({ id: uid(), url: 'https://youtu.be/' + id, title: `مقطع ${videos.length + 1}`, duration: m * 60 }); }
  const D = []; for (const f of vids) D.push(await duration(f));
  for (const [i, f] of vids.entries()) { say(`رفع الفيديو ${i + 1} من ${vids.length}`); videos.push({ ...await api.upload(f), id: uid(), title: f.name.replace(/\.\w+$/, ''), duration: D[i] }); }
  for (const [i, f] of paps.entries()) { say(`رفع الورقة ${i + 1} من ${paps.length}`); papers.push(await api.upload(f)); }
  if (!videos.length) throw new Error('أضيفي مقطع فيديو واحدًا على الأقل.'); return { ...d, required: d.required ?? 95, videos, papers };
}
export const views = { training: { html, ready, lock: () => ui.playing && !!$('#player'), leave: () => { flush(); W = null; ui.playing = false; } } };
export const acts = {
  openProgram: e => { flush(); W = null; ui.playing = false; ui.id = e.dataset.id || null; ui.vid = null; refresh(); scrollTo(0, 0); }, pickVid: e => { flush(); ui.playing = false; ui.vid = e.dataset.id; refresh(); },
  progNew: () => { const t = can('teacher'); formBox(t ? 'تقديم ورشة تدريبية' : 'برنامج تدريبي جديد', fields(), async (v, say) => { const r = await api.put('programs', { ...await collect(v, say), kind: t ? 'workshop' : 'program', status: t ? 'submitted' : 'draft' }); ui.id = r.id; toast(t ? 'أُرسلت ورشتك إلى مديرة المدرسة' : 'حُفظ البرنامج كمسودة. راجعيه ثم انشريه.'); refresh(); }, { wide: true, ok: t ? 'إرسال للمراجعة' : 'حفظ البرنامج' }); },
  progEdit: e => { const p = get('programs', e.dataset.id); formBox('تعديل البرنامج', fields(p), async (v, say) => { await api.patch('programs', p.id, await collect(v, say, p)); W = null; toast('حُفظ التعديل'); refresh(); }, { wide: true }); },
  progPub: async e => { await api.patch('programs', e.dataset.id, { status: 'approved' }); celebrate(); toast('نُشر البرنامج للمعلمات'); refresh(); }, progSend: async e => { await api.patch('programs', e.dataset.id, { status: 'submitted', note: '' }); toast('أُعيد الإرسال'); refresh(); },
  progDel: async e => { const p = get('programs', e.dataset.id); if (!await confirmBox('حذف البرنامج', `سيُحذف «${p.title}» وملفاته نهائيًا.`, 'حذف نهائي')) return; await api.del('programs', p.id); for (const f of [...(p.videos || []), ...(p.papers || [])]) await api.removeFile(f); ui.id = null; toast('حُذف البرنامج'); refresh(); },
  papersOk: async e => { const p = get('programs', e.dataset.id), d = { program: p.id, v: W?.g.v || {}, papers: e.checked }; e.blur(); if (get('progress', pid(p))) await api.patch('progress', pid(p), d); else await api.put('progress', d, pid(p)); refresh(); },
  certGet: async e => { await flush(); const p = get('programs', e.dataset.id); await api.put('certificates', { program: p.id }, pid(p)); celebrate(); toast('مبارك! صدرت شهادتك'); refresh(); },
  cert: async e => { const c = get('certificates', `${S.me.id}_${e.dataset.id}`); if (!e.dataset.v) toast('جارٍ تجهيز الشهادة…'); await certificate(c, S.me.name, !!e.dataset.v); },
};
