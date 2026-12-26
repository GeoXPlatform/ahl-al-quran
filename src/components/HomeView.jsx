import { useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  Calendar,
  CheckCircle2,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { DAILY_VERSE_REFS, QUICK_SURAH_NUMBERS } from '../data/halaqatData';
import { toArabicDigits } from '../utils/arabic';
import { AyahEndMark, RubElHizbEmblem } from './Ornaments';

export default function HomeView({
  quranData,
  lastRead,
  bookmarks,
  dailyWird,
  onIncrementWird,
  onResetWird,
  memorizedSurahs,
  halaqat,
  enrolledIds,
  onOpenMushaf,
  onNavigate,
  onSelectHalqa,
}) {
  const dailyVerse = useMemo(() => {
    if (!quranData) return null;
    const dayIdx = new Date().getDate() % DAILY_VERSE_REFS.length;
    const ref = DAILY_VERSE_REFS[dayIdx];
    const surah = quranData.surahs[ref.surah - 1];
    const ayah = surah?.ayahs[ref.ayah - 1];
    if (!surah || !ayah) return null;
    return { surah, ayah, reflection: ref.reflection };
  }, [quranData]);

  const quickSurahs = useMemo(() => {
    if (!quranData) return [];
    return QUICK_SURAH_NUMBERS.map((num) => quranData.surahs[num - 1]).filter(Boolean);
  }, [quranData]);

  const lastSurah = quranData?.surahs[(lastRead?.surah || 1) - 1];
  const wirdPct = Math.min(100, Math.round((dailyWird.done / dailyWird.goal) * 100));
  const memorizedCount = Object.values(memorizedSurahs).filter((s) => s === 'memorized').length;

  return (
    <div className="home-stack">
      {/* Noble Hadith Hero */}
      <section className="hero-banner" aria-label="الترحيب">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-inner">
          <div>
            <div className="hero-kicker">
              <RubElHizbEmblem size={18} color="#E8C97E" />
              <span>منصة قرآنية متكاملة للتلاوة والحفظ وحلقات الذكر</span>
            </div>
            <h1 className="hero-title">أهل القرآن وخاصته</h1>
            <p className="hero-hadith">
              «إِنَّ لِلَّهِ أَهْلِينَ مِنَ النَّاسِ، قَالُوا: يَا رَسُولَ اللَّهِ، مَنْ هُمْ؟ قَالَ: هُمْ
              أَهْلُ الْقُرْآنِ، أَهْلُ اللَّهِ وَخَاصَّتُهُ»
            </p>
            <div className="hero-hadith-ref">حديث شريف — رواه أحمد وابن ماجه</div>
            <div className="hero-cta-row">
              <button
                id="hero-open-mushaf"
                type="button"
                className="hero-cta-primary"
                onClick={() => onOpenMushaf({ page: lastRead.page, surah: lastRead.surah })}
              >
                <BookOpen size={19} />
                <span>افتح المصحف الشريف</span>
              </button>
              <button
                id="hero-open-halaqat"
                type="button"
                className="hero-cta-outline"
                onClick={() => onNavigate('halaqat')}
              >
                <Users size={18} />
                <span>تصفح حلقات التحفيظ</span>
              </button>
            </div>
          </div>

          <div className="hero-resume-card">
            <div className="hero-resume-label">
              <span>تابع القراءة من حيث توقفت</span>
              <Bookmark size={15} />
            </div>
            <h2 className="hero-resume-surah">
              {lastSurah ? lastSurah.name : 'سُورَةُ ٱلْفَاتِحَةِ'}
            </h2>
            <div className="hero-resume-meta">
              صفحة {toArabicDigits(lastRead.page || 1)} من ٦٠٤ • الجزء{' '}
              {toArabicDigits(lastRead.juz || 1)}
            </div>
            <button
              type="button"
              className="btn btn-gold"
              style={{ width: '100%' }}
              onClick={() => onOpenMushaf({ page: lastRead.page || 1, surah: lastRead.surah || 1 })}
            >
              <span>متابعة التلاوة</span>
              <ArrowLeft size={16} />
            </button>

            <div className="hero-stats-strip">
              <div className="hero-mini-stat">
                <strong>{toArabicDigits(memorizedCount)}</strong>
                <span>سورة محفوظة</span>
              </div>
              <div className="hero-mini-stat">
                <strong>{toArabicDigits(enrolledIds.length)}</strong>
                <span>حلقات مسجلة</span>
              </div>
              <div className="hero-mini-stat">
                <strong>{toArabicDigits(bookmarks.length)}</strong>
                <span>فواصل محفوظة</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Verse of the Day & Daily Wird */}
      <section className="home-two-col" aria-label="آية اليوم والورد اليومي">
        <article className="verse-spotlight">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="badge badge-gold">
              <Sparkles size={13} />
              <span>آية وتدبر</span>
            </span>
            {dailyVerse && (
              <span style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                {dailyVerse.surah.name} • الآية {toArabicDigits(dailyVerse.ayah.i)}
              </span>
            )}
          </div>

          {dailyVerse ? (
            <>
              <div className="verse-spotlight-text quran-text">
                {dailyVerse.ayah.t}
                <AyahEndMark number={dailyVerse.ayah.i} isSajdah={dailyVerse.ayah.s} />
              </div>
              <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-secondary)', textAlign: 'center' }}>
                {dailyVerse.reflection}
              </p>
              <div className="verse-spotlight-footer">
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  النص بالرسم العثماني الموثّق (مصحف المدينة المنورة)
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() =>
                    onOpenMushaf({
                      page: dailyVerse.ayah.p,
                      surah: dailyVerse.surah.n,
                      ayahGlobal: dailyVerse.ayah.n,
                    })
                  }
                >
                  <span>اقرأ في سياقها بالمصحف</span>
                  <ArrowLeft size={14} />
                </button>
              </div>
            </>
          ) : (
            <p style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>جارٍ تحميل المصحف الشريف...</p>
          )}
        </article>

        <article className="card wird-card">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <span className="badge badge-emerald">الورد اليومي</span>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--emerald-800)' }}>
                {toArabicDigits(wirdPct)}٪
              </span>
            </div>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.18rem' }}>
              أنجزت {toArabicDigits(dailyWird.done)} من {toArabicDigits(dailyWird.goal)} صفحات اليوم
            </h2>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
              «أحبُّ الأعمالِ إلى اللهِ أدومُها وإن قلَّ» — حافظ على وردك اليومي من التلاوة والمراجعة.
            </p>
            <div className="progress-track" aria-label="نسبة إنجاز الورد اليومي">
              <div className="progress-fill" style={{ width: `${wirdPct}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={onIncrementWird}
            >
              {dailyWird.done >= dailyWird.goal ? <CheckCircle2 size={17} /> : <Plus size={17} />}
              <span>
                {dailyWird.done >= dailyWird.goal ? 'تم إتمام الورد — زد صفحة' : 'سجّل إتمام صفحة'}
              </span>
            </button>
            {dailyWird.done > 0 && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={onResetWird}>
                تصفير
              </button>
            )}
          </div>
        </article>
      </section>

      {/* Quick Access Surahs */}
      <section aria-label="سور مختارة للتلاوة السريعة">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <BookOpen size={20} color="var(--emerald-700)" />
              <span>تلاوة سريعة لسور مختارة</span>
            </h2>
            <p className="section-sub">انتقل مباشرة إلى المصحف الشريف الكامل بالرسم العثماني</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('mushaf')}>
            <span>فهرس السور الكامل (١١٤)</span>
            <ArrowLeft size={16} />
          </button>
        </div>

        <div className="quick-surahs-grid">
          {quickSurahs.map((s) => (
            <button
              key={s.n}
              type="button"
              className="quick-surah-tile"
              onClick={() => onOpenMushaf({ page: s.firstPage, surah: s.n })}
            >
              <div>
                <div className="quick-surah-name">{s.name}</div>
                <div className="quick-surah-meta">
                  {s.type} • {toArabicDigits(s.count)} آية • ص {toArabicDigits(s.firstPage)}
                </div>
              </div>
              <span className="quick-surah-num">{toArabicDigits(s.n)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Halaqat Preview */}
      <section aria-label="حلقات تحفيظ القرآن النشطة">
        <div className="section-head">
          <div>
            <h2 className="section-title">
              <Users size={20} color="var(--emerald-700)" />
              <span>حلقات تحفيظ القرآن النشطة</span>
            </h2>
            <p className="section-sub">انضم إلى حلقات الحفظ والمراجعة وتصحيح التلاوة بإشراف معلمين مجازين</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('halaqat')}>
            <span>عرض جميع الحلقات ({toArabicDigits(halaqat.length)})</span>
            <ArrowLeft size={16} />
          </button>
        </div>

        <div className="halaqat-grid">
          {halaqat.slice(0, 3).map((h) => {
            const isEnrolled = enrolledIds.includes(h.id);
            return (
              <article key={h.id} className="card halqa-card">
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>
                    <span className="badge badge-emerald">{h.track}</span>
                    <span className="badge badge-gold">{h.audience}</span>
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: '1.12rem' }}>{h.name}</h3>
                  <div className="halqa-meta-list">
                    <div className="halqa-meta-row">
                      <Users size={15} color="var(--gold-600)" />
                      <span>{h.teacher}</span>
                    </div>
                    <div className="halqa-meta-row">
                      <Calendar size={15} color="var(--gold-600)" />
                      <span>{h.schedule}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    {toArabicDigits(h.enrolledCount)} / {toArabicDigits(h.capacity)} طالب
                  </span>
                  <button
                    type="button"
                    className={`btn btn-sm ${isEnrolled ? 'btn-gold' : 'btn-primary'}`}
                    onClick={() => onSelectHalqa(h.id)}
                  >
                    <span>{isEnrolled ? 'دخول الحلقة' : 'التفاصيل والتسجيل'}</span>
                    <ArrowLeft size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
