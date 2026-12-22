// العرض التقديمي: يحوّل أي محتوى (أقسام وعبارات) إلى شرائح تُعرض كالباوربوينت أمام المعلمات.
// كل قسم شريحة أو أكثر، والعبارات تظهر سطرًا سطرًا بالسهم أو المسافة أو النقر، مع تشغيل تلقائي اختياري.
import { h, raw, ic, toast, LOGO, $ } from './ui.js';

const P = { deck: null, step: 0, steps: [], dark: false, auto: 0, speed: 5, timer: 0 };
const SPEEDS = [3, 5, 8, 12];
const W = 1600, H = 900;
const lines = t => Math.max(1, Math.ceil(String(t || '').length / 62));
// يقسّم عبارات القسم إلى شرائح بحسب طولها حتى لا تزدحم الشريحة
function chunk(items, max = 11) {
  const out = []; let cur = [], n = 0;
  for (const it of items) { const l = lines(it.text) + (it.sub ? 1 : 0); if (cur.length && (n + l > max || cur.length >= 6)) { out.push(cur); cur = []; n = 0; } cur.push(it); n += l; }
  if (cur.length) out.push(cur); return out;
}
// قائمة الخطوات: الغلاف، ثم لكل شريحة خطوة لعنوانها وخطوة لكل عبارة، ثم الختام
function build(deck) {
  const slides = [{ kind: 'cover' }];
  deck.sections.forEach((s, si) => { const C = s.items.length ? chunk(s.items) : [[]]; C.forEach((items, ci) => slides.push({ kind: 'sec', si, items, part: C.length > 1 ? `${ci + 1} من ${C.length}` : '', start: C.slice(0, ci).reduce((a, x) => a + x.length, 0) })); });
  slides.push({ kind: 'end' });
  const steps = []; slides.forEach((sl, i) => { steps.push([i, 0]); if (sl.kind === 'sec') sl.items.forEach((_, j) => steps.push([i, j + 1])); });
  return { slides, steps };
}
const sty = s => `--qc:${s.c};--qr:${s.rgb || '13,122,96'};--ql:${s.lt || s.c}`;
const badge = s => s.letter ? raw(`<svg class="pvL" viewBox="0 0 58 58" aria-hidden="true"><rect width="58" height="58" rx="16" fill="${s.c}"/><text x="29" y="40" text-anchor="middle" font-size="31" font-weight="800" fill="#fff" font-family="Segoe UI,Tahoma,Arial,sans-serif">${s.letter}</text></svg>`) : h`<span class="pvI">${s.svg ? raw(s.svg) : ic(s.icon || 'grid')}</span>`;

const legend = L => { const G = [...new Map(L.filter(x => x.gc).map(x => [x.tag, x.gc])).entries()]; return G.length > 1 ? h`<span class="pvleg">${G.map(([t, c]) => h`<i style="--dc:${c}">${t}</i>`)}</span>` : ''; };
function slide() {
  const d = P.deck, [si, shown] = P.steps[P.step], sl = P.built.slides[si];
  const head = h`<header class="pvh"><div><small>${d.school || ''}</small><b>${d.title}</b></div>${d.logo !== false ? h`<span class="pvlogo">${LOGO}<b>سَنَد</b></span>` : ''}</header>`;
  if (sl.kind === 'cover') return h`<div class="pvs pvcover">${head}<div class="pvc"><span class="pvplay">${ic('play')}</span><h1>${d.title}</h1>${d.sub ? h`<p>${d.sub}</p>` : ''}
    <div class="pvchips">${d.sections.map(s => h`<span style="${sty(s)}">${badge(s)}<b>${s.t}</b><em>${s.items.length}</em></span>`)}</div></div><footer class="pvf"><span>${d.date || ''}</span><span>اضغطي المسافة أو السهم للبدء</span></footer></div>`;
  if (sl.kind === 'end') return h`<div class="pvs pvcover pvend">${head}<div class="pvc"><h1>${d.endTitle || 'شكرًا لكن'}</h1><p>${d.endSub || 'نتحاور في هذه النقاط ونبني عليها خطواتنا القادمة.'}</p>
    <div class="pvchips">${d.sections.map(s => h`<span style="${sty(s)}">${badge(s)}<b>${s.t}</b><em>${s.items.length}</em></span>`)}</div></div><footer class="pvf"><span></span><span>أُعد عبر منصة سَنَد للدعم المدرسي</span></footer></div>`;
  const s = d.sections[sl.si];
  return h`<div class="pvs" style="${sty(s)}">${head}
    <div class="pvsec"><div class="pvst">${badge(s)}<div><h2>${s.t}${sl.part ? h`<span>${sl.part}</span>` : ''}</h2>${s.sub ? h`<small>${s.sub}</small>` : ''}</div><span class="pvn">${s.items.length}</span></div>
      ${!s.items.length ? h`<p class="pvempty">لا توجد عبارات في هذا القسم.</p>` : h`<ol class="pvl">${sl.items.map((it, j) => h`<li class="${j < shown ? (j === shown - 1 ? 'on now' : 'on') : ''}${it.gc ? ' gc' : ''}" style="${it.gc ? `--dc:${it.gc}` : ''}"><span class="pvk">${it.svg ? raw(it.svg) : h`<b>${sl.start + j + 1}</b>`}</span><div><p>${it.text}</p>${it.sub ? h`<small>${it.sub}</small>` : ''}</div>${it.tag ? h`<em>${it.tag}</em>` : ''}</li>`)}</ol>`}</div>
    <footer class="pvf"><span>${s.t}</span>${legend(sl.items)}<span>${Math.min(shown, sl.items.length) + sl.start} من ${s.items.length}</span></footer></div>`;
}
function draw() {
  const box = $('#pvx .pvbox'); if (!box) return; box.innerHTML = String(slide()); const s = box.firstElementChild; if (P.dark) s.classList.add('dk'); fit();
  $('#pvx .pvprog i').style.width = `${(P.step / Math.max(1, P.steps.length - 1)) * 100}%`; $('#pvx .pvcount').textContent = `${P.step + 1} من ${P.steps.length}`;
  const now = box.querySelector('li.now'); if (now) now.scrollIntoView({ block: 'nearest' });
}
function fit() { const box = $('#pvx .pvbox'), s = box?.firstElementChild; if (!s) return; const k = Math.min(box.clientWidth / W, box.clientHeight / H); s.style.transform = `scale(${k})`; s.style.left = `${(box.clientWidth - W * k) / 2}px`; s.style.top = `${Math.max(0, (box.clientHeight - H * k) / 2)}px`; }
const go = d => { const n = Math.min(P.steps.length - 1, Math.max(0, P.step + d)); if (n === P.step) { if (d > 0) stop(); return; } P.step = n; draw(); };
function tick() { clearTimeout(P.timer); if (!P.auto) return; P.timer = setTimeout(() => { if (P.step >= P.steps.length - 1) return stop(); go(1); tick(); }, P.speed * 1000); }
function stop() { P.auto = 0; clearTimeout(P.timer); const b = $('#pvx [data-act="pvAuto"]'); if (b) b.outerHTML = String(autoBtn()); }
const autoBtn = () => h`<button class="btn ${P.auto ? '' : 'ghost'} mini" data-act="pvAuto" aria-pressed="${String(!!P.auto)}" title="تشغيل تلقائي كأنه فيديو">${ic(P.auto ? 'x' : 'play')}${P.auto ? 'إيقاف' : 'تشغيل تلقائي'}</button>`;
const key = e => {
  if (!$('#pvx') || e.target.closest?.('select')) return; const k = e.key;
  if (k === 'Escape' && !document.fullscreenElement) return close();
  if (['ArrowLeft', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); go(1); }
  else if (['ArrowRight', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); go(-1); }
  else if (k === 'Home') { P.step = 0; draw(); } else if (k === 'End') { P.step = P.steps.length - 1; draw(); }
  else if (k === 'f' || k === 'F') acts.pvFull();
};
function close() { stop(); $('#pvx')?.remove(); removeEventListener('keydown', key, true); removeEventListener('resize', fit); if (document.fullscreenElement) document.exitFullscreen?.(); }

/** يفتح العرض. deck = { title, sub, school, date, sections: [{ t, sub, c, rgb, lt, letter|icon|svg, items: [{ text, sub, tag, svg }] }] } */
// قبل العرض: اختيار المجالات التي تُعرض، إذا كانت العبارات موزعة على أكثر من مجال
function choose(deck, pre) {
  const G = deck.groups.filter(g => deck.sections.some(s => s.items.some(i => i.gid === g.id))); if (G.length < 2) return start(deck);
  const n = id => deck.sections.reduce((a, s) => a + s.items.filter(i => i.gid === id).length, 0);
  document.body.insertAdjacentHTML('beforeend', String(h`<div id="pvpick" class="veil" role="dialog" aria-modal="true" aria-label="اختيار المجالات للعرض"><form class="pvpk card"><header>${ic('play')}<h2>ماذا تعرضين؟</h2></header><p class="mut">اختاري المجالات، وكل مجال يظهر في العرض بلونه.</p>
    <label class="pvall"><input type="checkbox" data-all checked>كل المجالات</label><div class="pvgs">${G.map(g => h`<label style="--dc:${g.c}"><input type="checkbox" value="${g.id}" ${!pre || pre === g.id ? 'checked' : ''}><i></i><b>${g.name}</b><em>${n(g.id)}</em></label>`)}</div>
    <footer class="row"><button class="btn gold" type="submit">${ic('play')}ابدأ العرض</button><button class="btn ghost" type="button" data-x>إلغاء</button></footer></form></div>`));
  const box = $('#pvpick'), all = box.querySelector('[data-all]'), cbs = [...box.querySelectorAll('.pvgs input')], sync = () => { all.checked = cbs.every(c => c.checked); };
  sync(); all.addEventListener('change', () => cbs.forEach(c => { c.checked = all.checked; })); cbs.forEach(c => c.addEventListener('change', sync));
  box.querySelector('[data-x]').addEventListener('click', () => box.remove());
  box.querySelector('form').addEventListener('submit', e => { e.preventDefault(); const on = new Set(cbs.filter(c => c.checked).map(c => c.value)); if (!on.size) return toast('اختاري مجالًا واحدًا على الأقل');
    const names = G.filter(g => on.has(g.id)).map(g => g.name); box.remove();
    start({ ...deck, title: deck.title + (on.size < G.length ? ` · ${names.join('، ')}` : ''), sections: deck.sections.map(s => ({ ...s, items: s.items.filter(i => on.has(i.gid)) })) }); });
}
export function present(deck, pre = '') { if (!deck.sections.some(s => s.items.length)) return toast('لا يوجد محتوى للعرض بعد'); if (deck.groups) return choose(deck, pre); start(deck); }
function start(deck) {
  close(); P.deck = deck; P.built = build(deck); P.steps = P.built.steps; P.step = 0;
  document.body.insertAdjacentHTML('beforeend', String(h`<div id="pvx" role="dialog" aria-modal="true" aria-label="عرض ${deck.title}"><div class="pvbox"></div>
    <div class="pvbar"><button class="icb" data-act="pvPrev" aria-label="السابق">${ic('back')}</button><button class="btn mini" data-act="pvNext">التالي ${raw('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>')}</button>${autoBtn()}
      <label class="pvspd">${ic('clock')}<select class="pvsel" aria-label="مدة كل عبارة">${SPEEDS.map(s => h`<option value="${s}" ${s === P.speed ? 'selected' : ''}>${s} ثوانٍ</option>`)}</select></label>
      <div class="pvprog"><i></i></div><span class="pvcount"></span>
      <button class="icb" data-act="pvDark" aria-label="داكن أو فاتح">${ic(P.dark ? 'sun' : 'moon')}</button><button class="icb" data-act="pvFull" aria-label="ملء الشاشة">${ic('tv')}</button><button class="icb" data-act="pvClose" aria-label="إغلاق العرض">${ic('x')}</button></div></div>`));
  $('#pvx .pvbox').addEventListener('click', e => { if (!e.target.closest('a,button,select')) go(1); });
  $('#pvx .pvsel').addEventListener('change', e => { P.speed = +e.target.value; tick(); });
  $('#pvx .pvbar').addEventListener('click', e => setTimeout(() => e.target.closest('button')?.blur(), 0));
  addEventListener('keydown', key, true); addEventListener('resize', fit); draw();
}
export const acts = {
  pvNext: () => go(1), pvPrev: () => go(-1), pvClose: close,
  pvAuto: () => { P.auto = P.auto ? 0 : 1; $('#pvx [data-act="pvAuto"]').outerHTML = String(autoBtn()); if (P.auto) { if (P.step >= P.steps.length - 1) { P.step = 0; draw(); } tick(); } else stop(); },
  pvDark: e => { P.dark = !P.dark; e.innerHTML = String(ic(P.dark ? 'sun' : 'moon')); draw(); },
  pvFull: async () => { const x = $('#pvx'); try { if (document.fullscreenElement) await document.exitFullscreen(); else await x.requestFullscreen(); } catch { toast('المتصفح لم يسمح بملء الشاشة'); } setTimeout(fit, 250); },
};
// زر العرض الموحد في الصفحات
export const presentBtn = (act, id = '', label = 'عرض') => h`<button class="btn ghost" data-act="${act}" data-id="${id}" title="عرض تقديمي سطرًا سطرًا">${ic('play')}${label}</button>`;
