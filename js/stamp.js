// ختم المدرسة: ختم إلكتروني جاهز من سَنَد باسم المدرسة، أو صورة ختم ترفعها المديرة على مسؤوليتها
// الختم الإلكتروني تصميم خاص بسَنَد، لا يحاكي الختم الرسمي ولا شعار الوزارة، ومكتوب عليه «ختم إلكتروني»
import { h, raw, ic, btn, toast, confirmBox, modal, $, saveBlob } from './ui.js';
import { get, school, can, api, viewing } from './store.js';

export const COLORS = [['#1f4e8c', 'أزرق'], ['#0d6b55', 'أخضر'], ['#6d3fa0', 'بنفسجي']];
export const STYLES = [['gov', 'رسمي'], ['govsanad', 'رسمي مع شعار سَنَد'], ['round', 'دائري'], ['rect', 'مستطيل']];
const esc = s => String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONT = `font-family:Cairo,Tajawal,'Segoe UI',Tahoma,sans-serif`;

// النمط الرسمي: المملكة والوزارة في القوس العلوي، وإدارة التعليم في السفلي، واسم المدرسة في الوسط (ومعه شعار سَنَد في «رسمي مع سَنَد»)
const LEAF = 'M0 0C-13 -11 -13 -29 0 -42C13 -29 13 -11 0 0Z';
const sanadMark = (c, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M60 112C46 101 28 97 8 99V72C28 70 46 75 60 87Z"/><path d="M60 112C74 101 92 97 112 99V72C92 70 74 75 60 87Z"/><path d="M60 84V40" stroke="${c}" stroke-width="5.5" stroke-linecap="round" fill="none"/><path transform="translate(60 70) rotate(-52) scale(0.98)" d="${LEAF}"/><path transform="translate(60 62) rotate(52) scale(0.98)" d="${LEAF}"/><path transform="translate(60 46) scale(0.92)" d="${LEAF}"/></g>`;
const lines2 = t => { const w = String(t).trim().split(/\s+/); if (t.length <= 16 || w.length < 2) return [t]; let best = [t], d = 1e9; for (let i = 1; i < w.length; i++) { const a = w.slice(0, i).join(' '), b = w.slice(i).join(' '), k = Math.abs(a.length - b.length); if (k < d) { d = k; best = [a, b]; } } return best; };
function govSvg(name, admin, c, logo, id) {
  const L = lines2(name).map(esc), fs = Math.max(13, Math.min(logo ? 20 : 24, Math.floor(150 / Math.max(...L.map(x => x.length)) * 1.7))), a = esc(admin || 'إدارة التعليم');
  const cy = logo ? (L.length > 1 ? 138 : 140) : (L.length > 1 ? 116 : 128), mid = L.map((x, i) => `<text x="120" y="${cy + i * (fs + 4)}" font-size="${fs}" font-weight="800" text-anchor="middle">${x}</text>`).join('');
  return `<svg class="stmp" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ختم المدرسة: ${esc(name)}"><defs><path id="${id}t" d="M 30 120 A 90 90 0 0 1 210 120"/><path id="${id}b" d="M 38 120 A 82 82 0 0 0 202 120"/></defs>
<g fill="none" stroke="${c}"><circle cx="120" cy="120" r="114" stroke-width="5"/><circle cx="120" cy="120" r="105" stroke-width="1.6"/><circle cx="120" cy="120" r="66" stroke-width="1.8"/></g>
<g fill="${c}" style="${FONT}" direction="rtl"><text font-size="14.5" font-weight="800"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">المملكة العربية السعودية ✦ وزارة التعليم</textPath></text>
<text font-size="${a.length > 30 ? 12 : 14}" font-weight="800"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${a}</textPath></text>
${logo ? sanadMark(c, 101, 70, .32) : ''}${mid}${logo ? `<text x="120" y="${cy + L.length * (fs + 4) + 4}" font-size="11.5" font-weight="700" text-anchor="middle">منصة سَنَد</text>` : ''}
<circle cx="18" cy="124" r="3.4"/><circle cx="222" cy="124" r="3.4"/></g></svg>`;
}
export function stampSvg({ name = school().name || 'اسم المدرسة', style = 'gov', color = COLORS[0][0], year = school().year || '', admin = school().admin || '' } = {}) {
  const n = esc(name), y = esc(year), c = esc(color), id = 'st' + Math.random().toString(36).slice(2, 7);
  if (style === 'gov' || style === 'govsanad') return govSvg(name, admin, c, style === 'govsanad', id);
  if (style === 'rect') return `<svg class="stmp" viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ختم إلكتروني: ${n}"><g fill="none" stroke="${c}"><rect x="5" y="5" width="310" height="160" rx="18" stroke-width="5"/><rect x="15" y="15" width="290" height="140" rx="11" stroke-width="1.6"/></g>
<g fill="${c}" text-anchor="middle" style="${FONT}" direction="rtl"><text x="160" y="58" font-size="${n.length > 26 ? 17 : n.length > 18 ? 20 : 24}" font-weight="800">${n}</text>
<line x1="60" y1="76" x2="260" y2="76" stroke="${c}" stroke-width="1.4"/><text x="160" y="106" font-size="21" font-weight="700">ختم إلكتروني</text>
<text x="160" y="138" font-size="13" font-weight="600" opacity=".9">صادر عبر منصة سَنَد${y ? ' · ' + y : ''}</text></g></svg>`;
  return `<svg class="stmp" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ختم إلكتروني: ${n}"><defs><path id="${id}t" d="M 34 120 A 86 86 0 0 1 206 120"/><path id="${id}b" d="M 40 120 A 80 80 0 0 0 200 120"/></defs>
<g fill="none" stroke="${c}"><circle cx="120" cy="120" r="114" stroke-width="5"/><circle cx="120" cy="120" r="104" stroke-width="1.6"/><circle cx="120" cy="120" r="62" stroke-width="1.6"/></g>
<g fill="${c}" style="${FONT}" direction="rtl"><text font-size="${n.length > 24 ? 14 : n.length > 16 ? 17 : 20}" font-weight="800" letter-spacing=".5"><textPath href="#${id}t" startOffset="50%" text-anchor="middle">${n}</textPath></text>
<text font-size="14" font-weight="700"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">صادر عبر منصة سَنَد${y ? ' · ' + y : ''}</textPath></text>
<text x="120" y="114" font-size="20" font-weight="800" text-anchor="middle">ختم</text><text x="120" y="140" font-size="18" font-weight="700" text-anchor="middle">إلكتروني</text>
<circle cx="31" cy="124" r="3.4"/><circle cx="209" cy="124" r="3.4"/></g></svg>`;
}

// الختم المعتمد في المنصة: settings 'stamp' = { mode: 'auto'|'photo', style, color, img }
// للمديرة وحدها: قاعدة البيانات لا تُرجع صف الختم لغيرها، والواجهة تخفيه عند المشاهدة بعين المديرة من حساب آخر
export const mayStamp = () => can('principal') && !viewing();
export const stampCfg = () => (mayStamp() && get('settings', 'stamp')) || {};
export function stampHtml(cls = '') {
  const s = stampCfg(); if (s.mode === 'photo' && s.img) return raw(`<img class="stmp ${cls}" src="${esc(s.img)}" alt="ختم المدرسة">`);
  if (s.mode === 'auto') return raw(stampSvg(s).replace('class="stmp"', `class="stmp ${cls}"`)); return '';
}

// صورة PNG للختم (لملف وورد): الإلكتروني يُرسم من SVG بخط النظام
export async function stampPng() {
  const s = stampCfg(); if (s.mode === 'photo') return s.img || null; if (s.mode !== 'auto') return null;
  const svg = stampSvg(s), u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), im = new Image();
  await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = u; });
  const r = s.style === 'rect' ? [640, 340] : [480, 480], c = document.createElement('canvas'); c.width = r[0]; c.height = r[1]; c.getContext('2d').drawImage(im, 0, 0, r[0], r[1]); return c.toDataURL('image/png');
}

// بطاقة «ختم المدرسة» في صفحة الحساب: للمديرة وحدها
export function stampCard() {
  if (!mayStamp()) return ''; const s = stampCfg(), on = s.mode === 'auto' || (s.mode === 'photo' && s.img);
  return h`<section class="card stc"><header>${ic('shield')}<h2>ختم المدرسة</h2><span class="tag sp ${on ? 'g' : ''}">${on ? (s.mode === 'auto' ? 'ختم إلكتروني' : 'صورة ختم') : 'غير محدد'}</span></header>
    <p class="mut">يظهر لكِ وحدك، ويُضاف إلى ملفات PDF التي تصدّرينها أنتِ في خانة «الختم». لا تراه مشرفة الدعم ولا مشرف التنفيذ ولا المعلمات.</p>
    ${on ? h`<div class="stv">${stampHtml()}</div>` : ''}
    <div class="row">${btn('stAuto', on && s.mode === 'auto' ? 'تغيير تصميم الختم' : 'ختم إلكتروني جاهز', 'shield')}${btn('stPhoto', 'رفع صورة ختم', 'up', { cls: 'ghost' })}${on ? h`${btn('stPng', 'تنزيل PNG', 'down', { cls: 'ghost' })}${btn('stDel', 'إزالة الختم', 'trash', { cls: 'ghost' })}` : ''}</div></section>`;
}
async function saveStamp(v) { if (get('settings', 'stamp')) await api.patch('settings', 'stamp', v); else await api.put('settings', v, 'stamp'); }
const refresh = () => dispatchEvent(new Event('sanad:render'));
export const acts = {
  stAuto: () => { if (!mayStamp()) return; const cur = stampCfg(), st = { style: cur.style || 'gov', color: cur.color || COLORS[0][0] };
    const m = modal('ختم إلكتروني جاهز', h`<p class="lead">ختم باسم «${school().name || 'المدرسة'}» يظهر في ملفاتك وفي الشهادات التي تعتمدينها. اختاري الشكل واللون.</p>
      <div class="stg" data-g></div><div class="seg wrap" role="group" aria-label="اللون">${COLORS.map(([c, t]) => h`<button type="button" data-c="${c}" aria-pressed="${String(c === st.color)}"><i class="stdot" style="background:${c}"></i>${t}</button>`)}</div>
      <div class="acts"><button class="btn" type="button" data-ok>${ic('check')}اعتماد هذا الختم</button><button class="btn ghost" type="button" data-x>إلغاء</button></div>`, { wide: true });
    const g = $('[data-g]', m.el), draw = () => { g.innerHTML = STYLES.map(([k, t]) => `<button type="button" class="stopt" data-k="${k}" aria-pressed="${k === st.style}">${stampSvg({ style: k, color: st.color })}<b>${t}</b></button>`).join(''); g.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { st.style = b.dataset.k; draw(); }); };
    m.el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { st.color = b.dataset.c; m.el.querySelectorAll('[data-c]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); }); draw();
    $('[data-ok]', m.el).onclick = async () => { try { await saveStamp({ mode: 'auto', style: st.style, color: st.color, img: '' }); m.close(); toast('اعتُمد الختم الإلكتروني'); refresh(); } catch (e) { toast(e.message || 'تعذر الحفظ'); } }; },
  stPhoto: async () => { if (!mayStamp()) return;
    if (!await confirmBox('رفع صورة ختم المدرسة', 'ختم المدرسة الرسمي مسؤوليتك عند استخدامه، ويُحفظ في حسابك وحدك. اطبعيه على ورقة بيضاء وصوّريها بوضوح، وتُزال الخلفية تلقائيًا. وإن أردتِ بديلًا آمنًا فالختم الإلكتروني الجاهز متاح.', 'أتحمل المسؤولية، أرفع الصورة')) return;
    const { pickImage, cutBox } = await import('./imgcut.js'); const f = await pickImage(); if (!f) return;
    const img = await cutBox(f, { title: 'ختم المدرسة من صورة', intro: 'هذا الختم بعد إزالة خلفية الورقة. عدّلي القوة إن احتاج.', kind: 'stamp', ok: 'حفظ الختم' }); if (!img) return;
    try { await saveStamp({ mode: 'photo', img, style: '', color: '' }); toast('حُفظ ختم المدرسة في حسابك'); refresh(); } catch (e) { toast(e.message || 'تعذر الحفظ'); } },
  stPng: async () => { const u = await stampPng(); if (!u) return; await saveBlob('ختم المدرسة.png', await (await fetch(u)).blob()); },
  stDel: async () => { if (!mayStamp() || !await confirmBox('إزالة الختم', 'سيُزال الختم من حسابك ومن ملفاتك القادمة.', 'إزالة')) return; await api.del('settings', 'stamp'); toast('أُزيل الختم'); refresh(); },
};
