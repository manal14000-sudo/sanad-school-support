// بوابة الدخول: ثلاث بطاقات، ثم تسجيل الدخول أو إنشاء حساب أو استعادة كلمة المرور
import { h, raw, ic, put, $, $$, LOGO, field, readForm, sound, pref, setPref, isDark, toast } from './ui.js';
import { S, api, arErr, remember } from './store.js';
import { SUBJECTS, ROLES } from './data.js';
import { loadQuote, quoteBox } from './views/quotes.js';
// صف أوراق هادئ ينبت من أسفل الصفحة
export const SCENE = raw('<svg class="scene" viewBox="0 0 1248 800" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path transform="translate(0 826) rotate(-16) scale(5)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.09"/><path transform="translate(96 826) rotate(16) scale(6.4)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.15"/><path transform="translate(192 826) rotate(-16) scale(4.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.11"/><path transform="translate(288 826) rotate(16) scale(5)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.09"/><path transform="translate(384 826) rotate(-16) scale(6.4)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.15"/><path transform="translate(480 826) rotate(16) scale(4.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.11"/><path transform="translate(576 826) rotate(-16) scale(5)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.09"/><path transform="translate(672 826) rotate(16) scale(6.4)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.15"/><path transform="translate(768 826) rotate(-16) scale(4.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.11"/><path transform="translate(864 826) rotate(16) scale(5)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.09"/><path transform="translate(960 826) rotate(-16) scale(6.4)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.15"/><path transform="translate(1056 826) rotate(16) scale(4.2)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.11"/><path transform="translate(1152 826) rotate(-16) scale(5)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.09"/><path transform="translate(1248 826) rotate(16) scale(6.4)" d="M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z" fill="#5fe0c0" fill-opacity="0.15"/></svg>');
export const ROLE = {
  supervisor: ['دخول الإشراف التربوي', 'مشرفة الدعم ومشرف التنفيذ', 'shield', ''],
  principal: ['دخول الإدارة المدرسية', 'مديرة المدرسة', 'school', 'p'],
  teacher: ['دخول المعلمات', 'التدريب والتطوير', 'cap', 't'],
};
const R = { ...ROLE, supervisor: ['دخول الإشراف التربوي', 'مشرفة الدعم: إدارة المنصة', 'shield'], observer: ['دخول الإشراف التربوي', 'مشرف التنفيذ: اطلاع فقط', 'eye'] };
const COLOR = { observer: '#146c7c', supervisor: '#0f8a6d', principal: '#2a659f', teacher: '#946912' };
let onEnter;
const frame = body => {
  put($('#root'), h`<div id="gate">${SCENE}<div class="gtop"><button class="icb" id="gs" aria-label="كتم الأصوات أو تشغيلها">${ic(pref.sound ? 'sound' : 'mute')}</button><button class="icb" id="gm" aria-label="تشغيل المؤثرات الحركية أو إيقافها" aria-pressed="${String(pref.motion)}">${ic('motion')}</button><button class="icb" id="gt" aria-label="تبديل الوضع الفاتح والداكن">${ic(isDark() ? 'sun' : 'moon')}</button></div><main class="gmain">${body}</main><footer class="gfoot"><span class="crd">تصميم وتطوير: <b>أ. منال محمود النمري</b></span><small>© ${new Date().getFullYear()} جميع الحقوق محفوظة</small></footer></div>`);
  const re = (id, f) => { $(id).onclick = () => { f(); const b = $(id); put(b, ic(id === '#gs' ? (pref.sound ? 'sound' : 'mute') : id === '#gt' ? (isDark() ? 'sun' : 'moon') : 'motion')); sound(); }; };
  re('#gs', () => setPref('sound', !pref.sound)); re('#gm', () => { setPref('motion', !pref.motion); toast(pref.motion ? 'المؤثرات الحركية مفعّلة' : 'أُوقفت المؤثرات الحركية'); }); re('#gt', () => setPref('theme', isDark() ? 'light' : 'dark'));
};
const brand = h`<div class="brand">${LOGO}<h1>سَنَد <span>| للدعم المدرسي</span></h1><p>من التشخيص إلى التحسين، ومن الدعم إلى التميز</p></div>`;
export function gate(done) {
  onEnter = done || onEnter;
  frame(h`${brand}<div class="roles">${Object.entries(ROLE).map(([k, [a, b, i, c]]) => h`<button class="role ${c}" data-role="${k}"><span class="big">${ic(i)}</span><b>${a}</b><small>${b}</small><em>تسجيل الدخول ${ic('go')}</em></button>`)}</div><div id="dq" aria-live="polite"></div>`);
  loadQuote().then(q => { const e = $('#dq'); if (e) put(e, quoteBox(q)); });
  $$('.role').forEach(b => { b.onclick = () => { sound('enter'); b.classList.add('go'); b.parentElement.classList.add('going'); setTimeout(() => S.mode === 'preview' ? preview(b.dataset.role) : signIn(b.dataset.role), pref.motion && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 480 : 0); }; });
}
const tabs = r => ['supervisor', 'observer'].includes(r) ? h`<div class="seg two" role="group" aria-label="نوع الإشراف">${[['supervisor', 'مشرفة الدعم', 'shield'], ['observer', 'مشرف التنفيذ', 'eye']].map(([k, t, i]) => h`<button type="button" data-tab="${k}" aria-pressed="${String(k === r)}">${ic(i)}${t}</button>`)}</div>` : '';
const who = (r, title, sub) => h`<div class="who"><span class="big" style="background:${COLOR[r]}">${ic(R[r][2])}</span><div><h2>${title}</h2><span class="mut">${sub}</span></div></div>`;
const PW = { minlength: 8, autocomplete: 'new-password' };
const wirePw = () => $$('.auth input[type=password]').forEach(i => { const w = document.createElement('div'); w.className = 'pw'; i.replaceWith(w); w.append(i); const b = document.createElement('button'); b.type = 'button'; b.className = 'icb'; b.setAttribute('aria-label', 'إظهار كلمة المرور أو إخفاؤها'); put(b, ic('eye')); b.onclick = () => { i.type = i.type === 'password' ? 'text' : 'password'; }; w.append(b); });
function submit(fn, busy) {
  wirePw(); const f = $('.auth form'), er = $('.err', f), b = $('[type=submit]', f); ($('input', f))?.focus();
  f.onsubmit = async e => {
    e.preventDefault(); sound(); er.hidden = true; const bad = [...f.elements].find(x => x.willValidate && !x.checkValidity());
    const say = m => { er.hidden = false; er.textContent = m; sound('err'); };
    if (bad) { const l = f.querySelector(`label[for="${bad.id}"]`)?.textContent.replace('*', '').trim(); bad.focus(); return say(bad.dataset.msg || (bad.validity.valueMissing ? `أكملي حقل «${l}».` : `تأكدي من صحة «${l}».`)); }
    const t = b.textContent; b.disabled = true; b.textContent = busy;
    try { await fn(readForm(f)); } catch (x) { console.error(x); say(arErr(x)); } finally { b.disabled = false; b.textContent = t; }
  };
}
const links = (...l) => { l.forEach(([id, f]) => { $('#' + id).onclick = () => { sound(); f(); }; }); };
const EM = { k: 'email', label: 'البريد الإلكتروني', type: 'email', req: 1, full: 1, id: 'a-email', attr: { autocomplete: 'email', dir: 'ltr', inputmode: 'email' } };

function signIn(r) {
  frame(h`<section class="auth">${who(r, R[r][0], R[r][1])}${tabs(r)}<form class="form" novalidate>${field({ ...EM, value: remember.email(), attr: { ...EM.attr, autocomplete: 'username' } })}${field({ k: 'password', label: 'كلمة المرور', type: 'password', req: 1, full: 1, id: 'a-pass', attr: { autocomplete: 'current-password', dir: 'ltr' } })}<label class="chk full"><input type="checkbox" name="keep" ${remember.on() ? raw('checked') : ''}><span>تذكّرني على هذا الجهاز</span></label><div class="err full" role="alert" hidden></div><button class="btn full" type="submit">دخول</button></form>
  <div class="first"><b>أول مرة تدخل${r === 'observer' ? '' : 'ين'} المنصة؟</b><button class="btn gold" id="l-new">${r === 'supervisor' ? 'إنشاء حساب المشرفة' : 'إنشاء حساب جديد'}</button></div>
  <div class="row"><button class="lnk" id="l-forgot">نسيت كلمة المرور؟</button><button class="bk sp" id="l-back">${ic('back')}رجوع</button></div></section>`);
  submit(async v => {
    remember.choose(v.keep); const me = await api.signIn(v.email, v.password); remember.save(v.email);
    if (v.keep && globalThis.PasswordCredential) navigator.credentials.store(new PasswordCredential({ id: v.email, password: v.password })).catch(() => {}); // يعرض المتصفح حفظ كلمة المرور
    if (['pending', 'disabled'].includes(me.role)) return waiting(me);
    // حساب مشرفة الدعم من بطاقة دور آخر: تُفتح المنصة بعين ذلك الدور للاطلاع، وتعود من الشريط أعلى الصفحة
    if (me.role === 'supervisor' && r !== 'supervisor' && ROLES[r]) { S.me = { ...S.me, role: r }; toast(`تشاهدين المنصة بعين «${ROLES[r]}» للاطلاع فقط. ارجعي إلى «المشرفة» من الشريط أعلى الصفحة.`); }
    else if (me.role !== r) toast(`حسابك مسجل بصفة ${ROLES[me.role]}، وفُتحت لك لوحتك.`); sound('enter'); onEnter();
  }, 'جارٍ التحقق…');
  if (remember.email()) $('#a-pass').focus();
  $$('[data-tab]').forEach(b => { b.onclick = () => { sound(); signIn(b.dataset.tab); }; }); links(['l-forgot', () => forgot(r)], ['l-back', () => gate()]); links(['l-new', () => signUp(r)]);
}
function signUp(r) {
  const n = (k, label, id) => field({ k, label, req: 1, id, attr: { maxlength: 40, autocomplete: { first: 'given-name', father: 'additional-name', family: 'family-name' }[k] } });
  frame(h`<section class="auth">${who(r, 'إنشاء حساب جديد', R[r][1])}<form class="form" novalidate>${n('first', 'الاسم الأول', 'u-first')}${n('father', 'اسم الأب', 'u-father')}${n('family', 'اللقب (العائلة)', 'u-family')}${r === 'teacher' ? field({ k: 'subject', label: 'التخصص', type: 'select', req: 1, id: 'u-sub', empty: 'اختاري التخصص', options: SUBJECTS }) : ''}${field({ k: 'phone', label: 'رقم الجوال', type: 'tel', req: 1, id: 'u-phone', ph: '05xxxxxxxx', attr: { pattern: '05[0-9]{8}', dir: 'ltr', inputmode: 'numeric', autocomplete: 'tel', maxlength: 10, 'data-msg': 'اكتبي رقم الجوال بعشرة أرقام يبدأ بـ 05.' } })}${field({ ...EM, full: r !== 'teacher' })}${field({ k: 'password', label: 'كلمة المرور', type: 'password', req: 1, id: 'u-p1', attr: { ...PW, dir: 'ltr', pattern: '(?=.*[A-Za-z\u0600-\u06ff])(?=.*[0-9]).{8,}', 'data-msg': 'كلمة المرور: ثمانية أحرف على الأقل تجمع حروفًا وأرقامًا.' }, hint: 'ثمانية أحرف على الأقل، حروف وأرقام' })}${field({ k: 'again', label: 'تأكيد كلمة المرور', type: 'password', req: 1, id: 'u-p2', attr: { ...PW, dir: 'ltr' } })}${field({ k: 'ok', label: 'أوافق على استخدام بياناتي داخل المنصة لأغراض العمل المدرسي فقط. يظهر جوالي وبريدي لمشرفة الدعم دون غيرها.', type: 'checkbox', id: 'u-ok' })}<div class="err full" role="alert" hidden></div><button class="btn full" type="submit">إنشاء الحساب</button></form><div class="row"><button class="lnk" id="l-in">لدي حساب</button><button class="bk sp" id="l-back">${ic('back')}رجوع</button></div></section>`);
  submit(async v => {
    if (v.password !== v.again) throw new Error('كلمتا المرور غير متطابقتين.'); if (!v.ok) throw new Error('فضلًا وافقي على استخدام البيانات لإكمال التسجيل.');
    const dom = v.email.split('@')[1]?.toLowerCase(), fix = { 'gmai.com': 'gmail.com', 'gmial.com': 'gmail.com', 'gmil.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'hotmai.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'yaho.com': 'yahoo.com' }[dom]; if (fix) throw new Error(`راجعي البريد: كُتب «${dom}»، والصحيح غالبًا «${fix}».`);
    const x = await api.signUp({ ...v, requested: r }); sound('done');
    note(r, 'تم إنشاء حسابك', h`${x.needsConfirm ? h`أرسلنا رسالة تأكيد إلى <b class="ltr">${v.email}</b>. افتحيها واضغطي رابط التأكيد، ثم سجّلي الدخول. ` : ''}بعد ذلك تعتمد مشرفة الدعم حسابك وتفتح لك الصلاحية.`);
  }, 'جارٍ إنشاء الحساب…'); links(['l-in', () => signIn(r)], ['l-back', () => gate()]);
}
function forgot(r) {
  frame(h`<section class="auth">${who(r, 'استعادة كلمة المرور', 'نرسل لك رابطًا لتعيين كلمة مرور جديدة')}<form class="form" novalidate>${field(EM)}<div class="err full" role="alert" hidden></div><button class="btn full" type="submit">إرسال الرابط</button></form><button class="bk" id="l-back">${ic('back')}رجوع إلى تسجيل الدخول</button></section>`);
  submit(async v => { await api.forgot(v.email); note(r, 'راجعي بريدك', h`إذا كان <b class="ltr">${v.email}</b> مسجلًا لدينا فستصلك رسالة فيها رابط تعيين كلمة مرور جديدة. راجعي البريد غير المرغوب فيه إن لم تجديها.`); }, 'جارٍ الإرسال…'); links(['l-back', () => signIn(r)]);
}
export function recovery(done) {
  onEnter = done || onEnter;
  frame(h`<section class="auth">${who('teacher', 'كلمة مرور جديدة', 'اختاري كلمة مرور لم تستخدميها من قبل')}<form class="form" novalidate>${field({ k: 'password', label: 'كلمة المرور الجديدة', type: 'password', req: 1, full: 1, id: 'n-p1', attr: { ...PW, dir: 'ltr', pattern: '(?=.*[A-Za-z\u0600-\u06ff])(?=.*[0-9]).{8,}', 'data-msg': 'كلمة المرور: ثمانية أحرف على الأقل تجمع حروفًا وأرقامًا.' } })}${field({ k: 'again', label: 'تأكيد كلمة المرور', type: 'password', req: 1, full: 1, id: 'n-p2', attr: { ...PW, dir: 'ltr' } })}<div class="err full" role="alert" hidden></div><button class="btn full" type="submit">حفظ كلمة المرور</button></form></section>`);
  submit(async v => { if (v.password !== v.again) throw new Error('كلمتا المرور غير متطابقتين.'); await api.setPassword(v.password); toast('تم تغيير كلمة المرور. سجّلي الدخول بها.'); await api.signOut(); history.replaceState(null, '', location.pathname); gate(); }, 'جارٍ الحفظ…');
}
const note = (r, t, x) => { frame(h`<section class="auth">${who(r, t, R[r][1])}<p class="okm">${x}</p><button class="btn" id="l-ok">العودة إلى تسجيل الدخول</button></section>`); links(['l-ok', () => signIn(r)]); };
export function waiting(me) {
  const off = me.role === 'disabled'; frame(h`<section class="auth">${who(me.requested === 'principal' ? 'principal' : me.requested === 'observer' ? 'observer' : 'teacher', off ? 'الحساب موقوف' : 'حسابك بانتظار الاعتماد', me.name || '')}<p>${off ? 'تواصلي مع مشرفة الدعم المدرسي لإعادة التفعيل.' : 'وصل طلبك إلى مشرفة الدعم المدرسي. ستُفتح لك المنصة فور اعتماد حسابك.'}</p><div class="row"><button class="btn" id="l-try">تحديث الحالة</button><button class="btn ghost" id="l-out">تسجيل الخروج</button></div></section>`);
  links(['l-try', async () => { const m = await api.session(); if (m && !['pending', 'disabled'].includes(m.role)) onEnter(); else toast('ما زال الطلب بانتظار الاعتماد', 'bad'); }], ['l-out', async () => { await api.signOut(); gate(); }]);
}
async function preview(r) {
  frame(h`<section class="auth">${who(r, R[r][0], R[r][1])}<p class="okm">تم التحقق من حساب المالكة: أ. منال محمود النمري</p><p class="mut" id="pvs">جارٍ تجهيز لوحتك…</p></section>`);
  try { await Promise.all([api.enter(r), new Promise(x => setTimeout(x, 500))]); sound('enter'); onEnter(); } catch (e) { $('#pvs').textContent = arErr(e); }
}
export function closed(kind) {
  frame(h`${brand}<section class="auth"><h2>${kind === 'setup' ? 'بقيت خطوة واحدة: ربط قاعدة البيانات' : 'هذه نسخة خاصة'}</h2><p>${kind === 'setup' ? h`ضعي رابط مشروع Supabase والمفتاح العام في الملف <b class="ltr">js/config.js</b> وفق «دليل التشغيل»، ثم أعيدي تحميل الصفحة.` : 'هذه نسخة معاينة خاصة بمالكة المنصة أ. منال محمود النمري. الدخول للمعلمات والمديرة من الموقع الرسمي للمنصة.'}</p></section>`);
}
