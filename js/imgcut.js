// إزالة خلفية صورة (توقيع على ورقة، ختم، شعار) داخل المتصفح فقط: لا ترتفع الصورة إلى أي مكان
import { h, ic, $, modal, toast } from './ui.js';

export const pickImage = () => new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.onchange = () => res(i.files[0] || null); i.oncancel = () => res(null); i.click(); });
const load = f => new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image(); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('تعذر فتح الصورة. جرّبي صورة JPG أو PNG.')); }; im.src = u; });

// لون الخلفية في كل مربع صغير (الوسيط)، ثم يُنعَّم بين المربعات: يتحمّل الظل والإضاءة غير المتساوية وورق الألوان
function background(d, W, H, B) {
  const gw = Math.ceil(W / B), gh = Math.ceil(H / B), G = new Float32Array(gw * gh * 3), med = a => { a.sort((x, y) => x - y); return a[Math.floor(a.length * .6)]; };
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const R = [], Gc = [], Bc = [];
    for (let y = gy * B; y < Math.min(H, gy * B + B); y += 2) for (let x = gx * B; x < Math.min(W, gx * B + B); x += 2) { const i = (y * W + x) * 4; R.push(d[i]); Gc.push(d[i + 1]); Bc.push(d[i + 2]); }
    const k = (gy * gw + gx) * 3; G[k] = med(R); G[k + 1] = med(Gc); G[k + 2] = med(Bc);
  }
  // مربع يغلب عليه الحبر (الختم الكبير) يأخذ لون أفتح جيرانه
  const lum = k => G[k] * .3 + G[k + 1] * .59 + G[k + 2] * .11, F = new Float32Array(G);
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const k = (gy * gw + gx) * 3; let best = k;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = gx + dx, y = gy + dy; if (x < 0 || y < 0 || x >= gw || y >= gh) continue; const j = (y * gw + x) * 3; if (lum(j) > lum(best)) best = j; }
    F[k] = G[best]; F[k + 1] = G[best + 1]; F[k + 2] = G[best + 2]; }
  return (x, y) => { const fx = Math.min(gw - 1, Math.max(0, x / B - .5)), fy = Math.min(gh - 1, Math.max(0, y / B - .5)), x0 = Math.floor(fx), y0 = Math.floor(fy), x1 = Math.min(gw - 1, x0 + 1), y1 = Math.min(gh - 1, y0 + 1), tx = fx - x0, ty = fy - y0, o = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const a = F[(y0 * gw + x0) * 3 + c], b = F[(y0 * gw + x1) * 3 + c], e = F[(y1 * gw + x0) * 3 + c], f = F[(y1 * gw + x1) * 3 + c]; o[c] = (a * (1 - tx) + b * tx) * (1 - ty) + (e * (1 - tx) + f * tx) * ty; }
    return o; };
}

// s: قوة الإزالة من 0 إلى 100. ink: '' يبقي لون الحبر الأصلي، أو لون موحد مثل #0c2a4a
export function cut(im, { s = 50, ink = '', maxW = 900, maxH = 900 } = {}) {
  const k0 = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.max(1, Math.round(im.naturalWidth * k0)), H = Math.max(1, Math.round(im.naturalHeight * k0));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
  const img = x.getImageData(0, 0, W, H), d = img.data, bg = background(d, W, H, Math.max(16, Math.round(Math.max(W, H) / 24)));
  const lo = 14 + s * .9, hi = lo + 46, IR = ink && parseInt(ink.slice(1, 3), 16), IG = ink && parseInt(ink.slice(3, 5), 16), IB = ink && parseInt(ink.slice(5, 7), 16);
  let a0 = W, b0 = H, a1 = -1, b1 = -1;
  for (let y = 0; y < H; y++) for (let X = 0; X < W; X++) {
    const i = (y * W + X) * 4, [r, g, b] = bg(X, y), dr = d[i] - r, dg = d[i + 1] - g, db = d[i + 2] - b;
    // الحبر أغمق من الورق عادة؛ الفرق في الإضاءة يُحسب أكثر من فرق اللون، والأفتح من الورق يُستبعد
    const dl = (r * .3 + g * .59 + b * .11) - (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11), dist = Math.max(0, dl) * 1.1 + Math.sqrt(dr * dr + dg * dg + db * db) * .55;
    let al = Math.min(1, Math.max(0, (dist - lo) / (hi - lo)));
    if (al <= 0) { d[i + 3] = 0; continue; }
    if (ink) { d[i] = IR; d[i + 1] = IG; d[i + 2] = IB; }
    else { for (let q = 0; q < 3; q++) d[i + q] = Math.max(0, Math.min(255, Math.round((d[i + q] - (1 - al) * [r, g, b][q]) / al))); } // نزع لون الورق من أطراف الحبر
    d[i + 3] = Math.round(al * 255);
    if (al > .35) { if (X < a0) a0 = X; if (X > a1) a1 = X; if (y < b0) b0 = y; if (y > b1) b1 = y; }
  }
  if (a1 < a0) return null;
  x.putImageData(img, 0, 0);
  const p = Math.round(Math.max(W, H) * .015) + 4, sx = Math.max(0, a0 - p), sy = Math.max(0, b0 - p), sw = Math.min(W, a1 + p) - sx, sh = Math.min(H, b1 + p) - sy, k = Math.min(1, maxW / sw, maxH / sh);
  const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(sw * k)); o.height = Math.max(1, Math.round(sh * k)); o.getContext('2d').drawImage(c, sx, sy, sw, sh, 0, 0, o.width, o.height);
  return o.toDataURL('image/png');
}

const INKS = [['', 'لون الحبر الأصلي'], ['#0c2a4a', 'أزرق داكن'], ['#111111', 'أسود']];
// نافذة: الصورة الأصلية بجانب النتيجة الشفافة، مع شريط القوة ولون الحبر. ترجع صورة PNG شفافة أو null
export async function cutBox(file, { title = 'إزالة الخلفية', intro = '', kind = 'free', ok = 'حفظ' } = {}) {
  if (!file) return null; if (!/^image\//.test(file.type || 'image/')) { toast('اختاري صورة JPG أو PNG.'); return null; }
  const im = await load(file), lim = kind === 'sign' ? [520, 200] : kind === 'stamp' ? [420, 420] : [1600, 1600];
  let st = { s: 50, ink: kind === 'stamp' ? '' : '' }, out = null, res = null;
  return new Promise(done => {
    const m = modal(title, h`${intro ? h`<p class="lead">${intro}</p>` : ''}<div class="icx"><figure><figcaption>الصورة كما رفعتِها</figcaption><div class="icv"><img data-src alt="الصورة الأصلية"></div></figure><figure><figcaption>بعد إزالة الخلفية</figcaption><div class="icv chk"><img data-out alt="النتيجة الشفافة"></div></figure></div>
      <div class="ics"><label for="ic-s">قوة الإزالة <small class="mut">(ارفعيها إن بقي أثر للورق، وخفّضيها إن اختفى جزء من الحبر)</small></label><input id="ic-s" type="range" min="0" max="100" step="5" value="50" data-s></div>
      <div class="seg wrap" role="group" aria-label="لون الحبر">${INKS.map(([v, t]) => h`<button type="button" data-ink="${v}" aria-pressed="${String(v === st.ink)}">${t}</button>`)}</div>
      <p class="mut sm">${ic('lock')} تتم المعالجة داخل متصفحك، ولا ترتفع الصورة إلى أي مكان.</p>
      <div class="acts"><button class="btn" type="button" data-ok>${ic('check')}${ok}</button><button class="btn ghost" type="button" data-x>إلغاء</button></div>`, { wide: true, onClose: () => done(res) });
    $('[data-src]', m.el).src = URL.createObjectURL(file);
    const draw = () => { out = cut(im, { ...st, maxW: lim[0], maxH: lim[1] }); const o = $('[data-out]', m.el); if (out) o.src = out; else o.removeAttribute('src'); $('[data-ok]', m.el).disabled = !out; };
    let t; $('[data-s]', m.el).oninput = e => { st.s = +e.target.value; clearTimeout(t); t = setTimeout(draw, 120); };
    m.el.querySelectorAll('[data-ink]').forEach(b => b.onclick = () => { st.ink = b.dataset.ink; m.el.querySelectorAll('[data-ink]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); draw(); });
    $('[data-ok]', m.el).onclick = () => { res = out; m.close(); };
    $('[data-x]', m.el).onclick = () => m.close();
    setTimeout(draw, 30);
  });
}
