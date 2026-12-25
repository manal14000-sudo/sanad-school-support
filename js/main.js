// الهيكل العام: القائمة الجانبية لكل دور، التنقل، الإشعارات، البحث
import { h, raw, ic, put, $, $$, LOGO, sound, pref, setPref, applyPrefs, isDark, animate, modal, modalOpen, fail, ago, openFile, toast, greet } from './ui.js';
import { S, T, all, api, boot, bootTv, onChange, can, school, get } from './store.js';
import { ROLES, levelOf } from './data.js';
import { exportAs, setLogo } from './pdf.js';
import { gate, recovery, waiting, closed, ROLE } from './gate.js';
import * as stampM from './stamp.js'; import * as courses from './views/courses.js'; import * as home from './views/home.js'; import * as tools from './views/tools.js'; import * as cvV from './views/cv.js'; import * as swotig from './views/swotig.js'; import * as pres from './present.js'; import * as igc from './igcard.js'; import * as pbk from './views/planbook.js'; import * as tpls from './views/templates.js'; import * as rsl from './views/results.js'; import * as fav from './views/favs.js'; import * as ftl from './views/ftools.js'; import * as reports from './views/reports.js'; import * as plans from './views/plans.js'; import * as community from './views/community.js'; import * as training from './views/training.js'; import * as admin from './views/admin.js'; import * as honorV from './views/honor.js'; import * as ini from './views/initiatives.js'; import * as sc from './views/screen.js'; import * as gf from './views/gifts.js'; import * as qt from './views/quotes.js'; import * as bank from './views/bank.js'; import * as ct from './views/contribs.js'; import * as bul from './views/bulletins.js'; import * as quiz from './views/quiz.js'; import * as achieve from './views/achieve.js'; import * as goals from './views/goals.js'; import { startReminders, liveCard } from './remind.js'; import * as app from './app.js'; import * as meet from './views/meetings.js'; import * as grp from './views/groups.js'; import * as live from './views/live.js'; import * as qr from './views/qrsign.js'; import * as needs from './views/needs.js';

const V = { ...courses.views, ...ftl.views, ...fav.views, ...rsl.views, ...pbk.views, ...tpls.views, ...home.views, ...tools.views, ...cvV.views, ...reports.views, ...plans.views, ...community.views, ...training.views, ...admin.views, ...honorV.views, ...ini.views, ...bul.views, ...ct.views, ...bank.views, ...qt.views, ...gf.views, ...sc.views, ...goals.views, ...meet.views, ...live.views, ...needs.views };
const A = { navG: e => { const g = e.closest('.ng'); if (g.classList.contains('open')) { g.classList.remove('open'); e.setAttribute('aria-expanded', 'false'); } else navOpen(g.dataset.g); }, ...tools.acts, ...stampM.acts, ...courses.acts, ...cvV.acts, ...swotig.acts, ...pres.acts, ...igc.acts, ...pbk.acts, ...tpls.acts, ...fav.acts, ...ftl.acts, openFile: e => openFile(e.dataset.id), exp: e => { if (barred(e.dataset.x) || !A[e.dataset.x]) return; exportAs(e.dataset.f); return A[e.dataset.x](e); }, expLogo: e => { setLogo(e.getAttribute('aria-pressed') !== 'true'); document.querySelectorAll('[data-act="expLogo"]').forEach(b => b.setAttribute('aria-pressed', String(e.getAttribute('aria-pressed') !== 'true'))); }, ...app.acts, ...home.acts, ...reports.acts, ...plans.acts, ...community.acts, ...training.acts, ...admin.acts, ...honorV.acts, ...achieve.acts, ...ini.acts, ...quiz.acts, ...bul.acts, ...ct.acts, ...bank.acts, ...qt.acts, ...gf.acts, ...sc.acts, ...goals.acts, ...needs.acts, ...meet.acts, ...grp.acts, ...live.acts };
const pend = () => all('proposals').concat(all('programs')).filter(p => p.status === (can('principal') ? 'submitted' : 'forwarded')).length;
const NAV = {
  courses: ['الدورات والورش التزامنية', 'award'], templates: ['القوالب', 'docs'], export: ['تصدير الخطة', 'book'], results: ['تحليل النتائج', 'chart'], favs: ['المفضلة', 'star'], ftools: ['الملحقات', 'file'], needs: ['الاحتياج التدريبي', 'target'], tools: ['أدوات الدعم', 'compass'], cv: ['السيرة الذاتية', 'award'], home: ['لوحة التحكم', 'home'], reports: ['تقارير التقويم', 'chart'], swot: ['تحليل سوات', 'grid'], 'build-improve': ['إعداد خطة التحسين', 'edit'], 'build-support': ['إعداد خطة الدعم', 'support'],
  journey: ['رحلتي', 'trend'], honor: ['لوحة التميز', 'star'], initiatives: ['مبادرات المدرسة', 'bulb'], plans: ['استعراض الخطط', 'plan'], proposals: ['مقترحات المعلمات', 'edit'], training: ['التدريب غير المتزامن', 'play'], communities: ['مجتمعات التعلم المهنية', 'chat'], contribs: ['سجل المساهمات', 'layers'], bank: ['بنك الإجراءات', 'star'], quotes: ['العبارة الملهمة', 'bulb'], gifts: ['هديتي', 'gift'], screen: ['شاشة العرض', 'tv'], bulletins: ['المكتبة والمواقع الإثرائية', 'docs'], links: ['المواقع الإثرائية', 'link'], calendar: ['التقويم الدراسي', 'cal'], ext: ['التقويم الخارجي', 'shield'], selfev: ['التقويم الذاتي', 'eye'], nafsev: ['نتائج نافس', 'award'], prio: ['أولويات التحسين', 'target'], 'pl-improve': ['خطة التحسين', 'trend'], 'pl-op': ['الخطة التشغيلية', 'cal'], 'pl-support': ['خطة الدعم', 'support'], meetings: ['اجتماعاتي', 'users'], live: ['البث المباشر', 'play'], goals: ['أهدافي', 'target'], members: ['الأعضاء والتواصل', 'users'], prefs: ['الحساب والتفضيلات', 'gear'],
};
// اسم قسم مهام مشرفة الدعم في القائمة (يُغيَّر من هنا)
const TASKS = 'أداء مهامي';
const MENU = {
  supervisor: [['المتابعة', 'home', 'reports', 'results', 'screen', 'swot', 'contribs'], ['الخطط والمبادرات', 'plans', 'initiatives', 'build-improve', 'build-support', 'bank', 'proposals'], ['التطوير المهني', 'training', 'courses', 'needs', 'bulletins', 'communities'], [TASKS, 'goals', 'tools', 'meetings', 'live'], ['التنظيم', 'favs', 'ftools', 'calendar', 'members', 'templates', 'export', 'honor', 'quotes', 'gifts', 'prefs', 'cv']],
  principal: [['متابعة الأداء', 'home', 'reports', 'results', 'screen', 'prio', 'swot', 'contribs'], ['الخطط والمبادرات', 'plans', 'initiatives', 'build-improve', 'bank', 'proposals', 'tools'], ['التطوير المهني', 'training', 'courses', 'needs', 'bulletins', 'communities'], ['التنظيم', 'favs', 'ftools', 'meetings', 'live', 'calendar', 'templates', 'export', 'honor', 'quotes', 'gifts', 'prefs', 'cv']],
  teacher: [['الرئيسية', 'home'], ['تطوري المهني', 'training', 'courses', 'needs', 'bulletins', 'communities'], ['الخطط والمبادرات', 'plans', 'initiatives', 'proposals'], ['مشاركتي في التحسين', 'results', 'contribs', 'swot', 'reports', 'prio'], ['إنجازي وتقديري', 'journey', 'honor'], ['التنظيم', 'favs', 'ftools', 'meetings', 'live', 'calendar', 'quotes', 'gifts', 'prefs', 'cv']],
  observer: [['المتابعة', 'home', 'screen', 'results', 'tools', 'goals', 'meetings', 'live'], ['التقويم المدرسي', 'ext', 'selfev', 'nafsev', 'swot', 'prio'], ['الخطط والمبادرات', 'export', 'pl-improve', 'pl-op', 'pl-support', 'initiatives', 'bank', 'contribs'], ['التطوير المهني', 'training', 'courses', 'needs', 'bulletins', 'communities'], ['التنظيم', 'calendar', 'ftools', 'favs', 'templates', 'honor', 'quotes', 'gifts', 'prefs', 'cv']],
};
// مشرف التنفيذ يشاهد فقط: تُزال من الشاشة كل أداة ليست للتصفح، والخادم يرفض الكتابة أصلًا
const VIEW = new Set(['menu', 'csOpen', 'csView', 'stPng', 'rsOpen', 'asRole', 'navG', 'bookView', 'plNotes', 'honorPer', 'quoteMine', 'quoteNew', 'quoteEdit', 'quoteDel', 'favT', 'goalYear', 'goalPdf', 'goalReport', 'bankA', 'bankK', 'bankQ', 'ndOpen', 'ndTab', 'ndReload', 'tplMt', 'planTpl', 'swotTpl', 'repTpl', 'goalSheet', 'rosTpl', 'lvPast', 'goScreen', 'tlLay', 'cvVm', 'tlSign', 'scSrc', 'scSt', 'scG', 'scA', 'repOpen', 'repSort', 'repFilter', 'repPdf', 'repCsv', 'repCompare', 'cmpBack', 'cmpF', 'cmpPdf', 'swArea', 'swTab', 'swotPdf', 'bookOpen', 'ftGo', 'ftSig', 'ftSigDel', 'mtOpen', 'mtBack', 'mtF', 'mtNew', 'mtEdit', 'mtDel', 'mtExpect', 'mtStart', 'cvIg', 'cvIgClose', 'cvIgDark', 'cvIgFull', 'cvIgPdf', 'cvDir', 'cvF', 'cvStat', 'cvClear', 'cvProf', 'cvDirPdf', 'cvWho', 'swIg', 'swShow', 'bookOpen', 'scPrio', 'scPrioPlay', 'scAll', 'planShow', 'mtShow', 'mtIg', 'gcClose', 'gcPg', 'gcShow', 'gcFull', 'gcDark', 'gcPdf', 'igPg', 'pvNext', 'pvPrev', 'pvClose', 'pvAuto', 'pvDark', 'pvFull', 'igClose', 'igFull', 'igDark', 'igPdf', 'cvEdit', 'cvSkills', 'cvAdd', 'cvMany', 'cvItemEdit', 'cvItemDel', 'cvPdf', 'tlKind', 'tlOpen', 'tlBack', 'tlNotes', 'tlPdf', 'appFab', 'appFabHide', 'exp', 'expLogo', 'pNotify', 'appInstall', 'appNotify', 'appHide', 'goPrefs', 'sound', 'theme', 'logout', 'asRole', 'openFile', 'achRefresh', 'plType', 'openPlan', 'planPdf', 'planPrint', 'iniOpen', 'iniBack', 'iniF', 'openProgram', 'pickVid', 'openCommunity', 'postKind', 'toggleCom', 'calMove', 'calToday', 'calDay', 'pSound', 'pMotion', 'pTheme', 'meEdit', 'mePass', 'bulKind', 'bulOpen', 'bulPdf', 'ctRole', 'ctInd', 'ctSt', 'ctPdf', 'giftName', 'giftTheme', 'giftSize', 'giftMonth', 'giftPdf', 'giftPrint', 'giftPack', 'giftWrite', 'giftFPdf', 'giftFPrint', 'giftFClear', 'giftShow', 'giftCol', 'giftColC', 'giftEvAdd', 'giftEvDel', 'giftKCol', 'giftKReset', 'giftCalOpen', 'goGift', 'calPop']);
// لمعتان على أيقونة التقويم مرة واحدة كلما فُتحت المنصة
let CPSHINE = 0; // 0 لم تبدأ، 1 تعمل، 2 انتهت
const barred = a => can('observer') && !VIEW.has(a);
const LABEL = { teacher: { home: 'صفحتي', proposals: 'مقترحاتي', meetings: 'الاجتماعات' }, principal: { proposals: 'مراجعة المقترحات', home: 'لوحة المدرسة', meetings: 'الاجتماعات' }, observer: { home: 'منجزات المنصة', goals: 'أهداف مشرفة الدعم', export: 'استعراض الخطة', ftools: 'أدوات PDF', meetings: 'الاجتماعات', swot: 'تحليل سوات' } };
// القائمة الجانبية المطوية: لكل قسم عنوان بأيقونة يفتح صفحاته ويطويها، ويفتح قسم الصفحة الحالية تلقائيًا ويُطوى الباقي
const GI = { 'المتابعة': 'chart', 'متابعة الأداء': 'chart', 'التخطيط': 'plan', 'الخطط والمقترحات': 'plan', 'الخطط والمبادرات': 'plan', 'الخطط': 'plan', 'التقويم المدرسي': 'shield', 'التطوير المهني': 'school', 'تطوري المهني': 'school', 'أداء مهامي': 'target', 'التنظيم': 'cal', 'الرئيسية': 'home', 'مشاركتي في التحسين': 'bulb', 'إنجازي وتقديري': 'award' };
const navOpen = i => $$('#side .ng').forEach(g => { const on = g.dataset.g === String(i); g.classList.toggle('open', on); g.querySelector('.nh').setAttribute('aria-expanded', String(on)); });
const navFor = r => { const g = $(`#side .ng a[data-r="${r}"]`)?.closest('.ng'); if (g && !g.classList.contains('open')) navOpen(g.dataset.g); };
// صفحات تفتح من داخل صفحة أخرى في القائمة: المواقع الإثرائية تبويب داخل «المكتبة والمواقع الإثرائية»
const ALIAS = { links: 'bulletins' };
const allowed = r => MENU[S.me.role].some(g => g.slice(1).includes(r)) || (ALIAS[r] && !can('observer') && allowed(ALIAS[r]));
const route = () => { const r = location.hash.slice(1); return S.me && allowed(r) ? r : 'home'; };
const label = r => LABEL[S.me.role]?.[r] || NAV[r][0];
const notes = () => all('notifications').filter(n => n.to === S.me.id || n.to === 'role:' + S.me.role).sort((a, b) => (b.created || '').localeCompare(a.created || ''));
const seenKey = () => 'sanad-seen-' + S.me.id;
const seen = () => { const l = (() => { try { return localStorage.getItem(seenKey()) || ''; } catch { return ''; } })(); const s = S.me.seen_at || ''; return l > s ? l : s; };

function shell() {
  if (!CPSHINE) { CPSHINE = 1; setTimeout(() => { CPSHINE = 2; $('.cpbtn')?.classList.remove('shine'); }, 8000); }
  const me = S.me, pv = S.mode === 'preview' && !S.real;
  put($('#root'), h`<div id="app" class="${me.role}"><aside id="side" aria-label="القائمة الرئيسية"><div class="sb">${LOGO}<div><b>سَنَد</b><small>للدعم المدرسي</small></div></div>${allowed('cv') ? h`<a class="cvc" href="#cv" data-r="cv" aria-label="السيرة الذاتية"><span class="cvca">${cvV.avatar()}</span><span><b>السيرة الذاتية</b><small>CV</small></span></a>` : ''}<nav>${MENU[me.role].map(([t, ...rs], i) => h`<div class="ng" data-g="${i}"><button class="nh" data-act="navG" data-id="${i}" aria-expanded="false"><span class="ib">${ic(GI[t] || 'grid')}</span><b>${t}</b><span class="chev" aria-hidden="true"></span></button><div class="nl"><div>${rs.filter(r => r !== 'cv').map(r => h`<a href="#${r}" data-r="${r}"><span class="ib">${ic(NAV[r][1])}</span>${label(r)}<span class="bdg" data-b="${r}" hidden></span></a>`)}</div></div></div>`)}</nav><div class="cr">${school().name ? h`${school().name}<br>` : ''}<span class="crd">تصميم وتطوير: <b>أ. منال محمود النمري</b></span><small>© ${new Date().getFullYear()} جميع الحقوق محفوظة</small></div></aside>
  <div><div id="top"><button class="icb burger" data-act="menu" aria-label="فتح القائمة">${ic('menu')}</button>${me.role === 'observer' ? '' : h`<button class="find" data-act="find">${ic('search')}ابحثي في المنصة</button>`}<span class="sp"></span><button class="icb cpbtn ${CPSHINE < 2 ? 'shine' : ''}" data-act="calPop" aria-label="التقويم الهجري والميلادي" title="التقويم">${ic('cal')}</button>${can('supervisor', 'principal') ? h`<button class="icb scbtn" data-act="goScreen" aria-label="شاشة العرض" title="شاشة العرض">${ic('chart')}</button>` : ''}<button class="icb gbtn" data-act="goGift" aria-label="هديتي" title="هديتي">${ic('gift')}</button><button class="icb" data-act="sound" aria-label="كتم الأصوات أو تشغيلها">${ic(pref.sound ? 'sound' : 'mute')}</button><button class="icb" data-act="theme" aria-label="تبديل الوضع الفاتح والداكن">${ic(isDark() ? 'sun' : 'moon')}</button>${me.role === 'observer' ? '' : h`<button class="icb" data-act="bell" aria-label="الإشعارات" aria-expanded="false">${ic('bell')}<span class="bdg" id="nb" hidden></span></button>`}${S.real === 'supervisor' ? h`<div class="rsw"><button class="rsb" data-act="rsOpen" aria-expanded="false" aria-haspopup="true">${ic('eye')}<span>المشاهدة كـ: <b>${{ supervisor: 'المشرفة', principal: 'المديرة', teacher: 'المعلمة', observer: 'مشرف التنفيذ' }[me.role]}</b></span><span class="chev" aria-hidden="true"></span></button><div class="rsm" role="menu" hidden><small>${me.role === 'supervisor' ? 'شاهدي المنصة كما تظهر لكل دور' : 'للاطلاع فقط، ولا يُحفظ أي تعديل'}</small>${[...Object.keys(ROLE), 'observer'].map(r => h`<button role="menuitemradio" data-act="asRole" data-id="${r}" aria-checked="${String(r === me.role)}">${{ supervisor: 'المشرفة', principal: 'المديرة', teacher: 'المعلمة', observer: 'مشرف التنفيذ' }[r]}${r === 'supervisor' ? ' (حسابك)' : ''}</button>`)}</div></div>` : ''}<div class="mewr"><button class="me" data-act="goPrefs" aria-label="حسابي"><span class="av ${me.role}">${(me.first || me.name || '؟')[0]}</span><span><b>${me.name}</b><small>${ROLES[me.role]}</small></span></button><button class="lo" data-act="logout" aria-label="تسجيل الخروج">${ic('out')}<span>خروج</span></button></div></div>
  ${pv ? h`<div class="pv"><b>${S.real ? 'المشاهدة بعين كل دور' : 'نسخة معاينة'}</b><span>${S.real ? (me.role === 'supervisor' ? 'شاهدي المنصة كما تظهر لكل دور، ببيانات مدرستك:' : 'للاطلاع فقط، ولا يُحفظ أي تعديل. ارجعي إلى «المشرفة» للعمل:') : 'جرّبي المنصة بعيون كل دور:'}</span><span class="seg">${[...Object.keys(ROLE), 'observer'].map(r => h`<button data-act="asRole" data-id="${r}" aria-pressed="${String(r === me.role)}">${{ supervisor: 'المشرفة', principal: 'المديرة', teacher: 'المعلمة', observer: 'التنفيذ' }[r]}</button>`)}</span></div>` : ''}
  <main id="view" tabindex="-1"></main></div></div>`);
  render(true);
}
let cur = '', dirty = false;
export function render(nav) {
  if (!S.me || !$('#view')) return; const r = route(), v = $('#view'), moved = nav || r !== cur;
  if (!moved && (modalOpen() || V[r].lock?.() || (v.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)))) { dirty = true; badges(); return; }
  dirty = false; const old = cur; cur = r; if (moved && old) V[old]?.leave?.(); const y = scrollY;
  const f = document.activeElement?.closest?.('[data-act]'), fk = f && v.contains(f) && [f.dataset.act, f.dataset.id, f.dataset.v];
  try { put(v, r === 'home' ? h`${liveCard()}${app.appCard()}${V[r].html()}` : V[r].html()); } catch (e) { console.error(e); put(v, h`<div class="err">تعذر عرض هذه الصفحة. أعيدي التحميل، وإن تكرر الأمر فأخبري مشرفة الدعم.</div>`); }
  v.classList.toggle('enter', !!moved); if (moved) { scrollTo(0, 0); setTimeout(() => v.classList.remove('enter'), 900); animate(v); document.title = `${label(r)} | سَنَد`; } else { scrollTo(0, y); if (fk) $$('[data-act]', v).find(b => b.dataset.act === fk[0] && b.dataset.id === fk[1] && b.dataset.v === fk[2])?.focus({ preventScroll: true }); }
  if (can('observer')) $$('[data-act],[data-ch],[data-sub]', v).forEach(b => { if (barred(b.dataset.act || b.dataset.ch || b.dataset.sub)) b.remove(); });
  V[r].ready?.(v); $$('#side a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === (ALIAS[r] || r))); navFor(ALIAS[r] || r); $('#side').classList.remove('open'); badges();
  $$('table.stack', v).forEach(t => { const hs = [...t.tHead.rows[0].cells].map(c => c.textContent.trim()); for (const tr of t.tBodies[0].rows) [...tr.cells].forEach((c, i) => { c.dataset.l = hs[i] || ''; }); });
}
function badges() {
  const set = (r, n) => { const b = $(`[data-b="${r}"]`); if (b) { b.hidden = !n; b.textContent = n; } };
  if (can('supervisor', 'principal')) set('proposals', pend()); if (can('teacher')) set('proposals', all('proposals').filter(p => p.owner === S.me.id && p.status === 'returned').length);
  set('members', can('supervisor') ? all('profiles').filter(p => p.role === 'pending').length : 0); set('meetings', can('teacher', 'principal') ? meet.meetBadge() : 0); set('needs', needs.needsBadge()); set('courses', courses.coursesBadge());
  const s = seen(), n = notes().filter(x => (x.created || '') > s).length, b = $('#nb'); if (b) { b.hidden = !n; b.textContent = n; }
}
Object.assign(A, {
  rerender: () => render(),
  menu: () => { $('#side').classList.add('open'); $('#side a')?.focus(); },
  goGift: () => { location.hash = 'gifts'; },
  goPrefs: () => { location.hash = 'prefs'; },
  sound: e => { setPref('sound', !pref.sound); put(e, ic(pref.sound ? 'sound' : 'mute')); sound(); },
  theme: e => { setPref('theme', isDark() ? 'light' : 'dark'); put(e, ic(isDark() ? 'sun' : 'moon')); },
  logout: async () => { await api.signOut(); cur = ''; history.replaceState(null, '', location.pathname + location.search); gate(start); },
  rsOpen: e => { const m = e.nextElementSibling, o = m.hidden; m.hidden = !o; e.setAttribute('aria-expanded', String(o)); if (o) setTimeout(() => document.addEventListener('click', function f(ev) { if (!ev.target.closest('.rsw')) { m.hidden = true; e.setAttribute('aria-expanded', 'false'); } document.removeEventListener('click', f); }), 0); },
  asRole: async e => { const r = e.dataset.id; if (S.real) { if (!ROLES[r]) return; S.me = { ...S.me, role: r }; sound('enter'); cur = ''; location.hash = ''; shell(); toast(r === S.real ? 'رجعتِ إلى حسابك: مشرفة الدعم' : `تشاهدين المنصة بعين «${ROLES[r]}». للاطلاع فقط`); return; } await api.enter(r); sound('enter'); cur = ''; shell(); honorV.welcome(true); },
  bell: e => {
    const p = $('.pop'); if (p) { p.remove(); e.setAttribute('aria-expanded', 'false'); return; } const s = seen(), L = notes().slice(0, 30), d = document.createElement('div'); d.className = 'pop';
    put(d, L.length ? L.map(n => h`<a href="#${n.route}" class="${(n.created || '') > s ? 'new' : ''}">${n.text}<small>${ago(n.created)}</small></a>`) : h`<div class="empty">${ic('bell')}<h3>لا إشعارات بعد</h3><p>تصلك هنا مستجدات المقترحات والخطط والتدريب.</p></div>`);
    $('#top').append(d); e.setAttribute('aria-expanded', 'true'); const now = new Date().toISOString(); try { localStorage.setItem(seenKey(), now); } catch { /* اختياري */ } S.me.seen_at = now; if (S.mode === 'hosted') api.profile(S.me.id, { seen_at: now }).catch(() => {}); badges();
  },
  find: () => {
    const m = modal('البحث في المنصة', h`<input id="q" type="search" placeholder="اكتبي كلمة: القراءة، الرخصة، نافس…" aria-label="كلمة البحث"><div id="qr" class="list" style="margin-top:14px"></div>`, { wide: true });
    const ix = [...all('reports').flatMap(r => r.rows.map(x => [x.text, `${r.title}، ${x.score}%`, 'reports', 'chart'])), ...all('swot').map(x => [x.text, 'تحليل سوات', 'swot', 'grid']), ...all('plans').flatMap(p => [[p.title, 'خطة', 'plans', 'docs'], ...(p.items || []).map(i => [i.action, p.title, 'plans', 'docs'])]), ...all('proposals').map(x => [x.title + ' ' + (x.details || ''), 'مقترح', 'proposals', 'bulb']), ...all('programs').map(x => [x.title + ' ' + (x.desc || ''), 'برنامج تدريبي', 'training', 'play']), ...all('posts').map(x => [x.text, 'مناقشة: ' + (get('communities', x.community)?.name || ''), 'communities', 'chat']), ...all('initiatives').map(x => [x.title + ' ' + x.goal, 'مبادرة', 'initiatives', 'bulb']), ...all('contribs').map(x => [x.title + ' ' + x.text, 'سجل المساهمات', 'contribs', 'layers']), ...all('bulletins').map(x => [x.title + ' ' + (x.text || ''), 'المكتبة الإثرائية', 'bulletins', 'docs']), ...all('links').map(x => [x.title + ' ' + (x.desc || ''), 'موقع إثرائي', 'links', 'link']), ...all('events').map(x => [x.title, 'التقويم الدراسي', 'calendar', 'cal']), ...all('meetings').map(x => [x.title + ' ' + (x.goals || []).join(' ') + ' ' + (x.axes || []).join(' '), 'الاجتماعات', 'meetings', 'users']), ...all('goals').filter(x => x.kind === 'goal' && x.owner === S.me.id).map(x => [x.text, 'أهدافي', 'goals', 'target'])];
    const nz = s => (s || '').replace(/[\u064b-\u0652]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase();
    const go = () => { const q = nz($('#q').value.trim()); const R = q.length < 2 ? [] : ix.filter(x => q.split(/\s+/).every(w => nz(x[0]).includes(w))).slice(0, 40); put($('#qr'), q.length < 2 ? '' : R.length ? R.map(x => h`<a class="filec" href="#${x[2]}">${ic(x[3])}<span><b>${x[0]}</b><small>${x[1]}</small></span></a>`) : h`<p class="mut">لا نتائج لهذه الكلمة. جرّبي كلمة أقصر.</p>`); };
    $('#q').oninput = go; m.el.addEventListener('click', e => { if (e.target.closest('a')) m.close(); });
  },
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!e.target.closest('.pop,[data-act=bell]')) $('.pop')?.remove(); if (innerWidth <= 1080 && !e.target.closest('#side,[data-act=menu]')) $('#side')?.classList.remove('open');
  if (b || e.target.closest('a,.btn,.icb,.pk')) sound(); if (e.target.closest('.pop a')) $('.pop')?.remove();
  if (!b || b.disabled || !A[b.dataset.act] || barred(b.dataset.act)) return; try { await A[b.dataset.act](b, e); } catch (x) { fail(x); }
});
document.addEventListener('change', async e => { const b = e.target.closest('[data-ch]'); if (b && A[b.dataset.ch] && !barred(b.dataset.ch)) try { await A[b.dataset.ch](b, e); } catch (x) { fail(x); } });
document.addEventListener('submit', async e => { const b = e.target.closest('[data-sub]'); if (!b) return; e.preventDefault(); if (barred(b.dataset.sub)) return; sound(); const s = $('[type=submit]', b); if (s) s.disabled = true; try { await A[b.dataset.sub](b); } catch (x) { fail(x); } finally { if (s) s.disabled = false; } });
document.addEventListener('focusout', () => setTimeout(() => { if (dirty && !modalOpen()) render(); }, 250));
const tip = $('#tip');
document.addEventListener('pointermove', e => { const t = e.target.closest?.('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.hidden = false; tip.textContent = t.dataset.tip; tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, e.clientX - tip.offsetWidth / 2)) + 'px'; tip.style.top = Math.max(8, e.clientY - tip.offsetHeight - 14) + 'px'; });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (!t || !t.matches(':focus-visible')) return; const r = t.getBoundingClientRect(); tip.hidden = false; tip.textContent = t.dataset.tip; tip.style.left = Math.max(8, r.left) + 'px'; tip.style.top = Math.max(8, r.top - tip.offsetHeight - 6) + 'px'; });
addEventListener('hashchange', () => { if (/^#(tv|sign)=/.test(location.hash)) return location.reload(); if (S.me && $('#view')) { render(); $('#view').focus({ preventScroll: true }); } });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'k' && $('#view') && !can('observer') && !modalOpen()) { e.preventDefault(); A.find(); } });
let hi = greet(); setInterval(() => { if (greet() !== hi) { hi = greet(); render(); } }, 60000); // تتبدل التحية عند دخول المساء والصفحة مفتوحة
onChange(() => { render(); if (S.me && $('#view')) honorV.checkStage(); });
function start() { cur = ''; shell(); honorV.checkStage(); honorV.welcome(true); }
addEventListener('sanad:render', () => render()); // تطلبه الصفحات بعد تغيير حالة العرض
startReminders(); app.startApp();
applyPrefs();
(async () => {
  try {
    const sg = /^#sign=(\w{20,})$/.exec(location.hash); if (sg && bootTv()) return qr.signPage(sg[1]);
    const tvt = /^#tv=(\w{20,})(?:&g=([^&]+))?$/.exec(location.hash); if (tvt && bootTv()) return sc.tv(tvt[1], decodeURIComponent(tvt[2] || ''));
    const me = await boot();
    if (S.mode === 'setup' || S.mode === 'closed') return closed(S.mode);
    api.onRecovery(() => recovery(start));
    if (S.mode === 'hosted' && /type=recovery/.test(location.hash + location.search)) return recovery(start);
    if (me) { if (['pending', 'disabled'].includes(me.role)) return waiting(me); cur = ''; shell(); honorV.checkStage(); return honorV.welcome(); } gate(start);
  } catch (e) { console.error(e); gate(start); fail(e); }
})();
// صفحة مفتوحة منذ ما قبل التحديث: تنبيه بزر واحد، ولا تُعاد الصفحة تلقائيًا حتى لا يضيع ما يُكتب
const VER = document.querySelector('script[type=module][src*="?v="]')?.src.split('?v=')[1];
let asked = 0;
async function fresh() {
  if (!VER || $('#upd') || document.hidden || Date.now() - asked < 60000) return; asked = Date.now();
  try { const v = /main\.js\?v=(\w+)/.exec(await (await fetch('./?t=' + asked, { cache: 'no-store' })).text())?.[1]; if (!v || v === VER) return; } catch { return; }
  const d = document.createElement('div'); d.id = 'upd'; d.setAttribute('role', 'status'); put(d, h`<span><b>نزل تحديث جديد للمنصة</b><small>احفظي ما تعملين عليه ثم اضغطي تحديث</small></span><button class="btn gold mini">تحديث الآن</button>`); document.body.append(d);
  $('button', d).onclick = () => { location.replace(location.pathname + '?n=' + Date.now() + location.hash); };
}
setInterval(fresh, 180000); addEventListener('focus', fresh); document.addEventListener('visibilitychange', fresh);
