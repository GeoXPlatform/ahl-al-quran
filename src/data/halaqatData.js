import { AVATAR_COLORS } from '../utils/arabic';

export const RECITERS = [
  { id: 'ar.husary', name: 'الشيخ محمود خليل الحصري', style: 'مرتل — مثالي للحفظ والتجويد' },
  { id: 'ar.minshawi', name: 'الشيخ محمد صديق المنشاوي', style: 'مرتل خاشع' },
  { id: 'ar.alafasy', name: 'الشيخ مشاري راشد العفاسي', style: 'مرتل عذب' },
  { id: 'ar.abdulbasitmurattal', name: 'الشيخ عبد الباسط عبد الصمد', style: 'مرتل' },
  { id: 'ar.abdurrahmaansudais', name: 'الشيخ عبد الرحمن السديس', style: 'إمام الحرم المكي' },
  { id: 'ar.shaatree', name: 'الشيخ أبو بكر الشاطري', style: 'مرتل' },
];

export const QURAN_FONTS = [
  { id: 'amiri-quran', label: 'خط المصحف العثماني (Amiri Quran)' },
  { id: 'scheherazade', label: 'خط النسخ القرآني (Scheherazade)' },
  { id: 'amiri', label: 'الخط الأميري الكلاسيكي (Amiri)' },
];

export const JUZ_LIST = [
  { number: 1, name: 'الجزء الأول', label: 'آلم', page: 1, surah: 1 },
  { number: 2, name: 'الجزء الثاني', label: 'سيقول', page: 22, surah: 2 },
  { number: 3, name: 'الجزء الثالث', label: 'تلك الرسل', page: 42, surah: 2 },
  { number: 4, name: 'الجزء الرابع', label: 'لن تنالوا', page: 62, surah: 3 },
  { number: 5, name: 'الجزء الخامس', label: 'والمحصنات', page: 82, surah: 4 },
  { number: 6, name: 'الجزء السادس', label: 'لا يحب الله', page: 102, surah: 4 },
  { number: 7, name: 'الجزء السابع', label: 'وإذا سمعوا', page: 121, surah: 5 },
  { number: 8, name: 'الجزء الثامن', label: 'ولو أننا', page: 142, surah: 6 },
  { number: 9, name: 'الجزء التاسع', label: 'قال الملأ', page: 162, surah: 7 },
  { number: 10, name: 'الجزء العاشر', label: 'واعلموا', page: 182, surah: 8 },
  { number: 11, name: 'الجزء الحادي عشر', label: 'يعتذرون', page: 201, surah: 9 },
  { number: 12, name: 'الجزء الثاني عشر', label: 'وما من دابة', page: 222, surah: 11 },
  { number: 13, name: 'الجزء الثالث عشر', label: 'وما أبرئ', page: 242, surah: 12 },
  { number: 14, name: 'الجزء الرابع عشر', label: 'ربما', page: 262, surah: 15 },
  { number: 15, name: 'الجزء الخامس عشر', label: 'سبحان الذي', page: 282, surah: 17 },
  { number: 16, name: 'الجزء السادس عشر', label: 'قال ألم', page: 302, surah: 18 },
  { number: 17, name: 'الجزء السابع عشر', label: 'اقترب للناس', page: 322, surah: 21 },
  { number: 18, name: 'الجزء الثامن عشر', label: 'قد أفلح', page: 342, surah: 23 },
  { number: 19, name: 'الجزء التاسع عشر', label: 'وقال الذين', page: 362, surah: 25 },
  { number: 20, name: 'الجزء العشرون', label: 'أمن خلق', page: 382, surah: 27 },
  { number: 21, name: 'الجزء الحادي والعشرون', label: 'اتل ما أوحي', page: 402, surah: 29 },
  { number: 22, name: 'الجزء الثاني والعشرون', label: 'ومن يقنت', page: 422, surah: 33 },
  { number: 23, name: 'الجزء الثالث والعشرون', label: 'وما لي', page: 442, surah: 36 },
  { number: 24, name: 'الجزء الرابع والعشرون', label: 'فمن أظلم', page: 462, surah: 39 },
  { number: 25, name: 'الجزء الخامس والعشرون', label: 'إليه يرد', page: 482, surah: 41 },
  { number: 26, name: 'الجزء السادس والعشرون', label: 'حم', page: 502, surah: 46 },
  { number: 27, name: 'الجزء السابع والعشرون', label: 'قال فما خطبكم', page: 522, surah: 51 },
  { number: 28, name: 'الجزء الثامن والعشرون', label: 'قد سمع الله', page: 542, surah: 58 },
  { number: 29, name: 'الجزء التاسع والعشرون', label: 'تبارك الذي', page: 562, surah: 67 },
  { number: 30, name: 'الجزء الثلاثون', label: 'عم يتساءلون', page: 582, surah: 78 },
];

export const QUICK_SURAH_NUMBERS = [1, 2, 18, 36, 55, 56, 67, 112];

export const DAILY_VERSE_REFS = [
  { surah: 17, ayah: 9, reflection: 'القرآن الكريم هو النور الذي يهدي القلوب إلى أقوم طريق ويبشّر المؤمنين بالأجر العظيم.' },
  { surah: 54, ayah: 17, reflection: 'بشارة ربانية لكل طالب حفظ: لقد يسّر الله كتابه للذكر والحفظ والتدبر لمن أقبل عليه بصدق.' },
  { surah: 13, ayah: 28, reflection: 'طمأنينة القلب وسكينته لا تُنال إلا بذكر الله وتلاوة آياته آناء الليل وأطراف النهار.' },
  { surah: 35, ayah: 29, reflection: 'تلاوة كتاب الله مع إقام الصلاة والإنفاق هي التجارة الرابحة التي لا تبور أبداً.' },
  { surah: 29, ayah: 49, reflection: 'القرآن آيات بيّنات محفوظة في صدور أهل العلم والإيمان، يرفع الله بها درجاتهم.' },
  { surah: 38, ayah: 29, reflection: 'مقصد إنزال القرآن أن نتدبر آياته ونعمل بها، فتستنير بها حياتنا وأخلاقنا.' },
];

/**
 * Default teacher-approved students roster with distinct avatar colors
 * and personalized per-student Quran assignments (Surahs / Pages / Juz).
 */
export const INITIAL_STUDENTS = [
  {
    id: 'st-1',
    name: 'مريم عبد الله',
    color: AVATAR_COLORS[0],
    allowed: true,
    badge: 'حفظ جديد',
    assignment: {
      mode: 'surah',
      surahNum: 67,
      fromAyah: 1,
      toAyah: 12,
      fromPage: 562,
      toPage: 562,
      juzNum: 29,
      note: 'التركيز على أحكام المدود والغنة في سورة الملك',
    },
  },
  {
    id: 'st-2',
    name: 'فاطمة الزهراء',
    color: AVATAR_COLORS[1],
    allowed: true,
    badge: 'مراجعة وتثبيت',
    assignment: {
      mode: 'pages',
      surahNum: 2,
      fromAyah: 1,
      toAyah: 16,
      fromPage: 2,
      toPage: 3,
      juzNum: 1,
      note: 'مراجعة أول صفحتين من سورة البقرة بالتجويد',
    },
  },
  {
    id: 'st-3',
    name: 'سارة المنصور',
    color: AVATAR_COLORS[2],
    allowed: true,
    badge: 'مميزة',
    assignment: {
      mode: 'juz',
      surahNum: 78,
      fromAyah: 1,
      toAyah: 20,
      fromPage: 582,
      toPage: 582,
      juzNum: 30,
      note: 'مراجعة الجزء الثلاثون (عمّ) بدءاً من سورة النبأ',
    },
  },
  {
    id: 'st-4',
    name: 'عائشة محمود',
    color: AVATAR_COLORS[3],
    allowed: true,
    badge: 'تجويد وتلاوة',
    assignment: {
      mode: 'surah',
      surahNum: 1,
      fromAyah: 1,
      toAyah: 7,
      fromPage: 1,
      toPage: 1,
      juzNum: 1,
      note: 'إتقان مخارج الحروف والشدّات في سورة الفاتحة',
    },
  },
  {
    id: 'st-5',
    name: 'نور الهدى',
    color: AVATAR_COLORS[4],
    allowed: true,
    badge: 'حفظ جديد',
    assignment: {
      mode: 'surah',
      surahNum: 112,
      fromAyah: 1,
      toAyah: 4,
      fromPage: 604,
      toPage: 604,
      juzNum: 30,
      note: 'تثبيت سورة الإخلاص والمعوذتين',
    },
  },
];

/**
 * Default live Halqa session configuration controlled by the Teacher (Admin).
 */
export const INITIAL_LIVE_SESSION = {
  isOpen: true,
  title: 'حلقة النور المباركة — ورد التسميع اليومي',
  teacherName: 'المعلمة أميمة الشريف',
  teacherPin: '1234',
  todayAssignment: {
    mode: 'surah',
    surahNum: 67,
    fromAyah: 1,
    toAyah: 12,
    fromPage: 562,
    toPage: 562,
    juzNum: 29,
  },
  // Ordered strictly by arrival time (first-come, first-served!)
  queue: [
    {
      studentId: 'st-1',
      joinedAt: '٨:٠٠ م',
      joinedOrder: 1,
      status: 'active', // 'active' | 'waiting' | 'done'
      muted: false,
      mistakesCount: 0,
      grade: '',
    },
    {
      studentId: 'st-2',
      joinedAt: '٨:٠٢ م',
      joinedOrder: 2,
      status: 'waiting',
      muted: true,
      mistakesCount: 0,
      grade: '',
    },
    {
      studentId: 'st-3',
      joinedAt: '٨:٠٥ م',
      joinedOrder: 3,
      status: 'waiting',
      muted: true,
      mistakesCount: 0,
      grade: '',
    },
  ],
};

export const INITIAL_TASMEE_LOGS = [
  {
    id: 'log-1',
    studentName: 'عائشة محمود',
    surahName: 'سُورَةُ ٱلْفَاتِحَةِ',
    range: 'الآيات ١ – ٧',
    grade: 'ممتاز',
    mistakesCount: 0,
    date: 'اليوم',
    notes: 'تلاوة خاشعة وضبط ممتاز للتشكيل والشدات.',
  },
];
