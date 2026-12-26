import { useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Bookmark,
  CheckCircle2,
  Mic,
  Plus,
  Radio,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { DAILY_VERSE_REFS, QUICK_SURAH_NUMBERS } from '../data/halaqatData';
import { getFirstArabicLetter, toArabicDigits } from '../utils/arabic';
import { ColoredQuranText } from './ColoredQuranText';
import { AyahEndMark, RubElHizbEmblem } from './Ornaments';
import { formatAssignmentSummary } from './TeacherAdminView';

export default function HomeView({
  quranData,
  lastRead,
  bookmarks,
  dailyWird,
  onIncrementWird,
  onResetWird,
  memorizedSurahs,
  students,
  liveSession,
  onOpenMushaf,
  onNavigate,
  onAdminClick,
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

  const activeQueue = (liveSession?.queue || []).filter((q) => q.status !== 'done');
  const activeEntry = activeQueue.find((q) => q.status === 'active');
  const activeStudent = students.find((s) => s.id === activeEntry?.studentId);

  return (
    <div className="home-stack">
      {/* Noble Hadith Hero */}
      <section className="hero-banner" aria-label="الترحيب">
        <div className="hero-pattern" aria-hidden="true" />
        <div className="hero-inner">
          <div>
            <div className="hero-kicker">
              <RubElHizbEmblem size={18} color="#E8C97E" />
              <span>منصة قرآنية متكاملة للتلاوة والحفظ وحلقات الذكر المباشرة</span>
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
                <BookOpen size={18} />
                <span>افتح المصحف الشريف</span>
              </button>
              <button
                id="hero-open-halaqat"
                type="button"
                className="hero-cta-outline"
                onClick={() => onNavigate('halaqat')}
              >
                <Radio size={17} />
                <span>دخول الحلقة المباشرة</span>
              </button>
              <button
                type="button"
                className="hero-cta-outline"
                onClick={() => onNavigate('hifz')}
              >
                <Mic size={17} />
                <span>اختبار التسميع بالصوت</span>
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
                <strong>{toArabicDigits(activeQueue.length)}</strong>
                <span>في دور الحلقة</span>
              </div>
              <div className="hero-mini-stat">
                <strong>{toArabicDigits(bookmarks.length)}</strong>
                <span>فواصل محفوظة</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Halqa Quick Status Card */}
      <section className="card" style={{ padding: 20, borderColor: 'var(--border-gold)' }} aria-label="حالة الحلقة المباشرة">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            {activeStudent ? (
              <span className="participant-avatar lg" style={{ background: activeStudent.color }}>
                {getFirstArabicLetter(activeStudent.name)}
              </span>
            ) : (
              <span className="brand-emblem">
                <Users size={20} color="#E8C97E" />
              </span>
            )}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                <span className={`badge ${liveSession.isOpen ? 'badge-emerald' : 'badge-neutral'}`}>
                  <Radio size={12} />
                  <span>{liveSession.isOpen ? 'الحلقة مفتوحة الآن' : 'الحلقة غير نشطة'}</span>
                </span>
                <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  بإشراف {liveSession.teacherName}
                </span>
              </div>
              <h2 style={{ margin: '0 0 3px', fontSize: '1.15rem', fontFamily: 'var(--font-editorial)' }}>
                {liveSession.title}
              </h2>
              <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                {activeStudent
                  ? `الدور الآن على: ${activeStudent.name} • `
                  : ''}
                ورد اليوم: {formatAssignmentSummary(liveSession.todayAssignment, quranData)}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('halaqat')}>
              <Users size={15} />
              <span>دخول الحلقة وحجز الدور</span>
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => (onAdminClick ? onAdminClick() : onNavigate('admin'))}>
              <ShieldCheck size={15} />
              <span>لوحة الأدمن</span>
            </button>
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
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                {dailyVerse.surah.name} • الآية {toArabicDigits(dailyVerse.ayah.i)}
              </span>
            )}
          </div>

          {dailyVerse ? (
            <>
              <div className="verse-spotlight-text quran-text">
                <ColoredQuranText text={dailyVerse.ayah.t} colorize />
                <AyahEndMark number={dailyVerse.ayah.i} isSajdah={dailyVerse.ayah.s} />
              </div>
              <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-secondary)', textAlign: 'center' }}>
                {dailyVerse.reflection}
              </p>
              <div className="verse-spotlight-footer">
                <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  بالرسم العثماني الموثّق مع تلوين التشكيل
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
              <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--emerald-800)' }}>
                {toArabicDigits(wirdPct)}٪
              </span>
            </div>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.14rem' }}>
              أنجزت {toArabicDigits(dailyWird.done)} من {toArabicDigits(dailyWird.goal)} صفحات اليوم
            </h2>
            <p style={{ margin: '0 0 14px', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              «أحبُّ الأعمالِ إلى اللهِ أدومُها وإن قلَّ» — حافظ على وردك اليومي من التلاوة والمراجعة.
            </p>
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${wirdPct}%` }} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={onIncrementWird}>
              {dailyWird.done >= dailyWird.goal ? <CheckCircle2 size={16} /> : <Plus size={16} />}
              <span>{dailyWird.done >= dailyWird.goal ? 'تم الورد — زد صفحة' : 'سجّل إتمام صفحة'}</span>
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
              <BookOpen size={19} color="var(--emerald-700)" />
              <span>تلاوة سريعة لسور مختارة</span>
            </h2>
            <p className="section-sub">انتقل مباشرة إلى المصحف الشريف الكامل بالرسم العثماني الملوّن التشكيل</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => onNavigate('mushaf')}>
            <span>فهرس السور الكامل (١١٤)</span>
            <ArrowLeft size={15} />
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
    </div>
  );
}
