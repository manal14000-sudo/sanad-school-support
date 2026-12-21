// تحويل المنصة إلى تطبيق على الجوال والكمبيوتر، وتفعيل تنبيهات الجهاز
// أندرويد وكروم وإيدج: زر تثبيت بضغطة. آيفون وآيباد: خطوات «إضافة إلى الشاشة الرئيسية» لأن سفاري لا يسمح بالتثبيت الآلي.
// التنبيهات تصل والمنصة مفتوحة أو تعمل في الخلفية، وتمر عبر عامل الخدمة لأن جوالات أندرويد لا تعرض التنبيه من الصفحة مباشرة.
import { h, ic, toast } from './ui.js';
import { all, S, onChange } from './store.js';

let bip = null, reg = null;
const KEY = 'sanad-app-card';
const local = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch { return ''; } };
export const standalone = () => !!(globalThis.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true);
export const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const canNotify = () => 'Notification' in globalThis && typeof Notification === 'function';
export const notifyState = () => canNotify() ? Notification.permission : 'unsupported';
export async function askNotify() { if (!canNotify()) return 'unsupported'; try { return await Notification.requestPermission(); } catch { return Notification.permission; } }
const rerender = () => dispatchEvent(new Event('sanad:render'));

/** يعرض تنبيه الجهاز: عبر عامل الخدمة إن وُجد، وإلا من الصفحة */
export async function notifyNow(title, body, { tag = '', route = '' } = {}) {
  if (notifyState() !== 'granted') return false;
  const o = { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: tag || undefined, lang: 'ar', dir: 'rtl', data: { route } };
  try { const r = reg || await navigator.serviceWorker?.getRegistration?.(); if (r?.showNotification) { await r.showNotification(title, o); return true; } } catch { /* ننتقل للطريقة الثانية */ }
  try { new Notification(title, o); return true; } catch { return false; }
}

export function startApp() {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); bip = e; rerender(); });
  addEventListener('appinstalled', () => { bip = null; toast('ثُبّت تطبيق سَنَد على جهازك'); rerender(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then(r => { reg = r; }).catch(() => {});
  navigator.serviceWorker?.addEventListener?.('message', e => { if (e.data?.route) location.hash = e.data.route; });
  // إشعارات المنصة الجديدة تظهر تنبيهًا على الجهاز إن كانت الصفحة في الخلفية
  // الجديد فقط: ما وصل بعد فتح المنصة ولم يظهر من قبل
  const seen = new Set(), t0 = Date.now() - 5000;
  onChange(() => {
    if (!S.me) return;
    const fresh = all('notifications').filter(n => (n.to === S.me.id || n.to === 'role:' + S.me.role) && !seen.has(n.id) && Date.parse(n.created || 0) > t0);
    fresh.forEach(n => seen.add(n.id));
    if (document.visibilityState === 'hidden') fresh.slice(0, 3).forEach(n => notifyNow('سَنَد', n.text, { tag: 'n' + n.id, route: n.route }));
  });
}

/** بطاقة الصفحة الرئيسية: تثبيت التطبيق وتفعيل التنبيهات، وتختفي متى اكتمل الاثنان أو أُخفيت */
export function appCard(inPrefs = false) {
  const sa = standalone(), ios = isIos(), st = notifyState(), canInstall = !!bip && !sa, needIos = ios && !sa, needNotify = st === 'default';
  if (inPrefs && !canInstall && !needIos && !needNotify) return h`<section class="card"><header>${ic('phone')}<h2>التطبيق والتنبيهات على هذا الجهاز</h2></header><p class="okm">${sa ? 'سَنَد مثبت تطبيقًا على هذا الجهاز. ' : ''}${st === 'granted' ? 'تنبيهات الجهاز مفعّلة.' : st === 'denied' ? 'التنبيهات محظورة لهذا الموقع في المتصفح، ويمكن السماح بها من إعداداته.' : 'هذا المتصفح لا يدعم تنبيهات الجهاز.'}</p></section>`;
  if (!inPrefs && (local(KEY) === 'x' || (!canInstall && !needIos && !needNotify))) return '';
  return h`<section class="card appc"><span class="aci">${ic('phone')}</span><div class="act"><b>حوّلي المنصة إلى تطبيق، وفعّلي التنبيهات</b><small class="mut">تفتح سَنَد من أيقونة على شاشة جوالك أو جهازك مثل أي تطبيق، وتصلك تنبيهات المواعيد والإشعارات الجديدة وهي مفتوحة أو تعمل في الخلفية.</small>
    ${needIos ? h`<ol class="ios"><li>افتحي المنصة من متصفح <b>Safari</b>.</li><li>اضغطي زر المشاركة ${ic('share')} أسفل الشاشة.</li><li>اختاري <b>«إضافة إلى الشاشة الرئيسية»</b> ثم «إضافة».</li><li>افتحي سَنَد من الأيقونة الجديدة، وفعّلي التنبيهات من هنا.</li></ol>` : ''}
    ${st === 'denied' ? h`<small class="bad">التنبيهات محظورة لهذا الموقع في المتصفح. اسمحي بها من إعدادات المتصفح ثم أعيدي فتح المنصة.</small>` : ''}</div>
    <div class="acb">${canInstall ? h`<button class="btn gold" data-act="appInstall">${ic('down')}تثبيت التطبيق</button>` : ''}${needNotify ? h`<button class="btn ${canInstall ? 'ghost' : 'gold'}" data-act="appNotify">${ic('bell')}تفعيل التنبيهات</button>` : ''}</div>
    ${inPrefs ? '' : h`<button class="icb acx" data-act="appHide" aria-label="إخفاء البطاقة">${ic('x')}</button>`}</section>`;
}

export const acts = {
  appInstall: async () => { if (!bip) return toast('افتحي قائمة المتصفح واختاري «تثبيت التطبيق»'); const e = bip; bip = null; await e.prompt(); const c = await e.userChoice.catch(() => ({})); if (c.outcome !== 'accepted') bip = e; rerender(); },
  appNotify: async () => { const r = await askNotify(); if (r === 'granted') { toast('فُعّلت التنبيهات على هذا الجهاز', 'ok'); notifyNow('سَنَد', 'هكذا تصلك التنبيهات من المنصة', { tag: 'test' }); } else if (r === 'denied') toast('رفض المتصفح التنبيهات. يمكن السماح بها من إعداداته.', 'bad'); else if (r === 'unsupported') toast(isIos() ? 'ثبّتي المنصة على الشاشة الرئيسية أولًا، ثم فعّلي التنبيهات من الأيقونة.' : 'هذا المتصفح لا يدعم التنبيهات', 'bad'); rerender(); },
  appHide: () => { local(KEY, 'x'); toast('أُخفيت البطاقة. تجدين التثبيت والتنبيهات في «تفضيلاتي».'); rerender(); }
};
