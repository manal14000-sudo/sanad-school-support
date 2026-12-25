// طبقة البيانات: واجهة واحدة، وخلفيتان (Supabase للمنصة المنشورة، وقاعدة العرض داخل Claude لنسخة المعاينة)
import { CALENDAR } from './cal.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
export const TABLES = ['courses', 'course_certs', 'reports', 'swot', 'plans', 'proposals', 'programs', 'progress', 'certificates', 'communities', 'posts', 'comments', 'links', 'events', 'notifications', 'settings', 'awards', 'initiatives', 'initnotes', 'quizzes', 'quizkeys', 'answers', 'bulletins', 'reads', 'contribs', 'bank', 'quotes', 'tracks', 'goals', 'meetings', 'signs', 'needs', 'needs_ans', 'tools', 'tool_notes', 'cvs', 'favs', 'plan_notes'];
// جداول أُضيفت لاحقًا: إن لم يُنفَّذ تحديث قاعدة البيانات بعد، تبقى فارغة ولا تتعطل المنصة
const LATE = new Set(['courses', 'course_certs', 'goals', 'meetings', 'signs', 'needs', 'needs_ans', 'tools', 'tool_notes', 'cvs', 'favs', 'plan_notes']);
export const T = Object.fromEntries(TABLES.map(t => [t, new Map()]));
T.profiles = new Map();
export const S = { me: null, mode: null, ready: false };
const subs = new Set();
export const onChange = f => subs.add(f);
let timer; const ping = t => { clearTimeout(timer); timer = setTimeout(() => subs.forEach(f => f(t)), 60); };
export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36);
// المواعيد الرسمية مدمجة في المنصة: تظهر ما لم تعدّلها المشرفة أو تستورد مثلها
const official = () => { const E = [...T.events.values()], k = new Set(E.flatMap(e => [e.id, e.start + e.title])); return CALENDAR.filter(e => !k.has(e.id) && !k.has(e.start + e.title)); };
export const all = t => t === 'events' ? [...[...T.events.values()].filter(e => !e.hidden), ...official()] : [...T[t].values()];
export const get = (t, id) => T[t].get(id) || (t === 'events' ? CALENDAR.find(e => e.id === id) : undefined);
export const saved = (t, id) => T[t].has(id);
export const school = () => get('settings', 'school') || {};
export const can = (...r) => r.includes(S.me?.role);
export const mine = r => r.owner === S.me?.id;
const AR_ERR = [[/Invalid login/i, 'لم نجد حسابًا بهذه البيانات. إن كانت أول مرة فأنشئي حسابك من الزر أدناه، وإلا فراجعي البريد وكلمة المرور.'], [/Email not confirmed/i, 'أكّدي بريدك أولًا من الرسالة المرسلة إليك.'], [/already registered|already been registered/i, 'هذا البريد مسجل مسبقًا. سجّلي الدخول أو استعيدي كلمة المرور.'], [/rate limit|security purposes|seconds/i, 'محاولات متتابعة كثيرة. انتظري دقيقة ثم أعيدي المحاولة.'], [/Password should|weak/i, 'كلمة المرور ضعيفة: ثمانية أحرف على الأقل تجمع حروفًا وأرقامًا.'], [/different from the old/i, 'اختاري كلمة مرور مختلفة عن السابقة.'], [/row-level|permission denied/i, 'هذا الإجراء غير متاح لصلاحيتك.'], [/exceeded.*size|too large|maximum allowed/i, 'حجم الملف أكبر من المسموح.'], [/fetch|network/i, 'تعذر الاتصال. تحققي من الإنترنت وأعيدي المحاولة.']];
export const arErr = e => { const m = e?.message || String(e); return /[\u0600-\u06ff]/.test(m) ? m : (AR_ERR.find(x => x[0].test(m))?.[1] || 'حدث خطأ غير متوقع: ' + m); };
// «تذكّرني»: يبقى الدخول والبريد محفوظين على هذا الجهاز. كلمة المرور لا تُخزَّن هنا، بل في مدير كلمات المرور بالمتصفح
const tryIt = f => { try { return f(); } catch { return null; } };
export const remember = {
  on: () => tryIt(() => localStorage.getItem('sanad-keep')) !== '0', email: () => tryIt(() => localStorage.getItem('sanad-email')) || '',
  choose: v => tryIt(() => localStorage.setItem('sanad-keep', v ? '1' : '0')),
  save: e => tryIt(() => { if (remember.on()) localStorage.setItem('sanad-email', e); else localStorage.removeItem('sanad-email'); }),
  storage: { getItem: k => tryIt(() => sessionStorage.getItem(k) ?? localStorage.getItem(k)), setItem: (k, v) => tryIt(() => { const on = remember.on(); (on ? localStorage : sessionStorage).setItem(k, v); (on ? sessionStorage : localStorage).removeItem(k); }), removeItem: k => tryIt(() => { sessionStorage.removeItem(k); localStorage.removeItem(k); }) },
};
let B; // الخلفية النشطة

// ───── Supabase ─────
function supa() {
  const sb = globalThis.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: remember.storage } });
  const ok = r => { if (r.error) throw r.error; return r.data; };
  const row = r => ({ ...r.data, id: r.id, owner: r.owner, created: r.created_at, updated: r.updated_at });
  const PF = 'id,name,first,father,family,subject,requested,role,seen_at,created_at';
  async function load(t) {
    const out = [];
    for (let a = 0; ; a += 1000) { const r = await sb.from(t).select('*').order('created_at').range(a, a + 999); if (r.error && LATE.has(t)) { console.warn('جدول غير موجود بعد:', t); break; } const d = ok(r); out.push(...d); if (d.length < 1000) break; }
    T[t] = new Map(out.map(r => [r.id, row(r)]));
  }
  async function people() {
    const ps = ok(await sb.from('profiles').select(PF)), cs = ok(await sb.rpc('member_contacts'));
    T.profiles = new Map(ps.map(p => [p.id, { ...p, ...cs.find(c => c.id === p.id) }]));
    if (S.me) S.me = { ...S.me, ...T.profiles.get(S.me.id) };
  }
  // نقاط الجميع تُحسب في الخادم لأن سجلات كل معلمة خاصة بها
  async function board() { const d = new Date(), m = new Date(d.getFullYear(), d.getMonth(), 1).toISOString(), [a, b] = await Promise.all([sb.rpc('honor_board', { since: null }), sb.rpc('honor_board', { since: m })]); S.board = { all: ok(a), month: ok(b) }; }
  let bt; const reboard = t => { if (!['posts', 'comments', 'links', 'awards', 'proposals', 'programs', 'certificates', 'initnotes', 'answers', 'quizzes'].includes(t)) return; clearTimeout(bt); bt = setTimeout(() => S.me && board().then(() => ping('awards')).catch(() => {}), 700); };
  let chan;
  return {
    mode: 'hosted',
    onRecovery(f) { sb.auth.onAuthStateChange(ev => { if (ev === 'PASSWORD_RECOVERY') setTimeout(f, 0); }); },
    async session() { const { data } = await sb.auth.getSession(); return data.session ? this.enter(data.session.user.id) : null; },
    async enter(id) {
      S.me = { id }; await people(); if (!S.me.role) throw new Error('لا يوجد ملف لهذا الحساب. تواصلي مع مشرفة الدعم.');
      S.real = S.me.role === 'supervisor' ? 'supervisor' : null;
      if (S.me.role === 'supervisor') S.boss = !!ok(await sb.rpc('is_owner'));
      if (S.me.role === 'observer') await this.achievements();
      if (!['supervisor', 'principal', 'teacher', 'observer'].includes(S.me.role)) return S.me;
      await Promise.all([...TABLES.map(load), board()]);
      chan?.unsubscribe();
      chan = sb.channel('sanad').on('postgres_changes', { event: '*', schema: 'public' }, p => {
        if (!T[p.table] || p.table === 'profiles') return;
        if (p.eventType === 'DELETE') T[p.table].delete(p.old.id); else T[p.table].set(p.new.id, row(p.new));
        ping(p.table); reboard(p.table);
      }).subscribe();
      return S.me;
    },
    async signIn(email, password) { const d = ok(await sb.auth.signInWithPassword({ email, password })); return this.enter(d.user.id); },
    async signUp(f) {
      const d = ok(await sb.auth.signUp({ email: f.email, password: f.password, options: { emailRedirectTo: location.origin + location.pathname, data: { first: f.first, father: f.father, family: f.family, phone: f.phone, subject: f.subject, requested: f.requested } } }));
      if (d.user && d.user.identities && !d.user.identities.length) throw new Error('already registered');
      return { needsConfirm: !d.session };
    },
    async forgot(email) { ok(await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname })); },
    async setPassword(password) { ok(await sb.auth.updateUser({ password })); },
    async signOut() { S.real = null; await sb.auth.signOut(); chan?.unsubscribe(); S.me = null; S.ach = null; TABLES.forEach(t => T[t].clear()); },
    async put(t, data, id = uid()) { const r = ok(await sb.from(t).insert({ id, data }).select().single()); T[t].set(r.id, row(r)); reboard(t); return row(r); },
    async patch(t, id, part) {
      const { id: _, owner, created, updated, ...cur } = T[t].get(id);
      const rs = ok(await sb.from(t).update({ data: { ...cur, ...part } }).eq('id', id).select());
      if (!rs.length) throw new Error('permission denied'); T[t].set(id, row(rs[0])); reboard(t); return row(rs[0]);
    },
    async del(t, id) { ok(await sb.from(t).delete().eq('id', id)); T[t].delete(id); reboard(t); },
    async profile(id, part) { ok(await sb.from('profiles').update(part).eq('id', id)); await people(); },
    people,
    async screenData(t) { return ok(await sb.rpc('screen_data', { t })); },
    async screenLink(src, renew = false) { return ok(await sb.rpc('screen_link', { src, renew })); },
    async screenOff(src) { ok(await sb.rpc('screen_off', { src })); },
    async signLink(meeting, renew = false) { return ok(await sb.rpc('sign_link', { meeting, renew })); },
    async signOff(meeting) { ok(await sb.rpc('sign_off', { meeting })); },
    async signInfo(t) { return ok(await sb.rpc('sign_info', { t })); },
    async signByToken(t, name, title, img) { return ok(await sb.rpc('sign_by_token', { t, name, title, img })); },
    async quote() { return (ok(await sb.rpc('quote_today')) || [])[0]; },
    async needsMine() { try { return ok(await sb.rpc('needs_mine')) || []; } catch { return []; } },
    async needsSubmit(a) { ok(await sb.rpc('needs_submit', a)); },
    async reload(t) { await load(t); ping(t); },
    async quoteLog() { return Object.fromEntries((ok(await sb.rpc('quote_log')) || []).map(r => [r.id, r.day])); },
    async signTool(id, img) { ok(await sb.rpc('sign_tool', { _id: id, _img: img })); },
    async bankUse(ids) { if (!ids.length) return; ok(await sb.rpc('bank_use', { ids })); ids.forEach(i => { const b = T.bank.get(i); if (b) b.uses = (b.uses || 0) + 1; }); },
    async achievements() { S.ach = ok(await sb.rpc('achievements')); },
    async upload(file, restricted) {
      if (file.size > 50 * 1048576) throw new Error(`حجم «${file.name}» أكبر من 50 م.ب. ارفعيه إلى يوتيوب أو Google Drive وضعي رابطه.`);
      const ext = (file.name.match(/\.[a-z0-9]{1,5}$/i) || [''])[0].toLowerCase();
      const key = `${typeof restricted === 'string' ? restricted : restricted ? 'restricted' : 'shared'}/${S.me.id}/${crypto.randomUUID()}${ext}`;
      ok(await sb.storage.from('sanad').upload(key, file, { contentType: file.type || undefined })); return { key, name: file.name, type: file.type, size: file.size };
    },
    async url(f, download) { return ok(await sb.storage.from('sanad').createSignedUrl(f.key, 3600, download ? { download: f.name } : {})).signedUrl; },
    async removeFile(f) { if (f?.key) await sb.storage.from('sanad').remove([f.key]); },
  };
}

// ───── نسخة المعاينة داخل Claude: حساب مالكة واحد، مع تجربة الأدوار الثلاثة ─────
function preview(db, assets, downloads) {
  const clean = o => JSON.parse(JSON.stringify(o));
  const FLOWTXT = { forwarded: t => `اطلعت المديرة على «${t}» وأحالته إلى المشرفة`, approved: t => `تم اعتماد «${t}»، شكرًا لمبادرتك`, returned: t => `أعيد «${t}» إليك للتعديل`, rejected: t => `تحديث على «${t}»` };
  const PEOPLE = {
    supervisor: { id: 'pv-supervisor', role: 'supervisor', name: 'منال محمود النمري', first: 'منال', father: 'محمود', family: 'النمري', subject: '', email: '', phone: '' },
    principal: { id: 'pv-principal', role: 'principal', name: 'مديرة المدرسة (تجربة)', first: 'مديرة المدرسة', father: '', family: '(تجربة)', subject: '', email: '', phone: '' },
    teacher: { id: 'pv-teacher', role: 'teacher', name: 'معلمة (تجربة)', first: 'معلمة', father: '', family: '(تجربة)', subject: 'اللغة العربية', email: '', phone: '' },
    observer: { id: 'pv-observer', role: 'observer', name: 'مشرف التنفيذ (تجربة)', first: 'مشرف التنفيذ', father: '', family: '(تجربة)', subject: '', email: '', phone: '' },
  };
  const write = async (t, id, d) => { await db.doc(`${t}/${id}`).set(clean(d)); };
  const local = (t, id, d) => { T[t].set(id, { ...d, id }); ping(t); return T[t].get(id); };
  const notify = (to, text, route) => { const id = uid(); const d = { to, text, route, created: new Date().toISOString() }; local('notifications', id, d); return write('notifications', id, d); };
  const strip = r => { const { id, ...d } = r; return d; };
  async function flow(t, old, d, note) {
    const r = S.me.role, o = old?.status || '', n = d.status;
    if (o === n) return;
    const own = !old || old.owner === S.me.id;
    const ok = !old || (own && o === 'returned' && n === 'submitted') || (r === 'principal' && o === 'submitted' && ['forwarded', 'returned'].includes(n)) || (r === 'supervisor' && o === 'forwarded' && ['approved', 'returned', 'rejected'].includes(n)) || (r === 'supervisor' && t === 'programs' && own);
    if (!ok) throw new Error('هذا الانتقال غير مسموح لدورك');
    d.history = [...(old?.history || []), { at: new Date().toISOString(), status: n, role: r, by: S.me.name, note: note || '' }];
    const rt = t === 'proposals' ? 'proposals' : 'training', w = t === 'proposals' ? 'المقترح' : 'الورشة';
    if (n === 'submitted') notify('role:principal', `${w} «${d.title}» بانتظار اطلاعك`, rt);
    if (n === 'forwarded') notify('role:supervisor', `${w} «${d.title}» محال إليك للاعتماد`, rt);
    if (!own && FLOWTXT[n]) notify(old.owner, FLOWTXT[n](d.title), rt);
    if (n === 'approved' && t === 'programs') notify('role:teacher', `برنامج تدريبي جديد: ${d.title}`, 'training');
  }
  return {
    mode: 'preview', assets, downloads, onRecovery() {},
    async session() { return null; },
    async enter(role) {
      S.me = PEOPLE[role]; Object.values(PEOPLE).forEach(p => T.profiles.set(p.id, p));
      if (!this.live) {
        this.live = true;
        await Promise.all(TABLES.map(t => new Promise((res, rej) => {
          const to = setTimeout(() => rej(new Error('تعذر تحميل البيانات. أعيدي فتح الصفحة.')), 12000);
          db.collection(t).onSnapshot(s => { clearTimeout(to); T[t] = new Map(s.docs.map(d => [d.id, { ...d.data(), id: d.id }])); res(); ping(t); }, e => { clearTimeout(to); rej(e); });
        })));
      }
      return S.me;
    },
    async signOut() { S.me = null; },
    async put(t, data, id = uid()) {
      const now = new Date().toISOString(), d = { ...data, owner: S.me.id, author: S.me.name, authorRole: S.me.role, created: now, updated: now };
      if (t === 'proposals' || t === 'programs') { d.status = t === 'programs' && can('supervisor') ? (d.status || 'draft') : can('teacher') ? 'submitted' : 'forwarded'; await flow(t, null, d); }
      if (t === 'progress') { id = `${S.me.id}_${d.program}`; d.pct = pctOf(get('programs', d.program), d); }
      if (t === 'certificates') {
        id = `${S.me.id}_${d.program}`; const p = get('programs', d.program), g = get('progress', id);
        if (!g || g.pct < (p.required ?? 95) || (p.needPapers && !g.papers)) throw new Error('لم تكتمل شروط الشهادة بعد');
        Object.assign(d, { title: p.title, hours: p.hours, date: now, serial: 'SND-' + now.slice(0, 4) + '-' + id.slice(-6).toUpperCase() });
      }
      if (t === 'answers') grade(d);
      await write(t, id, d);
      if (t === 'plans' && d.status === 'published') pub(d);
      if (t === 'bulletins') ['teacher', 'principal'].forEach(r => notify('role:' + r, 'جديد المكتبة الإثرائية: ' + d.title, 'bulletins'));
      if (t === 'initiatives' && can('teacher')) ['supervisor', 'principal'].forEach(r => notify('role:' + r, `مبادرة جديدة من ${S.me.name}: ${d.title}`, 'initiatives'));
      if (t === 'initnotes' && d.kind !== 'update') { const x = get('initiatives', d.init); if (x.owner !== S.me.id) notify(x.owner, d.kind === 'adopt' ? `تم تبنّي مبادرتك «${x.title}». شكرًا لعطائك` : `دعم جديد لمبادرتك «${x.title}»`, 'initiatives'); }
      if (t === 'awards') notify(d.to, `كرّمتك أ. ${S.me.name}: ${d.text.slice(0, 80)}`, 'honor');
      if (t === 'comments' && !d.kind) { const p = get('posts', d.post); if (p && p.owner !== S.me.id) notify(p.owner, `${S.me.name} علّقت على مناقشتك`, 'communities'); }
      return local(t, id, d);
    },
    async patch(t, id, part) {
      const old = get(t, id), d = { ...strip(old), ...part, owner: old.owner, author: old.author, authorRole: old.authorRole, updated: new Date().toISOString() };
      if (t === 'proposals' || t === 'programs') await flow(t, old, d, part.note);
      if (t === 'progress') d.pct = pctOf(get('programs', d.program), d);
      if (t === 'answers') grade(d);
      await write(t, id, d); if (t === 'plans' && d.status === 'published' && old.status !== 'published') pub(d);
      return local(t, id, d);
    },
    async del(t, id) { await db.doc(`${t}/${id}`).delete(); T[t].delete(id); ping(t); },
    async profile(id, part) { Object.assign(T.profiles.get(id), part); const p = T.profiles.get(id); p.name = [p.first, p.father, p.family].filter(Boolean).join(' '); },
    async people() {},
    async needsMine() { return []; },
    async needsSubmit() { throw new Error('تعبئة الاستبانة متاحة في المنصة المنشورة'); },
    async reload() {},
    async quote() { const Q = all('quotes').filter(q => !q.hidden).sort((a, b) => a.created.localeCompare(b.created)); return Q[Math.floor((Date.now() + 108e5) / 864e5) % Q.length]; },
    async quoteLog() { return {}; },
    async bankUse(ids) { for (const i of ids) { const b = get('bank', i); if (b) await this.patch('bank', i, { uses: (b.uses || 0) + 1 }); } },
    async upload(file) { if (!assets) throw new Error('رفع الملفات غير متاح في هذه النسخة.'); const a = await assets.upload(file); return { key: a.id, name: file.name, type: file.type, size: file.size }; },
    async url(f) { return '/_blob/' + f.key; },
    async removeFile(f) { try { await assets?.delete(f.key); } catch { /* الملف محذوف مسبقًا */ } },
  };
  function grade(d) { const k = get('quizkeys', d.quiz)?.a || []; d.ok = k.map((x, i) => d.a[i] === x); d.total = k.length; d.right = d.ok.filter(Boolean).length; d.pass = !!d.pass || (d.total > 0 && d.right / d.total >= .7); }
  function pub(d) { ['teacher', 'principal'].forEach(r => notify('role:' + r, 'نُشرت خطة جديدة: ' + d.title, 'plans')); }
}
export const buckets = v => Math.max(1, Math.ceil((v.duration || 0) / 5));
export function pctOf(p, g) {
  let t = 0, d = 0;
  for (const v of p?.videos || []) { const k = buckets(v); t += k; d += new Set((g?.v?.[v.id]?.segs || []).filter(s => s >= 0 && s < k)).size; }
  return t ? Math.round(100 * d / t) : 0;
}
export async function boot() {
  if (SUPABASE_URL && globalThis.supabase) B = supa();
  else if (globalThis.claude?.use) {
    const c = globalThis.claude, w = p => Promise.race([p, new Promise(r => setTimeout(r, 15000, null))]);
    const [db, user, assets, downloads] = await Promise.all(['db', 'user', 'assets', 'downloads'].map(n => w(c.use(n))));
    if (!db) { S.mode = 'closed'; return null; }
    if (!(await user?.isOwner())) { S.mode = 'closed'; return null; }
    B = preview(db, assets, downloads);
  } else { S.mode = 'setup'; return null; }
  S.mode = B.mode; return B.session();
}
export function bootTv() { if (!SUPABASE_URL || !globalThis.supabase) return false; B = supa(); S.mode = 'hosted'; return true; }
// المشاهدة بعين دور آخر (حساب مشرفة الدعم في المنصة المنشورة): للاطلاع فقط، فلا يُكتب شيء باسم الدور المعروض
const WRITES = new Set(['put', 'patch', 'del', 'upload', 'signTool', 'bankUse', 'removeFile']);
export const viewing = () => !!S.real && S.me?.role !== S.real;
export const api = new Proxy({}, { get: (_, k) => (...a) => { if (viewing() && WRITES.has(k)) return Promise.reject(new Error(`أنتِ تشاهدين المنصة بعين «${({ principal: 'المديرة', teacher: 'المعلمة', observer: 'مشرف التنفيذ' })[S.me.role] || ''}» للاطلاع فقط. ارجعي إلى «المشرفة» من الشريط أعلى الصفحة لتعديل أي شيء.`)); const f = B[k]; return typeof f === 'function' ? f.apply(B, a) : f; } });
export const raw = () => B;
