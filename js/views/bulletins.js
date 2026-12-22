// المكتبة الإثرائية: نشرات وقراءات موجهة وأوراق بكل الصيغ، تنشرها المشرفة، ويُتابع من اطلعت
import { h, raw, ic, tag, btn, empty, head, formBox, confirmBox, toast, fileLink, ago, cnt, bar, modal, celebrate, fmt } from '../ui.js';
import { all, get, can, S, api } from '../store.js';
import { SUBJECTS, AREAS, areaName } from '../data.js';
import { refresh } from './home.js';
import { media, safeUrl, libTabs } from './community.js';
import { quizBar, quizOf, passed } from './quiz.js';
import { star } from './favs.js';
const KIND = { news: ['نشرة تربوية', 'docs'], read: ['قراءة موجهة', 'board'], paper: ['ورقة إثرائية', 'file'], sheet: ['ورقة عمل أو قالب', 'edit'], media: ['فيديو أو صوت', 'play'] };
const ui = { k: '', id: null, q: '' };
const rid = (b, u = S.me.id) => `${u}_${b}`;
const didRead = b => !!get('reads', rid(b));
const FT = f => /\.pdf$/i.test(f.name) || /pdf/.test(f.type) ? 'PDF' : /^video/.test(f.type) ? 'فيديو' : /^audio/.test(f.type) || /\.(mp3|m4a|wav|ogg|aac)$/i.test(f.name) ? 'صوت' : /^image/.test(f.type) ? 'صورة' : /\.pptx?$/i.test(f.name) ? 'PowerPoint' : /\.docx?$/i.test(f.name) ? 'Word' : /\.xlsx?$/i.test(f.name) ? 'Excel' : 'ملف';
const types = b => [...new Set([...(b.files || []).map(FT), ...(b.url ? ['رابط'] : [])])];
const teachers = () => all('profiles').filter(p => p.role === 'teacher');
const readers = b => teachers().filter(t => get('reads', rid(b, t.id)));
const card = b => h`<button class="card hov ini" data-act="bulOpen" data-id="${b.id}"><span class="row">${tag(KIND[b.kind]?.[0] || 'إثراء', 'b')}${can('teacher') ? didRead(b.id) ? tag('اطلعتِ عليه', 'g') : tag('جديد', 'gold') : ''}</span><b class="t">${b.title}</b>${b.text ? h`<span class="mut">${b.text.slice(0, 140)}${b.text.length > 140 ? '…' : ''}</span>` : ''}<span class="row">${types(b).map(t => h`<span class="tag">${t}</span>`)}</span><small class="mut">${areaName(b.area)}، ${ago(b.created)}${can('supervisor', 'principal') && teachers().length ? `، اطلعت ${readers(b.id).length} من ${teachers().length}` : ''}</small></button>`;
// قائمة عناوين: أيقونة نوع الملف، والعنوان يفتح الإثراء، ونجمة المفضلة
const ICT = { PDF: 'file', 'فيديو': 'play', 'صوت': 'sound', 'صورة': 'image', PowerPoint: 'board', Word: 'docs', Excel: 'table', 'رابط': 'link' };
const lrow = b => { const T = types(b); return h`<div class="it lbr"><span class="tpi">${ic(ICT[T[0]] || KIND[b.kind]?.[1] || 'docs')}</span><button class="lnk t" data-act="bulOpen" data-id="${b.id}"><b>${b.title}</b><small class="mut">${[KIND[b.kind]?.[0], T.join('، '), areaName(b.area), ago(b.created)].filter(Boolean).join(' · ')}${can('supervisor', 'principal') && teachers().length ? ` · اطلعت ${readers(b.id).length} من ${teachers().length}` : ''}</small></button>${can('teacher') ? didRead(b.id) ? tag('اطلعتِ عليه', 'g') : tag('جديد', 'gold') : ''}${star('bulletins', b.id, b.title)}</div>`; };
const viewer = f => { const t = FT(f); return t === 'PDF' ? h`<div class="stackg"><div class="row">${S.mode === 'preview' ? '' : btn('bulPdf', 'اقرئيها هنا', 'eye', { id: f.key })}${fileLink(f)}</div></div>` : ['صورة', 'فيديو', 'صوت'].includes(t) ? media(f) : fileLink(f); };
function detail(b) {
  const R = readers(b.id), T = teachers(), N = T.filter(t => !R.includes(t));
  return h`<div class="acts">${btn('bulOpen', 'المكتبة والمواقع الإثرائية', 'back', { cls: 'bk' })}</div>${head(h`${b.title} ${star('bulletins', b.id, b.title)}`, `${KIND[b.kind]?.[0] || ''}، ${areaName(b.area)}${b.subject && b.subject !== 'عام' ? '، ' + b.subject : ''}، ${fmt(b.created)}`, can('supervisor') ? [btn('bulEdit', 'تعديل وإضافة ملفات', 'edit', { id: b.id, cls: 'ghost' }), btn('bulDel', 'حذف', 'trash', { id: b.id, cls: 'ghost' })] : '')}
  <section class="card">${b.text ? h`<p class="pre" style="font-size:18px">${b.text}</p>` : ''}${(b.files || []).map(f => h`<div class="bf">${viewer(f)}${can('supervisor') ? h`<button class="lnk sm" data-act="bulFileDel" data-id="${b.id}" data-v="${f.key}">حذف هذا الملف</button>` : ''}</div>`)}${b.url && safeUrl(b.url) ? h`<a class="filec" href="${safeUrl(b.url)}" target="_blank" rel="noopener noreferrer">${ic('link')}<span><b>فتح الرابط</b><small class="ltr">${b.url}</small></span></a>` : ''}
  ${can('teacher') ? h`<div class="row">${didRead(b.id) ? h`<span class="tag g">${ic('check')}اطلعتِ عليه</span>` : btn('bulRead', 'اطلعتُ عليه', 'check', { id: b.id })}</div>` : ''}${quizBar('bulletins', b.id)}</section>
  ${can('supervisor', 'principal') && T.length ? h`<section class="card"><header>${ic('users')}<h2>من اطلعت عليه؟</h2><span class="tag g sp">${R.length} من ${T.length}</span></header>${bar(100 * R.length / T.length)}<div class="row">${R.map(t => h`<span class="tag g">${ic('check')}${t.name}</span>`)}</div>${N.length ? h`<p class="mut sm">لم تطلع بعد:</p><div class="row">${N.map(t => tag(t.name, ''))}</div>` : ''}</section>` : ''}`;
}
function page() {
  const b = ui.id && get('bulletins', ui.id); if (b) return detail(b);
  const A = all('bulletins').sort((x, y) => y.created.localeCompare(x.created)), L = A.filter(x => !ui.k || (ui.k === 'new' ? !didRead(x.id) : x.kind === ui.k));
  return h`${head('المكتبة والمواقع الإثرائية', can('supervisor') ? 'نشرات وقراءات موجهة وأوراق عمل بأي صيغة. انشريها وتابعي من اطلعت عليها.' : 'نشرات وقراءات موجهة وأوراق عمل تدعم تطورك المهني.', can('supervisor') ? btn('bulNew', 'إضافة إثراء', 'plus') : '')}${libTabs('bulletins')}
  ${A.length ? h`<div class="seg wrap">${[['', 'الكل'], ...(can('teacher') ? [['new', 'لم أطلع عليها']] : []), ...Object.entries(KIND).map(([k, v]) => [k, v[0]])].map(([k, t]) => h`<button data-act="bulKind" data-id="${k}" aria-pressed="${String(ui.k === k)}">${t}</button>`)}</div>${L.length ? h`<div class="list libl">${L.map(lrow)}</div>` : empty('docs', 'لا إثراءات هنا', 'اختاري تصنيفًا آخر.')}` : empty('docs', 'المكتبة تنتظر أول إثراء', can('supervisor') ? 'ارفعي أول ملف: PDF أو فيديو أو صوت أو صورة أو Word أو PowerPoint.' : 'تظهر هنا الإثراءات فور نشرها، ويصلك إشعار بها.')}`;
}
const F = (b = {}) => [{ k: 'title', label: 'العنوان', req: 1, full: 1, value: b.title }, { k: 'kind', label: 'النوع', type: 'select', options: Object.entries(KIND).map(([k, v]) => [k, v[0]]), value: b.kind }, { k: 'area', label: 'المجال', type: 'select', options: AREAS.map(a => [a.id, a.name]), value: b.area }, { k: 'subject', label: 'التخصص', type: 'select', options: SUBJECTS, value: b.subject || 'عام' }, { k: 'url', label: 'رابط، مثل يوتيوب (اختياري)', value: b.url, attr: { dir: 'ltr', inputmode: 'url' } }, { k: 'text', label: 'النص أو نبذة عنها (اختياري)', type: 'textarea', rows: 5, value: b.text }, { k: 'files', label: b.id ? 'إضافة ملفات' : 'الملفات', type: 'file', multiple: 1, hint: 'PDF، Word، PowerPoint، Excel، صور، فيديو، صوت، وأي صيغة أخرى. حتى 10 ملفات، وكل ملف حتى 50 م.ب. للفيديو الأكبر ضعي رابطه.' }];
const up = async (v, say, old = []) => {
  if (v.url) { if (!safeUrl(v.url)) throw new Error('الرابط غير صحيح.'); v.url = safeUrl(v.url); } const L = v.files; delete v.files; if (L.length + old.length > 10) throw new Error('عشرة ملفات كحد أقصى.');
  const big = L.find(f => f.size > 50 * 1048576); if (big) throw new Error(`حجم «${big.name}» أكبر من 50 م.ب. ارفعيه إلى يوتيوب أو Google Drive وضعي رابطه هنا.`); if (!L.length && !old.length && !v.url && !v.text) throw new Error('أضيفي ملفًا أو رابطًا أو نصًا.');
  const R = [...old]; for (const [i, f] of L.entries()) { say(`رفع الملف ${i + 1} من ${L.length}…`); R.push(await api.upload(f)); } return { ...v, files: R };
};
export const bulStrip = () => { const L = all('bulletins').filter(b => !didRead(b.id)).sort((a, b) => b.created.localeCompare(a.created)).slice(0, 3); return L.length ? h`<section class="card"><header>${ic('docs')}<h2>جديد المكتبة الإثرائية</h2><span class="sp"><a class="btn ghost mini" href="#bulletins">عرض الكل</a></span></header><div class="list">${L.map(b => h`<a href="#bulletins" data-act="bulOpen" data-id="${b.id}" class="pk" style="color:inherit;text-decoration:none"><span>${b.title}<small>${KIND[b.kind]?.[0] || ''}${types(b).length ? '، ' + types(b).join('، ') : ''}</small></span>${ic('go')}</a>`)}</div></section>` : ''; };
export const views = { bulletins: { html: page, lock: () => [...document.querySelectorAll('#view video,#view audio')].some(m => !m.paused) } };
export const acts = {
  bulKind: e => { ui.k = e.dataset.id; refresh(); }, bulOpen: e => { document.querySelectorAll('#view video,#view audio').forEach(m => m.pause()); ui.id = e.dataset.id || null; if (location.hash !== '#bulletins') location.hash = 'bulletins'; else { refresh(); scrollTo(0, 0); } },
  bulNew: () => formBox('إضافة إثراء', F(), async (v, say) => { const b = await api.put('bulletins', await up(v, say)); ui.id = b.id; toast('نُشر الإثراء، ووصل إشعار إلى المعلمات'); refresh(); }, { wide: true, ok: 'نشر' }),
  bulEdit: e => { const b = get('bulletins', e.dataset.id); formBox('تعديل الإثراء', F(b), async (v, say) => { await api.patch('bulletins', b.id, await up(v, say, b.files || [])); toast('حُفظت التعديلات'); refresh(); }, { wide: true }); },
  bulDel: async e => { const b = get('bulletins', e.dataset.id); if (!await confirmBox('حذف الإثراء', `سيُحذف «${b.title}» وملفاته نهائيًا.`, 'حذف نهائي')) return; await api.del('bulletins', b.id); for (const f of b.files || []) await api.removeFile(f); ui.id = null; refresh(); },
  bulFileDel: async e => { const b = get('bulletins', e.dataset.id), f = b.files.find(x => x.key === e.dataset.v); if (!await confirmBox('حذف الملف', `سيُحذف «${f.name}» من الإثراء نهائيًا.`, 'حذف نهائي')) return; await api.patch('bulletins', b.id, { files: b.files.filter(x => x !== f) }); await api.removeFile(f); refresh(); },
  bulRead: async e => { const id = e.dataset.id; await api.put('reads', { bulletin: id }, rid(id)); toast(quizOf('bulletins', id) && !passed('bulletins', id) ? 'شكرًا لاطلاعك. أجيبي عن الأسئلة لتتلون نجمتك' : 'شكرًا لاطلاعك'); refresh(); },
  bulPdf: async e => { const f = all('bulletins').flatMap(b => b.files || []).find(x => x.key === e.dataset.id), u = await api.url(f); modal(f.name, h`<iframe class="pdfv" src="${u}" title="${f.name}"></iframe>`, { wide: true }); },
};
