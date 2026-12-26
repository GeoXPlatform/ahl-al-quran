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

// Curated Verse-of-the-Day references (text is ALWAYS pulled untouched from verified quran-uthmani.json)
export const DAILY_VERSE_REFS = [
  { surah: 17, ayah: 9, reflection: 'القرآن الكريم هو النور الذي يهدي القلوب إلى أقوم طريق ويبشّر المؤمنين بالأجر العظيم.' },
  { surah: 54, ayah: 17, reflection: 'بشارة ربانية لكل طالب حفظ: لقد يسّر الله كتابه للذكر والحفظ والتدبر لمن أقبل عليه بصدق.' },
  { surah: 13, ayah: 28, reflection: 'طمأنينة القلب وسكينته لا تُنال إلا بذكر الله وتلاوة آياته آناء الليل وأطراف النهار.' },
  { surah: 35, ayah: 29, reflection: 'تلاوة كتاب الله مع إقام الصلاة والإنفاق هي التجارة الرابحة التي لا تبور أبداً.' },
  { surah: 29, ayah: 49, reflection: 'القرآن آيات بيّنات محفوظة في صدور أهل العلم والإيمان، يرفع الله بها درجاتهم.' },
  { surah: 38, ayah: 29, reflection: 'مقصد إنزال القرآن أن نتدبر آياته ونعمل بها، فتستنير بها حياتنا وأخلاقنا.' },
];

export const HALAQAT_TRACKS = [
  'الكل',
  'حفظ جديد',
  'مراجعة وتثبيت',
  'تجويد وتصحيح تلاوة',
  'الناشئة والأشبال',
  'الإجازة والسند',
];

export const INITIAL_HALAQAT = [
  {
    id: 'halqa-nafi',
    name: 'حلقة الإمام نافع المدني',
    track: 'حفظ جديد',
    audience: 'رجال',
    teacher: 'الشيخ د. عبد الله المنصور',
    teacherBio: 'مُجاز بالقراءات العشر الصغرى',
    schedule: 'الأحد، الثلاثاء، الخميس — بعد صلاة الفجر',
    timeSlot: 'الفجر',
    level: 'متوسط — جزء البقرة وآل عمران',
    capacity: 15,
    enrolledCount: 11,
    description:
      'حلقة منهجية لحفظ السور الطوال بواقع وجه واحد يومياً مع ربط المحفوظ القديم وتصحيح أحكام التجويد العملية أثناء التسميع.',
    syllabus: [
      { id: 's1', day: 'الأحد', target: 'سورة البقرة — صفحة ٢ إلى ٣', surah: 2, page: 2, type: 'حفظ جديد' },
      { id: 's2', day: 'الثلاثاء', target: 'سورة البقرة — صفحة ٤ إلى ٥', surah: 2, page: 4, type: 'حفظ جديد' },
      { id: 's3', day: 'الخميس', target: 'مراجعة أسبوعية شاملة — صفحات ٢ إلى ٥', surah: 2, page: 2, type: 'مراجعة' },
    ],
  },
  {
    id: 'halqa-noor',
    name: 'حلقة النور لحفظ جزء عمّ وتبارك',
    track: 'حفظ جديد',
    audience: 'نساء',
    teacher: 'الأستاذة أميمة الشريف',
    teacherBio: 'مُجازة برواية حفص عن عاصم',
    schedule: 'السبت، الإثنين، الأربعاء — ٥:٠٠ مساءً',
    timeSlot: 'العصر',
    level: 'مبتدئ — الأجزاء الثلاثون والتاسع والعشرون',
    capacity: 16,
    enrolledCount: 13,
    description:
      'حلقة ميسّرة للأخوات تبدأ من قصار السور حتى إتقان جزء عمّ وتبارك، مع تأسيس مخارج الحروف والمدود بأسلوب تربوي هادئ.',
    syllabus: [
      { id: 'n1', day: 'السبت', target: 'سورة النبأ — كاملة (صفحة ٥٨٢)', surah: 78, page: 582, type: 'حفظ جديد' },
      { id: 'n2', day: 'الإثنين', target: 'سورة الملك — صفحة ٥٦٢', surah: 67, page: 562, type: 'حفظ جديد' },
      { id: 'n3', day: 'الأربعاء', target: 'تثبيت سورتي الإخلاص والمعوذتين والفاتحة', surah: 112, page: 604, type: 'مراجعة' },
    ],
  },
  {
    id: 'halqa-itqan',
    name: 'حلقة الإتقان لتثبيت المحفوظ',
    track: 'مراجعة وتثبيت',
    audience: 'رجال',
    teacher: 'الشيخ إبراهيم الحسيني',
    teacherBio: 'معلم قرآن كريم وخبرة ١٥ عاماً في التحفيظ',
    schedule: 'يومياً عدا الجمعة — بعد صلاة المغرب',
    timeSlot: 'المغرب',
    level: 'متقدم — مراجعة نصف جزء يومياً',
    capacity: 12,
    enrolledCount: 9,
    description:
      'مخصصة للحفاظ وطلبة الحلقات الراغبين في تعاهد القرآن وتثبيت المتشابهات وفق منهجية «الحصون الخمسة» في المراجعة.',
    syllabus: [
      { id: 'i1', day: 'السبت – الأحد', target: 'مراجعة سورة الكهف كاملة (صفحة ٢٩٣)', surah: 18, page: 293, type: 'مراجعة' },
      { id: 'i2', day: 'الإثنين – الثلاثاء', target: 'مراجعة سورة يس والصافات (صفحة ٤٤٠)', surah: 36, page: 440, type: 'مراجعة' },
      { id: 'i3', day: 'الأربعاء – الخميس', target: 'اختبار متشابهات الجزء الثامن والعشرين', surah: 58, page: 542, type: 'اختبار' },
    ],
  },
  {
    id: 'halqa-tajweed',
    name: 'حلقة الماهر بالقرآن لتصحيح التلاوة',
    track: 'تجويد وتصحيح تلاوة',
    audience: 'رجال',
    teacher: 'الشيخ محمد عبد الرحمن الأزهري',
    teacherBio: 'مُجاز بروايتي حفص وشعبة عن عاصم',
    schedule: 'الأحد والأربعاء — بعد صلاة العشاء',
    timeSlot: 'العشاء',
    level: 'جميع المستويات — تطبيق عملي لأحكام التجويد',
    capacity: 20,
    enrolledCount: 14,
    description:
      'تلاوة تطبيقية وتصحيح مباشر للنطق ومخارج الحروف والصفات وأحكام النون الساكنة والتنوين والمدود من المصحف الشريف.',
    syllabus: [
      { id: 't1', day: 'الأحد', target: 'إتقان سورة الفاتحة ومخارج الحروف (صفحة ١)', surah: 1, page: 1, type: 'تجويد' },
      { id: 't2', day: 'الأربعاء', target: 'أحكام المدود والوقف في سورة الرحمن (صفحة ٥٣١)', surah: 55, page: 531, type: 'تجويد' },
    ],
  },
  {
    id: 'halqa-ashbal',
    name: 'حلقة براعم وأشبال القرآن',
    track: 'الناشئة والأشبال',
    audience: 'ناشئة',
    teacher: 'الأستاذ معاذ السالم',
    teacherBio: 'متخصص في تعليم القرآن الكريم للناشئة',
    schedule: 'السبت، الإثنين، الأربعاء — ٤:٠٠ عصراً',
    timeSlot: 'العصر',
    level: 'الأعمار ٧ إلى ١٤ سنة — التلقين والتكرار',
    capacity: 14,
    enrolledCount: 10,
    description:
      'بيئة محفّزة ومحبّبة للناشئة تجمع بين التلقين الجماعي وغرس حب كتاب الله والآداب القرآنية مع لوحة تشجيع أسبوعية.',
    syllabus: [
      { id: 'a1', day: 'السبت', target: 'سورة الأعلى والغاشية (صفحة ٥٩١)', surah: 87, page: 591, type: 'تلقين' },
      { id: 'a2', day: 'الإثنين', target: 'سورة الضحى والشرح (صفحة ٥٩٦)', surah: 93, page: 596, type: 'تلقين' },
      { id: 'a3', day: 'الأربعاء', target: 'مراجعة مسابقة الأسبوع — قصار السور (صفحة ٦٠٢)', surah: 106, page: 602, type: 'مراجعة' },
    ],
  },
  {
    id: 'halqa-ijazah',
    name: 'مقرأة الإجازة والسند المتصل',
    track: 'الإجازة والسند',
    audience: 'نساء',
    teacher: 'الشيخة فاطمة الزهراء المقرئة',
    teacherBio: 'مسندة برواية حفص عن عاصم بسند متصل',
    schedule: 'الإثنين والخميس — ٩:٠٠ صباحاً',
    timeSlot: 'الصباح',
    level: 'للحافظات المتقنات — ختمة عرض كامل',
    capacity: 8,
    enrolledCount: 6,
    description:
      'ختمة إقراء وعرض كامل لكتاب الله غيباً بالتجويد المتقن ومراعاة الوقف والابتداء، تؤهل لمنح الإجازة بالسند المتصل.',
    syllabus: [
      { id: 'j1', day: 'الإثنين', target: 'عرض سورة آل عمران — الجزء الثالث (صفحة ٥٠)', surah: 3, page: 50, type: 'إقراء' },
      { id: 'j2', day: 'الخميس', target: 'عرض سورة النساء — الجزء الرابع (صفحة ٧٧)', surah: 4, page: 77, type: 'إقراء' },
    ],
  },
];

export const INITIAL_TASMEE_LOGS = [
  {
    id: 'log-1',
    halqaId: 'halqa-nafi',
    studentName: 'أحمد محمود',
    surahName: 'سُورَةُ البَقَرَةِ',
    range: 'الآيات ١ – ٢٥',
    grade: 'ممتاز',
    date: 'اليوم',
    notes: 'إتقان رائع في الغنن والمد المنفصل، بارك الله فيك.',
  },
  {
    id: 'log-2',
    halqaId: 'halqa-noor',
    studentName: 'مريم عبد الله',
    surahName: 'سُورَةُ المُلۡكِ',
    range: 'الآيات ١ – ١٥',
    grade: 'ممتاز',
    date: 'أمس',
    notes: 'حفظ متين وتلاوة خاشعة، يُنصح بتثبيت الآية ١٢.',
  },
  {
    id: 'log-3',
    halqaId: 'halqa-itqan',
    studentName: 'يوسف كريم',
    surahName: 'سُورَةُ الكَهۡفِ',
    range: 'الآيات ١ – ٥٠',
    grade: 'جيد جداً',
    date: 'قبل يومين',
    notes: 'مراجعة ممتازة، يُراعى ضبط الوقف عند الآية ٢٢.',
  },
];
