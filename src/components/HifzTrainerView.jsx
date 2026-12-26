import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { RECITERS } from '../data/halaqatData';
import { getAyahAudioUrl, toArabicDigits } from '../utils/arabic';
import { AyahEndMark, BismillahBanner, SurahHeaderBanner } from './Ornaments';

export default function HifzTrainerView({
  quranData,
  memorizedSurahs,
  onCycleSurahStatus,
}) {
  const [selectedSurahNum, setSelectedSurahNum] = useState(112); // Default: Surah Al-Ikhlas
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(4);
  const [hideMode, setHideMode] = useState('half'); // 'none' | 'half' | 'all'
  const [revealedKeys, setRevealedKeys] = useState({});

  // Audio Loop Trainer state
  const audioRef = useRef(null);
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [loopTarget, setLoopTarget] = useState(3);
  const [loopPlaying, setLoopPlaying] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(1);

  const [progressFilter, setProgressFilter] = useState('all'); // 'all' | 'memorized' | 'in-progress'

  const surah = quranData?.surahs[selectedSurahNum - 1] || null;

  useEffect(() => {
    if (!surah) return;
    setFromAyah(1);
    setToAyah(Math.min(surah.count, 10));
    setRevealedKeys({});
    setLoopPlaying(false);
    setActiveIdx(0);
    setCurrentCycle(1);
  }, [selectedSurahNum, surah]);

  const practiceAyahs = useMemo(() => {
    if (!surah) return [];
    const start = Math.max(1, Math.min(fromAyah, surah.count));
    const end = Math.max(start, Math.min(toAyah, surah.count));
    return surah.ayahs.slice(start - 1, end);
  }, [surah, fromAyah, toAyah]);

  // Audio loop controller
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !practiceAyahs.length) return;
    if (!loopPlaying) {
      audio.pause();
      return;
    }
    const current = practiceAyahs[activeIdx];
    if (!current) return;
    const url = getAyahAudioUrl(reciterId, current.n);
    if (audio.src !== url) audio.src = url;
    audio.play().catch(() => setLoopPlaying(false));
  }, [loopPlaying, activeIdx, reciterId, practiceAyahs]);

  function handleLoopEnded() {
    if (activeIdx + 1 < practiceAyahs.length) {
      setActiveIdx((i) => i + 1);
    } else if (currentCycle < loopTarget) {
      setCurrentCycle((c) => c + 1);
      setActiveIdx(0);
    } else {
      setLoopPlaying(false);
      setCurrentCycle(1);
      setActiveIdx(0);
    }
  }

  function toggleReveal(key) {
    setRevealedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  // Hifz Progress statistics across all 114 Surahs / 6,236 Ayahs
  const stats = useMemo(() => {
    if (!quranData) return { surahsDone: 0, ayahsDone: 0, pct: 0 };
    let surahsDone = 0;
    let ayahsDone = 0;
    for (const s of quranData.surahs) {
      if (memorizedSurahs[s.n] === 'memorized') {
        surahsDone += 1;
        ayahsDone += s.count;
      }
    }
    return {
      surahsDone,
      ayahsDone,
      pct: Math.round((ayahsDone / quranData.totalAyahs) * 100),
    };
  }, [quranData, memorizedSurahs]);

  const progressSurahs = useMemo(() => {
    if (!quranData) return [];
    return quranData.surahs.filter((s) => {
      const st = memorizedSurahs[s.n] || 'none';
      if (progressFilter === 'all') return true;
      return st === progressFilter;
    });
  }, [quranData, memorizedSurahs, progressFilter]);

  if (!quranData || !surah) {
    return null;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <audio ref={audioRef} onEnded={handleLoopEnded} />

      {/* Header */}
      <section className="halaqat-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f', marginBottom: 8 }}>
            <Sparkles size={14} />
            <span>أدوات رفيق الحفظ والتثبيت</span>
          </span>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.7rem', fontFamily: 'var(--font-editorial)' }}>
            مُساعد حفظ القرآن الكريم والاختبار الذاتي
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.84)', fontSize: '0.92rem' }}>
            اختبر حفظك بإخفاء الكلمات أو الآيات، واستمع للتلقين والتكرار الصوتي بنص المصحف العثماني الموثّق.
          </p>
        </div>

        <div style={{ textAlign: 'center', minWidth: 170 }}>
          <div style={{ fontSize: '2rem', fontWeight: 700, color: '#f3d78f' }}>
            {toArabicDigits(stats.pct)}٪
          </div>
          <div style={{ fontSize: '0.82rem', color: 'rgba(250, 245, 232, 0.8)' }}>
            {toArabicDigits(stats.surahsDone)} سورة • {toArabicDigits(stats.ayahsDone)} آية محفوظة
          </div>
        </div>
      </section>

      {/* Practice & Loop Controls */}
      <section className="card" style={{ padding: 22 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              اختر السورة
            </label>
            <select
              className="select"
              value={selectedSurahNum}
              onChange={(e) => setSelectedSurahNum(Number(e.target.value))}
            >
              {quranData.surahs.map((s) => (
                <option key={s.n} value={s.n}>
                  {toArabicDigits(s.n)}. {s.name} ({toArabicDigits(s.count)} آية)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              من الآية
            </label>
            <input
              type="number"
              min={1}
              max={surah.count}
              className="input"
              value={fromAyah}
              onChange={(e) => setFromAyah(Math.max(1, Math.min(surah.count, Number(e.target.value) || 1)))}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              إلى الآية
            </label>
            <input
              type="number"
              min={fromAyah}
              max={surah.count}
              className="input"
              value={toAyah}
              onChange={(e) =>
                setToAyah(Math.max(fromAyah, Math.min(surah.count, Number(e.target.value) || fromAyah)))
              }
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              القارئ للتلقين
            </label>
            <select
              className="select"
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value)}
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              تكرار المقطع
            </label>
            <select
              className="select"
              value={loopTarget}
              onChange={(e) => setLoopTarget(Number(e.target.value))}
            >
              {[1, 3, 5, 7, 10].map((c) => (
                <option key={c} value={c}>
                  {toArabicDigits(c)} مرات
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode & Playback Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div className="segmented" role="group" aria-label="وضع الإخفاء والاختبار">
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'none' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('none');
                setRevealedKeys({});
              }}
            >
              <Eye size={14} />
              <span>إظهار كامل</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'half' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('half');
                setRevealedKeys({});
              }}
            >
              <EyeOff size={14} />
              <span>إخفاء كلمات للتسميع</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'all' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('all');
                setRevealedKeys({});
              }}
            >
              <EyeOff size={14} />
              <span>إخفاء الآيات كاملة</span>
            </button>
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                if (loopPlaying) {
                  setLoopPlaying(false);
                } else {
                  setActiveIdx(0);
                  setCurrentCycle(1);
                  setLoopPlaying(true);
                }
              }}
            >
              {loopPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>
                {loopPlaying
                  ? `إيقاف (الدورة ${toArabicDigits(currentCycle)}/${toArabicDigits(loopTarget)})`
                  : 'بدء التلقين والتكرار'}
              </span>
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setRevealedKeys({})}
              title="إعادة إخفاء الكلمات المختبرة"
            >
              <RotateCcw size={14} />
              <span>إعادة الاختبار</span>
            </button>
          </div>
        </div>

        {/* Interactive Authentic Uthmani Practice Mushaf Box */}
        <div className="mushaf-page-outer">
          <div className="mushaf-page-inner">
            <SurahHeaderBanner
              name={surah.name}
              type={surah.type}
              count={surah.count}
              number={surah.n}
            />
            {fromAyah === 1 && surah.hasBasmalah && (
              <BismillahBanner basmalah={quranData.basmalah} />
            )}

            <div className="mushaf-flow quran-text" style={{ fontSize: '30px' }}>
              {practiceAyahs.map((ayah, idx) => {
                const isActiveAudio = loopPlaying && activeIdx === idx;
                const words = ayah.t.split(' ');
                const ayahKey = `ayah-${ayah.n}`;
                const ayahRevealed = revealedKeys[ayahKey];

                return (
                  <span
                    key={ayah.n}
                    className={`mushaf-ayah-inline ${isActiveAudio ? 'playing' : ''}`}
                  >
                    {hideMode === 'none' && ayah.t}

                    {hideMode === 'all' && (
                      <span
                        role="button"
                        tabIndex={0}
                        className={`hidden-word ${ayahRevealed ? 'revealed' : ''}`}
                        onClick={() => toggleReveal(ayahKey)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleReveal(ayahKey);
                          }
                        }}
                        title="اضغط لكشف الآية والتحقق من حفظك"
                      >
                        {ayah.t}
                      </span>
                    )}

                    {hideMode === 'half' &&
                      words.map((word, wIdx) => {
                        const shouldHide = wIdx % 2 === 1;
                        const wKey = `${ayah.n}-${wIdx}`;
                        if (!shouldHide) return <span key={wKey}>{word} </span>;
                        return (
                          <span key={wKey}>
                            <span
                              role="button"
                              tabIndex={0}
                              className={`hidden-word ${revealedKeys[wKey] ? 'revealed' : ''}`}
                              onClick={() => toggleReveal(wKey)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  toggleReveal(wKey);
                                }
                              }}
                              title="اضغط لكشف الكلمة"
                            >
                              {word}
                            </span>{' '}
                          </span>
                        );
                      })}

                    <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                  </span>
                );
              })}
            </div>

            {hideMode !== 'none' && (
              <p style={{ textAlign: 'center', fontSize: '0.82rem', color: 'var(--ink-muted)', margin: '12px 0 0' }}>
                اضغط على أي موضع مُخفى لكشف النص العثماني الأصلي والتحقق من دقة حفظك.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 114-Surah Memorization Map */}
      <section className="card" style={{ padding: 22 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">
              <Repeat size={19} color="var(--emerald-700)" />
              <span>خريطة متابعة حفظ السور (١١٤ سورة)</span>
            </h2>
            <p className="section-sub">
              اضغط على أي سورة لتغيير حالتها: لم تبدأ ← قيد الحفظ ← محفوظة بالكامل
            </p>
          </div>

          <div className="filter-pills">
            {[
              { id: 'all', label: 'الكل (١١٤)' },
              { id: 'memorized', label: 'المحفوظة' },
              { id: 'in-progress', label: 'قيد الحفظ' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                className={`filter-pill ${progressFilter === f.id ? 'active' : ''}`}
                onClick={() => setProgressFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="progress-track" style={{ marginBottom: 16 }}>
          <div className="progress-fill" style={{ width: `${stats.pct}%` }} />
        </div>

        <div className="surah-progress-grid">
          {progressSurahs.map((s) => {
            const st = memorizedSurahs[s.n] || 'none';
            return (
              <button
                key={s.n}
                type="button"
                className={`surah-status-chip ${st}`}
                onClick={() => onCycleSurahStatus(s.n)}
              >
                <div>
                  <div style={{ fontFamily: 'var(--font-editorial)', fontWeight: 700, fontSize: '1.02rem' }}>
                    {s.name}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                    {toArabicDigits(s.count)} آية •{' '}
                    {st === 'memorized' ? 'محفوظة' : st === 'in-progress' ? 'قيد الحفظ' : 'غير محددة'}
                  </div>
                </div>
                {st === 'memorized' ? (
                  <CheckCircle2 size={17} color="var(--status-success-ink)" />
                ) : st === 'in-progress' ? (
                  <Clock size={16} color="var(--status-warn-ink)" />
                ) : (
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {toArabicDigits(s.n)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
