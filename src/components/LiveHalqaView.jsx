import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  LogIn,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JUZ_LIST } from '../data/halaqatData';
import { getFirstArabicLetter, toArabicDigits } from '../utils/arabic';
import RecitationSessionBox, { formatDuration } from './RecitationSessionBox';
import { formatAssignmentSummary } from './TeacherAdminView';

export function resolveAssignmentAyahs(assignment, quranData) {
  if (!assignment || !quranData) return [];

  if (assignment.mode === 'pages') {
    const startP = Math.max(1, Math.min(604, Number(assignment.fromPage) || 1));
    const endP = Math.max(startP, Math.min(604, Number(assignment.toPage) || startP));
    const results = [];
    for (const s of quranData.surahs) {
      for (const a of s.ayahs) {
        if (a.p >= startP && a.p <= endP) results.push({ surah: s, ayah: a });
      }
    }
    return results.slice(0, 35);
  }

  if (assignment.mode === 'juz') {
    const jObj = JUZ_LIST.find((j) => j.number === Number(assignment.juzNum));
    const firstPage = jObj ? jObj.page : 582;
    const results = [];
    for (const s of quranData.surahs) {
      for (const a of s.ayahs) {
        if (a.p >= firstPage && a.p <= Math.min(604, firstPage + 1)) results.push({ surah: s, ayah: a });
      }
    }
    return results.slice(0, 35);
  }

  const surah = quranData.surahs[(assignment.surahNum || 1) - 1];
  if (!surah) return [];
  const start = Math.max(1, Math.min(surah.count, Number(assignment.fromAyah) || 1));
  const end = Math.max(start, Math.min(surah.count, Number(assignment.toAyah) || Math.min(surah.count, 10)));
  return surah.ayahs.slice(start - 1, end).map((a) => ({ surah, ayah: a }));
}

export default function LiveHalqaView({
  quranData,
  currentUser,
  isAdminUnlocked,
  students,
  liveSession,
  onUpdateLiveSession,
  onRecordProgress,
  onOpenAdmin,
}) {
  const [portionScope, setPortionScope] = useState('today'); // 'today' | 'mine'
  const isTeacher = currentUser?.role === 'admin' || isAdminUnlocked;

  const studentMap = useMemo(() => {
    const m = {};
    for (const s of students) m[s.id] = s;
    return m;
  }, [students]);

  const sortedQueue = useMemo(() => {
    return [...(liveSession.queue || [])]
      .filter((entry) => studentMap[entry.studentId])
      .sort((a, b) => a.joinedOrder - b.joinedOrder);
  }, [liveSession.queue, studentMap]);

  const activeEntry = sortedQueue.find((q) => q.status === 'active') || null;
  const nextEntry = sortedQueue.find((q) => q.status === 'waiting') || null;
  const activeStudent = activeEntry ? studentMap[activeEntry.studentId] : null;
  const nextStudent = nextEntry ? studentMap[nextEntry.studentId] : null;

  // Logged-in member's queue entry
  const myQueueEntry =
    currentUser?.role !== 'admin'
      ? sortedQueue.find((q) => q.studentId === currentUser?.id)
      : null;

  const activeWirdAssignment =
    portionScope === 'mine' && currentUser?.assignment
      ? currentUser.assignment
      : liveSession.todayAssignment;

  const wirdAyahs = useMemo(
    () => resolveAssignmentAyahs(activeWirdAssignment, quranData),
    [activeWirdAssignment, quranData]
  );

  const wirdTitle = formatAssignmentSummary(activeWirdAssignment, quranData);

  // Leaderboard ranked by: 1) progressPct desc, 2) accuracyPct desc, 3) elapsedSeconds asc (fastest!)
  const leaderboard = useMemo(() => {
    return [...students]
      .filter((s) => (s.liveProgress?.progressPct || 0) > 0)
      .sort((a, b) => {
        const pa = a.liveProgress || {};
        const pb = b.liveProgress || {};
        if ((pb.progressPct || 0) !== (pa.progressPct || 0)) {
          return (pb.progressPct || 0) - (pa.progressPct || 0);
        }
        if ((pb.accuracyPct || 0) !== (pa.accuracyPct || 0)) {
          return (pb.accuracyPct || 0) - (pa.accuracyPct || 0);
        }
        return (pa.elapsedSeconds || 9999) - (pb.elapsedSeconds || 9999);
      });
  }, [students]);

  function joinQueueNow(studentId) {
    if (!studentId || !studentMap[studentId]?.allowed) return;
    if (liveSession.queue.some((q) => q.studentId === studentId && q.status !== 'done')) return;
    const maxOrder = liveSession.queue.reduce((m, q) => Math.max(m, q.joinedOrder || 0), 0);
    const hasActive = liveSession.queue.some((q) => q.status === 'active');
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });

    onUpdateLiveSession({
      queue: [
        ...liveSession.queue,
        {
          studentId,
          joinedAt: nowTime,
          joinedOrder: maxOrder + 1,
          status: hasActive ? 'waiting' : 'active',
          muted: false,
        },
      ],
    });
  }

  function handleNextTurn() {
    if (!activeEntry && !nextEntry) return;
    onUpdateLiveSession({
      queue: liveSession.queue.map((q) => {
        if (activeEntry && q.studentId === activeEntry.studentId && q.joinedOrder === activeEntry.joinedOrder) {
          return { ...q, status: 'done', muted: true };
        }
        if (nextEntry && q.studentId === nextEntry.studentId && q.joinedOrder === nextEntry.joinedOrder) {
          return { ...q, status: 'active', muted: false };
        }
        return q;
      }),
    });
  }

  function toggleMic(entry) {
    onUpdateLiveSession({
      queue: liveSession.queue.map((q) =>
        q.studentId === entry.studentId && q.joinedOrder === entry.joinedOrder
          ? { ...q, muted: !q.muted }
          : q
      ),
    });
  }

  function muteAllExceptActive() {
    onUpdateLiveSession({
      queue: liveSession.queue.map((q) => ({ ...q, muted: q.status !== 'active' })),
    });
  }

  function setAllMics(muted) {
    onUpdateLiveSession({
      queue: liveSession.queue.map((q) => ({ ...q, muted })),
    });
  }

  if (!quranData) return null;

  const myProgress = currentUser?.role !== 'admin' ? studentMap[currentUser?.id]?.liveProgress : null;
  const myMicMuted = Boolean(myQueueEntry?.muted);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live Halqa Session Banner */}
      <section className="halaqat-header" style={{ marginBottom: 0 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
            <span
              className="badge"
              style={{
                background: liveSession.isOpen ? 'rgba(34, 197, 94, 0.22)' : 'rgba(255,255,255,0.12)',
                color: liveSession.isOpen ? '#9ef5be' : '#f3d78f',
              }}
            >
              <Radio size={13} />
              <span>{liveSession.isOpen ? 'حلقة التسميع والمراجعة مفتوحة الآن' : 'الحلقة مغلقة مؤقتاً'}</span>
            </span>
            <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f' }}>
              إشراف: {liveSession.teacherName}
            </span>
          </div>
          <h1 style={{ margin: '0 0 5px', fontSize: '1.52rem', fontFamily: 'var(--font-editorial)' }}>
            {liveSession.title}
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(250, 245, 232, 0.85)' }}>
            ورد الحلقة المحدد من الأدمن: <strong>{formatAssignmentSummary(liveSession.todayAssignment, quranData)}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          {currentUser?.role !== 'admin' && !myQueueEntry && liveSession.isOpen && (
            <button
              id="member-join-circle-btn"
              type="button"
              className="hero-cta-primary"
              onClick={() => joinQueueNow(currentUser.id)}
            >
              <LogIn size={16} />
              <span>انضم الآن لحلقة التسميع</span>
            </button>
          )}
          {isTeacher && (
            <button type="button" className="hero-cta-outline" style={{ padding: '7px 14px', fontSize: '0.82rem' }} onClick={onOpenAdmin}>
              <ShieldCheck size={15} />
              <span>إعدادات الأدمن والشهادات</span>
            </button>
          )}
        </div>
      </section>

      {/* Live Leaderboard (لوحة أوائل الحلقة — حسب الصحة والإتمام وأقل وقت!) */}
      <section className="card" style={{ padding: 18, borderColor: 'var(--border-gold)' }} aria-label="لوحة أوائل الحلقة">
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="section-title" style={{ fontSize: '1.12rem' }}>
              <Trophy size={19} color="var(--gold-600)" />
              <span>لوحة أوائل الحلقة (الأكثر إتقاناً والأسرع إتماماً للورد)</span>
            </h2>
            <p className="section-sub">
              يُرتّب الأوائل تلقائياً حسب نسبة إنجاز الورد ودقة التسميع الصحيح وأقل زمن مستغرق
            </p>
          </div>
          <span className="badge badge-gold">{toArabicDigits(leaderboard.length)} مشارك مُنجِز</span>
        </div>

        {leaderboard.length === 0 ? (
          <div style={{ padding: 14, textAlign: 'center', fontSize: '0.85rem', color: 'var(--ink-muted)', background: 'var(--bg-subtle)', borderRadius: 12 }}>
            ابدأ التسميع بالمايك في ورد اليوم ليظهر ترتيبك فوراً في لوحة الأوائل!
          </div>
        ) : (
          <div className="leaderboard-grid">
            {leaderboard.slice(0, 6).map((st, idx) => {
              const p = st.liveProgress || {};
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${toArabicDigits(idx + 1)}`;
              return (
                <div key={st.id} className={`leaderboard-card ${idx === 0 ? 'rank-1' : ''}`}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span style={{ fontSize: idx < 3 ? '1.25rem' : '0.9rem', fontWeight: 700 }}>{medal}</span>
                      <span className="participant-avatar" style={{ width: 34, height: 34, fontSize: '0.9rem', background: st.color }}>
                        {getFirstArabicLetter(st.name)}
                      </span>
                      <div>
                        <strong style={{ fontSize: '0.9rem', display: 'block' }}>{st.name}</strong>
                        <span style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          <Clock size={11} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                          الزمن: {formatDuration(p.elapsedSeconds)}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: 'left' }}>
                      <span className="badge badge-emerald">دقة {toArabicDigits(p.accuracyPct || 0)}٪</span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                    <span>إنجاز الورد</span>
                    <strong>{toArabicDigits(p.progressPct || 0)}٪</strong>
                  </div>
                  <div className="progress-track" style={{ height: 7 }}>
                    <div className="progress-fill" style={{ width: `${p.progressPct || 0}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Main 2-Column Live Circle Workspace */}
      <div className="live-room-grid">
        {/* Column 1: Live Participants Progress Bars + Turn Queue + Admin Mic Controls */}
        <aside className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ margin: 0, fontSize: '1.02rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Users size={17} color="var(--emerald-700)" />
              <span>متابعة المشاركين ونسبة الإنجاز</span>
            </h2>
            <span className="badge badge-emerald">{toArabicDigits(sortedQueue.length)} حاضر</span>
          </div>

          {/* Active & Next Turn Summary */}
          {activeStudent && (
            <div style={{ padding: 11, borderRadius: 12, background: 'var(--emerald-50)', border: '1px solid var(--border-emerald)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--emerald-800)', marginBottom: 4 }}>
                الدور النشط الآن:
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="participant-avatar" style={{ width: 32, height: 32, fontSize: '0.85rem', background: activeStudent.color }}>
                    {getFirstArabicLetter(activeStudent.name)}
                  </span>
                  <strong>{activeStudent.name}</strong>
                </div>
                {nextStudent && (
                  <span className="badge badge-gold">التالي: {nextStudent.name}</span>
                )}
              </div>
            </div>
          )}

          {/* Admin Controls */}
          {isTeacher && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 10, borderRadius: 12, background: 'var(--bg-subtle)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                تحكم الأدمن في الدور والمايكروفونات:
              </div>
              <button
                id="teacher-next-turn-btn"
                type="button"
                className="btn btn-gold btn-sm"
                disabled={!activeEntry && !nextEntry}
                onClick={handleNextTurn}
              >
                <span>إنهاء الدور والانتقال للتالي</span>
                <SkipBack size={14} />
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={muteAllExceptActive}>
                <VolumeX size={14} />
                <span>كتم الجميع ما عدا القارئ</span>
              </button>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setAllMics(true)}>
                  <MicOff size={13} />
                  <span>كتم الكل</span>
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setAllMics(false)}>
                  <Volume2 size={13} />
                  <span>فتح للجميع</span>
                </button>
              </div>
            </div>
          )}

          {/* Participants List with Live Individual Progress Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {sortedQueue.map((entry) => {
              const st = studentMap[entry.studentId];
              if (!st) return null;
              const p = st.liveProgress || { progressPct: 0, accuracyPct: 0, elapsedSeconds: 0 };
              const isCurrent = entry.status === 'active';
              const isNext = nextEntry?.studentId === entry.studentId && nextEntry?.joinedOrder === entry.joinedOrder;

              return (
                <div
                  key={`${entry.studentId}-${entry.joinedOrder}`}
                  className={`queue-row ${isCurrent ? 'active-turn' : isNext ? 'next-turn' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 8 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                      <span className="participant-avatar" style={{ width: 34, height: 34, fontSize: '0.9rem', background: st.color }}>
                        {getFirstArabicLetter(st.name)}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.88rem' }}>{st.name}</strong>
                          {isCurrent && <span className="badge badge-emerald">الدور الآن</span>}
                          {isNext && <span className="badge badge-gold">التالي</span>}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                          #{toArabicDigits(entry.joinedOrder)} • دقة {toArabicDigits(p.accuracyPct || 0)}٪ • {formatDuration(p.elapsedSeconds)}
                        </div>
                      </div>
                    </div>

                    {isTeacher ? (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{
                          width: 32,
                          height: 32,
                          background: entry.muted ? 'var(--status-error-bg)' : 'var(--status-success-bg)',
                          color: entry.muted ? 'var(--status-error-ink)' : 'var(--status-success-ink)',
                          borderColor: 'transparent',
                        }}
                        onClick={() => toggleMic(entry)}
                        title={entry.muted ? 'فتح المايك' : 'كتم المايك'}
                      >
                        {entry.muted ? <MicOff size={14} /> : <Mic size={14} />}
                      </button>
                    ) : (
                      <span className={`badge ${entry.muted ? 'badge-danger' : 'badge-emerald'}`}>
                        {entry.muted ? <MicOff size={12} /> : <Mic size={12} />}
                      </span>
                    )}
                  </div>

                  {/* Per-member Live Completion Progress Bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--ink-muted)', marginBottom: 3 }}>
                      <span>تقدّم الورد</span>
                      <strong>{toArabicDigits(p.progressPct || 0)}٪</strong>
                    </div>
                    <div className="progress-track" style={{ height: 6 }}>
                      <div className="progress-fill" style={{ width: `${p.progressPct || 0}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {isTeacher && sortedQueue.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onUpdateLiveSession({ queue: [] })}>
              <RotateCcw size={14} />
              <span>تصفير حضور الحلقة</span>
            </button>
          )}
        </aside>

        {/* Column 2: Interactive Live Voice Recitation Area (for Member & Admin Testing) */}
        <section className="card" style={{ padding: 18, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <BookOpen size={18} color="var(--emerald-700)" />
                <span>ساحة التسميع والمراجعة المباشرة بالصوت</span>
              </h2>
              {myProgress && (
                <div style={{ fontSize: '0.8rem', color: 'var(--emerald-800)', marginTop: 2 }}>
                  إنجازك الحالي في الحلقة: <strong>{toArabicDigits(myProgress.progressPct || 0)}٪</strong> • الدقة: <strong>{toArabicDigits(myProgress.accuracyPct || 0)}٪</strong>
                </div>
              )}
            </div>

            {currentUser?.assignment && (
              <div className="segmented">
                <button
                  type="button"
                  className={`segmented-btn ${portionScope === 'today' ? 'active' : ''}`}
                  onClick={() => setPortionScope('today')}
                >
                  ورد الحلقة الجماعي
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${portionScope === 'mine' ? 'active' : ''}`}
                  onClick={() => setPortionScope('mine')}
                >
                  وردي الخاص
                </button>
              </div>
            )}
          </div>

          <RecitationSessionBox
            quranData={quranData}
            ayahEntries={wirdAyahs}
            wirdTitle={wirdTitle}
            micDisabled={!isTeacher && myMicMuted}
            onProgressUpdate={(progress) => {
              const targetId =
                currentUser?.role !== 'admin'
                  ? currentUser?.id
                  : activeStudent?.id;
              if (targetId) {
                if (!liveSession.queue.some((q) => q.studentId === targetId && q.status !== 'done')) {
                  joinQueueNow(targetId);
                }
                onRecordProgress(targetId, progress, wirdTitle);
              }
            }}
          />
        </section>
      </div>
    </div>
  );
}
