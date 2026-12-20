// التقويم الدراسي الرسمي 1448 – 1449 هـ مدمج في المنصة، فيظهر لكل مدرسة دون استيراد. يمكن للمشرفة تعديل أي موعد أو حذفه
export const CALENDAR = [
  ["cal01", "2026-08-16", "", "study", "عودة الهيئة الإدارية والإشرافية"],
  ["cal02", "2026-08-23", "", "study", "عودة المعلمين الممارسين للتدريس"],
  ["cal03", "2026-08-30", "", "study", "بداية الفصل الدراسي الأول (عودة الطلاب)"],
  ["cal04", "2026-09-23", "2026-09-26", "holiday", "إجازة اليوم الوطني"],
  ["cal05", "2026-11-20", "2026-11-28", "holiday", "إجازة الخريف"],
  ["day01", "2026-12-18", "", "day", "اليوم العالمي للغة العربية"],
  ["cal06", "2027-01-03", "2027-01-07", "exam", "اختبارات الفصل الدراسي الأول"],
  ["day02", "2027-01-04", "", "day", "اليوم العالمي للغة برايل"],
  ["cal07", "2027-01-08", "2027-01-16", "holiday", "إجازة منتصف العام الدراسي"],
  ["day03", "2027-01-08", "", "day", "اليوم العربي لمحو الأمية"],
  ["cal08", "2027-01-17", "", "study", "بداية الفصل الدراسي الثاني"],
  ["day04", "2027-01-25", "", "day", "اليوم العالمي للتعليم"],
  ["cal09", "2027-02-19", "2027-02-22", "holiday", "إجازة يوم التأسيس"],
  ["day05", "2027-02-22", "", "day", "يوم التأسيس"],
  ["day06", "2027-02-25", "", "day", "يوم المعلم العربي"],
  ["cal10", "2027-02-26", "2027-03-13", "holiday", "إجازة عيد الفطر المبارك"],
  ["day07", "2027-03-03", "", "day", "الأسبوع الوطني للموهبة والإبداع"],
  ["day08", "2027-03-11", "", "day", "يوم العلم الوطني"],
  ["cal11", "2027-03-14", "", "study", "بداية الدراسة بعد إجازة عيد الفطر"],
  ["day09", "2027-03-21", "", "day", "اليوم العالمي لمتلازمة داون"],
  ["day10", "2027-03-27", "", "day", "يوم مبادرة السعودية الخضراء"],
  ["day11", "2027-04-02", "", "day", "اليوم العالمي للتوحد"],
  ["day12", "2027-04-07", "", "day", "يوم الصحة العالمي"],
  ["day13", "2027-04-21", "", "day", "اليوم العالمي للإبداع والابتكار"],
  ["day14", "2027-04-23", "", "day", "اليوم العالمي للكتاب وحقوق المؤلف"],
  ["cal12", "2027-04-30", "2027-05-22", "holiday", "إجازة عيد الأضحى المبارك"],
  ["day15", "2027-05-03", "", "day", "اليوم الخليجي لصعوبات التعلم"],
  ["day16", "2027-05-15", "", "day", "اليوم العالمي للأسرة"],
  ["cal13", "2027-05-23", "", "study", "بداية الدراسة بعد إجازة عيد الأضحى"],
  ["day17", "2027-06-05", "", "day", "اليوم العالمي للبيئة"],
  ["day18", "2027-06-26", "", "day", "اليوم العالمي لمكافحة المخدرات"],
  ["cal14", "2027-06-27", "2027-06-30", "exam", "اختبارات الفصل الدراسي الثاني"],
  ["cal15", "2027-07-01", "2027-08-14", "holiday", "إجازة نهاية العام الدراسي"],
  ["cal16", "2027-08-15", "", "study", "عودة الهيئة الإدارية والإشرافية (1449)"],
  ["cal17", "2027-08-22", "", "study", "عودة المعلمين الممارسين للتدريس (1449)"],
  ["cal18", "2027-08-29", "", "study", "بداية العام الدراسي الجديد (1449)"]
].map(([id, start, end, kind, title]) => ({ id, start, end, kind, title, official: true, created: '' }));
const TERMS = [['2026-08-30', '2027-01-02'], ['2027-01-17', '2027-06-26'], ['2027-08-29', '2027-12-31']]; // أيام الدراسة داخل الفصلين
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric' });
const hijri = d => { const p = Object.fromEntries(HF.formatToParts(d).map(x => [x.type, +x.value])); return { d: p.day, m: p.month }; };
const FEAST = { '9-1': 'أول رمضان', '10-1': 'عيد الفطر', '12-9': 'يوم عرفة', '12-10': 'عيد الأضحى' }; // حسب تقويم أم القرى
const NATION = { '9-23': 'اليوم الوطني', '2-22': 'يوم التأسيس', '3-11': 'يوم العلم' };
export const MOON = '<svg class="moon" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path fill="#c9a24a" d="M8 .8A5.300 5.300 0 1 0 11.300 8 4.600 4.600 0 0 1 8 .8z"/></svg>';
export const DAYK = { study: 'يوم دراسي', holiday: 'إجازة', exam: 'اختبارات', own: 'موعد خاص بالمدرسة', off: 'نهاية الأسبوع' };
/** لون اليوم ومناسبته: الاختبارات ثم الإجازات ثم مواعيد المدرسة ثم نهاية الأسبوع ثم الدراسة */
export function dayInfo(d, events) {
  const s = iso(d), X = events.filter(e => e.start <= s && (e.end || e.start) >= s), of = k => X.find(e => e.kind === k), h = hijri(d), w = d.getDay() > 4;
  const feast = FEAST[`${h.m}-${h.d}`] || NATION[`${d.getMonth() + 1}-${d.getDate()}`] || '', own = X.find(e => !['holiday', 'exam', 'study', 'day'].includes(e.kind));
  const exam = !w && of('exam'), kind = exam ? 'exam' : of('holiday') ? 'holiday' : own ? 'own' : w ? 'off' : TERMS.some(([a, b]) => s >= a && s <= b) || of('study') ? 'study' : '';
  const first = of('holiday')?.start === s || d.getDate() === 1 && of('holiday');
  const label = feast || (exam ? (exam.start === s ? exam.title : 'اختبارات') : own?.title) || of('study')?.title || (first ? of('holiday').title : '') || of('day')?.title || '';
  return { s, X, kind, feast, label, ram: h.m === 9, hd: h.d };
}
export const monthDays = (y, m) => ({ off: new Date(y, m, 1).getDay(), D: Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => new Date(y, m, i + 1)) });
const MF = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long' }), HM = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', { month: 'long' }), HY = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric' });
export const monthName = d => MF.format(d);
export const hijriSpan = (y, m) => { const a = new Date(y, m, 1), b = new Date(y, m + 1, 0); return `${[...new Set([HM.format(a), HM.format(b)])].join(' – ')} ${parseInt(HY.format(b))} هـ`; };
export const schoolMonths = (t = new Date()) => { const y = t.getMonth() >= 7 ? t.getFullYear() : t.getFullYear() - 1; return Array.from({ length: 12 }, (_, i) => new Date(y, 7 + i, 1)); };
