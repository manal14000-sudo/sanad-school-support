// توقيع الحضور برمز QR: تعرض المشرفة الرمز، فتمسحه الحاضرة بجوالها وتكتب اسمها وتوقّع دون دخول المنصة،
// ويظهر توقيعها في بيان الحضور عند المشرفة تلقائيًا. الرمز لا يعمل إلا والتوقيع على الاجتماع مفتوح.
import { h, raw, ic, $, put, LOGO, toast, fmt, wd, signPad, modal, lib, confirmBox, saveBlob } from '../ui.js';
import { api, get } from '../store.js';
import { TYPES } from './meetings.js';

const CDN = 'https://cdn.jsdelivr.net/npm/';
const KEY = 'sanad-qr-name';
const tm = t => { if (!t) return ''; const [H, M] = t.split(':').map(Number); return `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'صباحًا' : 'مساءً'}`; };
const when = m => [m.from && `من ${tm(m.from)}`, m.to && `إلى ${tm(m.to)}`].filter(Boolean).join(' ');
const tyName = k => (TYPES[k] || TYPES.other)[0];
export const qrUrl = t => `${location.origin}${location.pathname}#sign=${t}`;
export const qrSvg = async text => { const Q = await lib(CDN + 'qrcode-generator@1.4.4/qrcode.js', 'qrcode'), c = Q(0, 'M'); c.addData(text); c.make(); return c.createSvgTag({ cellSize: 8, margin: 3, scalable: true }); };
const local = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); } catch { return ''; } };

/** نافذة الرمز عند المشرفة: تفتح التوقيع إن كان مغلقًا، وتعرض الرمز وعدد من وقّعن ويتحدث وحده */
export async function qrBox(m, count) {
  if (!m.open) {
    if (!await confirmBox('فتح التوقيع وعرض الرمز', `الرمز لا يعمل إلا والتوقيع مفتوح. سيُفتح التوقيع على «${m.title}»، ويصل إشعار بذلك إلى المعلمات والمديرة.`, 'فتح التوقيع وعرض الرمز', false)) return;
    await api.patch('meetings', m.id, { open: true });
  }
  let t = await api.signLink(m.id), svg = await qrSvg(qrUrl(t));
  const b = modal('رمز توقيع الحضور', h`<div class="qrw"><div class="qrb" role="img" aria-label="رمز QR لتوقيع الحضور">${raw(svg)}</div><div class="qri"><span class="tag kk" style="--k:${(TYPES[m.type] || TYPES.other)[5]}">${tyName(m.type)}</span><b>${m.title}</b><span class="mut">${wd(m.date)} ${fmt(m.date)}</span><p class="lead">امسحي الرمز بكاميرا الجوال، ثم اكتبي اسمك ووقّعي. لا يلزم دخول المنصة.</p><p class="qrn" data-qc aria-live="polite"></p></div></div>
    <div class="acts"><button class="btn gold" type="button" data-full>${ic('tv')}ملء الشاشة</button><button class="btn ghost" type="button" data-png>${ic('down')}تنزيل الرمز صورة</button><button class="btn ghost" type="button" data-copy="${qrUrl(t)}">${ic('link')}نسخ الرابط</button><button class="btn ghost" type="button" data-new>رمز جديد</button><button class="btn ghost" type="button" data-off>${ic('lock')}إيقاف الرمز</button></div>
    <p class="mut sm">يتوقف الرمز وحده متى أغلقتِ التوقيع. «رمز جديد» يوقف الرمز السابق، فاستعمليه إن انتشر الرمز خارج القاعة.</p>`, { wide: true, onClose: () => { clearInterval(iv); if (document.fullscreenElement) document.exitFullscreen().catch(() => 0); } });
  const box = b.el.closest('.modal'), qc = $('[data-qc]', b.el);
  const tick = () => { const [n, of] = count(); put(qc, h`${ic('users')} وقّعت ${n}${of > n ? ` من ${of}` : ''}`); };
  const iv = setInterval(tick, 1500); tick();
  const fs = () => { if (!box.isConnected) return document.removeEventListener('fullscreenchange', fs); box.classList.toggle('qrfull', document.fullscreenElement === box); };
  document.addEventListener('fullscreenchange', fs);
  b.el.addEventListener('click', async e => {
    const k = e.target.closest('button'); if (!k) return;
    try {
      if (k.matches('[data-full]')) { if (document.fullscreenElement) await document.exitFullscreen(); else if (box.requestFullscreen) await box.requestFullscreen(); else box.classList.toggle('qrfull'); }
      if (k.matches('[data-png]')) {
        const img = new Image(), c = document.createElement('canvas'); c.width = c.height = 1000;
        await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 1000); x.drawImage(img, 0, 0, 1000, 1000);
        await saveBlob(`رمز حضور - ${m.title}.png`, await new Promise(r => c.toBlob(r, 'image/png')));
      }
      if (k.matches('[data-new]')) {
        if (!await confirmBox('رمز جديد', 'سيتوقف الرمز الحالي، ومن مسحته ولم توقّع بعد تحتاج أن تمسح الرمز الجديد.', 'إنشاء رمز جديد', false)) return;
        t = await api.signLink(m.id, true); svg = await qrSvg(qrUrl(t)); put($('.qrb', b.el), raw(svg)); $('[data-copy]', b.el).dataset.copy = qrUrl(t); toast('جهز الرمز الجديد');
      }
      if (k.matches('[data-off]')) { await api.signOff(m.id); toast('أُوقف الرمز، ويبقى التوقيع من حسابات المعلمات كما هو'); b.close(); }
    } catch (x) { toast(x.message, 'bad'); }
  });
}

/** صفحة الحاضرة بعد المسح: تعمل دون حساب، ولا تعرض إلا بيانات الاجتماع */
export async function signPage(token) {
  const root = $('#root'), shell = body => put(root, h`<div class="load qrp"><div class="auth">${LOGO}${body}</div></div>`);
  shell(h`<p class="mut">جارٍ فتح صفحة التوقيع…</p>`);
  let D;
  try { D = await api.signInfo(token); } catch { return shell(h`<h1>تعذر الاتصال</h1><p>تحققي من الإنترنت ثم أعيدي المحاولة.</p><button class="btn gold" type="button" onclick="location.reload()">إعادة المحاولة</button>`); }
  if (!D) return shell(h`<h1>الرمز غير صالح</h1><p class="lead">أُوقف هذا الرمز أو استُبدل. امسحي الرمز المعروض الآن في القاعة.</p>`);
  const info = h`<div class="qrh">${D.school ? h`<small class="mut">${D.school}</small>` : ''}<h1>توقيع الحضور</h1><span class="tag kk" style="--k:${(TYPES[D.type] || TYPES.other)[5]}">${tyName(D.type)}</span><b>${D.title}</b>${D.date ? h`<span class="mut">${wd(D.date)} ${fmt(D.date)}</span>` : ''}${when(D) || D.place ? h`<small class="mut">${[when(D), D.place].filter(Boolean).join('، ')}</small>` : ''}</div>`;
  if (!D.open) return shell(h`${info}<p class="lead">التوقيع على هذا الاجتماع مغلق الآن. اطلبي من المشرفة فتحه، ثم اضغطي «تحديث».</p><button class="btn gold" type="button" onclick="location.reload()">تحديث</button>`);
  const form = (msg = '') => {
    shell(h`${info}<form class="qrf" novalidate><label class="fld"><b>اسمك الثنائي أو الثلاثي</b><input name="n" autocomplete="name" maxlength="60" required value="${local(KEY)}"></label><label class="fld"><b>الصفة أو التخصص <small class="mut">(اختياري)</small></b><input name="t" maxlength="40" placeholder="مثل: معلمة رياضيات" value="${local(KEY + '-t')}"></label>${msg ? h`<p class="err" role="alert">${msg}</p>` : ''}<button class="btn gold" type="submit">${ic('edit')}التوقيع</button><p class="mut sm">بعد الضغط تظهر مساحة التوقيع، وقّعي فيها بإصبعك.</p></form>`);
    $('form', root).onsubmit = async e => {
      e.preventDefault(); const f = e.target, n = f.elements.n.value.trim().replace(/\s+/g, ' '), ti = f.elements.t.value.trim();
      if (n.length < 5 || !n.includes(' ')) return form('اكتبي اسمك الثنائي أو الثلاثي.');
      const img = await signPad(`توقيع ${n}`, `${tyName(D.type)}: ${D.title}`); if (!img) return;
      const s = $('[type=submit]', f); s.disabled = true;
      try { const name = await api.signByToken(token, n, ti, img); local(KEY, n); local(KEY + '-t', ti); shell(h`${info}<div class="qrok">${ic('check')}<h2>شكرًا ${name || n}، سُجّل حضورك</h2><img class="sgi" src="${img}" alt="توقيعك"><p class="mut">يمكنك إغلاق هذه الصفحة.</p></div>`); }
      catch (x) { form(x.message || 'تعذر حفظ التوقيع. أعيدي المحاولة.'); }
    };
  };
  form();
}
