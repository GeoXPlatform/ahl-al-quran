import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Mic, Repeat } from 'lucide-react';
import { toArabicDigits } from '../utils/arabic';
import RecitationSessionBox from './RecitationSessionBox';
import { formatAssignmentSummary } from './TeacherAdminView';

export default function HifzTrainerView({
  quranData,
  currentUser,
  liveSession,
  memorizedSurahs,
  onCycleSurahStatus,
  onRecordProgress,
}) {
  const [sourceMode, setSourceMode] = useState('custom'); // 'wird' | 'custom'
  const [selectedSurahNum, setSelectedSurahNum] = useState(112);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(4);
  const [progressFilter, setProgressFilter] = useState('all');

  const surah = quranData?.surahs[selectedSurahNum - 1] || null;

  const assignedObj = currentUser?.assignment || liveSession?.todayAssignment;

  const ayahEntries = useMemo(() => {
    if (!quranData) return [];
    if (sourceMode === 'wird' && assignedObj) {
      if (assignedObj.mode === 'pages') {
        const res = [];
        for (const s of quranData.surahs) {
          for (const a of s.ayahs) {
            if (a.p >= assignedObj.fromPage && a.p <= assignedObj.toPage) {
              res.push({ surah: s, ayah: a });
            }
          }
        }
        return res.slice(0, 30);
      }
      const s = quranData.surahs[(assignedObj.surahNum || 1) - 1];
      if (!s) return [];
      const st = Math.max(1, Math.min(s.count, assignedObj.fromAyah || 1));
      const en = Math.max(st, Math.min(s.count, assignedObj.toAyah || Math.min(s.count, 10)));
      return s.ayahs.slice(st - 1, en).map((a) => ({ surah: s, ayah: a }));
    }

    if (!surah) return [];
    const start = Math.max(1, Math.min(fromAyah, surah.count));
    const end = Math.max(start, Math.min(toAyah, surah.count));
    return surah.ayahs.slice(start - 1, end).map((a) => ({ surah, ayah: a }));
  }, [quranData, sourceMode, assignedObj, surah, fromAyah, toAyah]);

  const wirdTitle =
    sourceMode === 'wird' && assignedObj
      ? formatAssignmentSummary(assignedObj, quranData)
      : surah
        ? `${surah.name} — الآيات ${toArabicDigits(fromAyah)} إلى ${toArabicDigits(toAyah)}`
        : '';

  const hifzStats = useMemo(() => {
    if (!quranData) return { surahsDone: 0, ayahsDone: 0, pct: 0 };
    let surahsDone = 0;
    let ayahsDone = 0;
    for (const s of quranData.surahs) {
      if (memorizedSurahs[s.n] === 'memorized') {
        surahsDone += 1;
        ayahsDone += s.count;
      }
    }
    return { surahsDone, ayahsDone, pct: Math.round((ayahsDone / quranData.totalAyahs) * 100) };
  }, [quranData, memorizedSurahs]);

  const progressSurahs = useMemo(() => {
    if (!quranData) return [];
    return quranData.surahs.filter((s) => {
      const st = memorizedSurahs[s.n] || 'none';
      return progressFilter === 'all' ? true : st === progressFilter;
    });
  }, [quranData, memorizedSurahs, progressFilter]);

  if (!quranData || !surah) return null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="halaqat-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f', marginBottom: 8 }}>
            <Mic size={14} />
            <span>التسميع الصوتي الذكي والمراجعة</span>
          </span>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem', fontFamily: 'var(--font-editorial)' }}>
            اختبار الحفظ بالصوت ({toArabicDigits(3)} محاولات)
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.85)', fontSize: '0.88rem', maxWidth: '64ch' }}>
            عند الخطأ تهتز الخانة دون إظهار الكلمة ولك ٣ محاولات؛ وبعدها تظهر الكلمة وتُحفظ الآية بالأحمر للمراجعة مع حساب نسبة الإنجاز والوقت.
          </p>
        </div>

        <div className="segmented" style={{ background: 'rgba(255,255,255,0.12)', borderColor: 'rgba(232,203,132,0.35)' }}>
          <button
            type="button"
            className={`segmented-btn ${sourceMode === 'wird' ? 'active' : ''}`}
            style={sourceMode !== 'wird' ? { color: '#faf5e8' } : undefined}
            onClick={() => setSourceMode('wird')}
          >
            وردي المحدد من الأدمن
          </button>
          <button
            type="button"
            className={`segmented-btn ${sourceMode === 'custom' ? 'active' : ''}`}
            style={sourceMode !== 'custom' ? { color: '#faf5e8' } : undefined}
            onClick={() => setSourceMode('custom')}
          >
            اختيار سورة حرة
          </button>
        </div>
      </section>

      <section className="card" style={{ padding: 18 }}>
        {sourceMode === 'custom' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, marginBottom: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                السورة
              </label>
              <select
                className="select"
                value={selectedSurahNum}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  const s = quranData.surahs[n - 1];
                  setSelectedSurahNum(n);
                  setFromAyah(1);
                  setToAyah(Math.min(s?.count || 7, 7));
                }}
              >
                {quranData.surahs.map((s) => (
                  <option key={s.n} value={s.n}>
                    {toArabicDigits(s.n)}. {s.name} ({toArabicDigits(s.count)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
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
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                إلى الآية
              </label>
              <input
                type="number"
                min={fromAyah}
                max={surah.count}
                className="input"
                value={toAyah}
                onChange={(e) => setToAyah(Math.max(fromAyah, Math.min(surah.count, Number(e.target.value) || fromAyah)))}
              />
            </div>
          </div>
        )}

        <RecitationSessionBox
          quranData={quranData}
          ayahEntries={ayahEntries}
          wirdTitle={wirdTitle}
          onProgressUpdate={(progress) => {
            if (currentUser?.id && sourceMode === 'wird') {
              onRecordProgress?.(currentUser.id, progress, wirdTitle);
            }
          }}
        />
      </section>

      {/* 114-Surah Memorization Progress Map */}
      <section className="card" style={{ padding: 18 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="section-title">
              <Repeat size={18} color="var(--emerald-700)" />
              <span>خريطة حفظ السور ({toArabicDigits(hifzStats.surahsDone)} / ١١٤)</span>
            </h2>
            <p className="section-sub">اضغط على أي سورة لتحديث حالتها</p>
          </div>
          <div className="filter-pills">
            {[
              { id: 'all', label: 'الكل' },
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
        <div className="progress-track" style={{ marginBottom: 12 }}>
          <div className="progress-fill" style={{ width: `${hifzStats.pct}%` }} />
        </div>
        <div className="surah-progress-grid">
          {progressSurahs.map((s) => {
            const st = memorizedSurahs[s.n] || 'none';
            return (
              <button key={s.n} type="button" className={`surah-status-chip ${st}`} onClick={() => onCycleSurahStatus(s.n)}>
                <div>
                  <div style={{ fontFamily: 'var(--font-editorial)', fontWeight: 700, fontSize: '0.98rem' }}>
                    {s.name}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {toArabicDigits(s.count)} آية • {st === 'memorized' ? 'محفوظة' : st === 'in-progress' ? 'قيد الحفظ' : 'غير محددة'}
                  </div>
                </div>
                {st === 'memorized' ? (
                  <CheckCircle2 size={16} color="var(--status-success-ink)" />
                ) : st === 'in-progress' ? (
                  <Clock size={15} color="var(--status-warn-ink)" />
                ) : (
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{toArabicDigits(s.n)}</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
