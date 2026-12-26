import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  LogIn,
  Mic,
  MicOff,
  Radio,
  RotateCcw,
  ShieldCheck,
  SkipBack,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { JUZ_LIST } from '../data/halaqatData';
import {
  getFirstArabicLetter,
  isStandaloneWaqfToken,
  matchSpokenToUthmani,
  toArabicDigits,
  tokenizeArabicTranscript,
} from '../utils/arabic';
import { ColoredQuranText, TashkeelLegend } from './ColoredQuranText';
import { AyahEndMark, BismillahBanner, SurahHeaderBanner } from './Ornaments';
import { formatAssignmentSummary } from './TeacherAdminView';

/**
 * Resolves an assignment (Surah/Ayah range, Page range, or Juz) into authentic Ayah entries.
 */
function resolveAssignmentAyahs(assignment, quranData) {
  if (!assignment || !quranData) return [];

  if (assignment.mode === 'pages') {
    const startP = Math.max(1, Math.min(604, Number(assignment.fromPage) || 1));
    const endP = Math.max(startP, Math.min(604, Number(assignment.toPage) || startP));
    const results = [];
    for (const s of quranData.surahs) {
      for (const a of s.ayahs) {
        if (a.p >= startP && a.p <= endP) {
          results.push({ surah: s, ayah: a });
        }
      }
    }
    return results.slice(0, 45);
  }

  if (assignment.mode === 'juz') {
    const jNum = Number(assignment.juzNum) || 30;
    const jObj = JUZ_LIST.find((j) => j.number === jNum);
    const firstPage = jObj ? jObj.page : 582;
    const results = [];
    for (const s of quranData.surahs) {
      for (const a of s.ayahs) {
        if (a.p >= firstPage && a.p <= Math.min(604, firstPage + 1)) {
          results.push({ surah: s, ayah: a });
        }
      }
    }
    return results.slice(0, 45);
  }

  // Surah + Ayah range
  const surah = quranData.surahs[(assignment.surahNum || 1) - 1];
  if (!surah) return [];
  const start = Math.max(1, Math.min(surah.count, Number(assignment.fromAyah) || 1));
  const end = Math.max(start, Math.min(surah.count, Number(assignment.toAyah) || Math.min(surah.count, 12)));
  return surah.ayahs.slice(start - 1, end).map((a) => ({ surah, ayah: a }));
}

export default function LiveHalqaView({
  quranData,
  students,
  liveSession,
  tasmeeLogs,
  onUpdateLiveSession,
  onAddTasmeeLog,
  onOpenAdmin,
}) {
  const [roleView, setRoleView] = useState('teacher'); // 'teacher' | 'student'
  const [viewingStudentId, setViewingStudentId] = useState(students[0]?.id || '');
  const [portionScope, setPortionScope] = useState('student'); // 'student' | 'today'
  const [selectedWordModal, setSelectedWordModal] = useState(null);

  // Live Recitation Monitor State (per active speaker turn)
  const [wordMarks, setWordMarks] = useState({}); // key -> 'ok' | 'err-word' | 'err-tashkeel' | 'err-tajweed'
  const [liveMistakes, setLiveMistakes] = useState([]); // [{ id, word, ayahNum, surahName, kind, heard }]
  const [cursorIdx, setCursorIdx] = useState(0);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const recognitionRef = useRef(null);
  const keepMonitoringRef = useRef(false);

  const studentMap = useMemo(() => {
    const map = {};
    for (const s of students) map[s.id] = s;
    return map;
  }, [students]);

  const allowedStudents = useMemo(() => students.filter((s) => s.allowed), [students]);

  // Queue sorted strictly by arrival order (أسبقية الدخول)
  const sortedQueue = useMemo(() => {
    return [...(liveSession.queue || [])]
      .filter((entry) => studentMap[entry.studentId])
      .sort((a, b) => a.joinedOrder - b.joinedOrder);
  }, [liveSession.queue, studentMap]);

  const activeEntry = sortedQueue.find((q) => q.status === 'active') || null;
  const waitingEntries = sortedQueue.filter((q) => q.status === 'waiting');
  const nextEntry = waitingEntries[0] || null;

  const activeStudent = activeEntry ? studentMap[activeEntry.studentId] : null;
  const nextStudent = nextEntry ? studentMap[nextEntry.studentId] : null;

  // Determine which Mushaf passage is shown to the Teacher & Students
  const displayedAssignment = useMemo(() => {
    if (portionScope === 'student' && activeStudent?.assignment) {
      return activeStudent.assignment;
    }
    return liveSession.todayAssignment;
  }, [portionScope, activeStudent, liveSession.todayAssignment]);

  const passageAyahs = useMemo(
    () => resolveAssignmentAyahs(displayedAssignment, quranData),
    [displayedAssignment, quranData]
  );

  const flatWords = useMemo(() => {
    const list = [];
    let idx = 0;
    for (const { surah, ayah } of passageAyahs) {
      const words = ayah.t.split(' ').filter(Boolean);
      words.forEach((w, wIdx) => {
        if (!isStandaloneWaqfToken(w)) {
          list.push({
            idx: idx++,
            key: `${ayah.n}-${wIdx}`,
            word: w,
            surahName: surah.name,
            ayahNum: ayah.i,
          });
        }
      });
    }
    return list;
  }, [passageAyahs]);

  const flatWordsRef = useRef(flatWords);
  const cursorIdxRef = useRef(cursorIdx);
  useEffect(() => {
    flatWordsRef.current = flatWords;
    cursorIdxRef.current = cursorIdx;
  }, [flatWords, cursorIdx]);

  // Reset live recitation marks whenever the active speaker changes
  useEffect(() => {
    stopLiveMonitor();
    setWordMarks({});
    setLiveMistakes([]);
    setCursorIdx(0);
    setLiveTranscript('');
  }, [activeEntry?.studentId, displayedAssignment]);

  const stopLiveMonitor = useCallback(() => {
    keepMonitoringRef.current = false;
    setIsMonitoring(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => () => stopLiveMonitor(), [stopLiveMonitor]);

  // Real-time speech listener that tracks the reciting student's words & flags mistakes live for the Teacher
  function startLiveMonitor() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 3;

    recognition.onstart = () => setIsMonitoring(true);

    recognition.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const primary = res[0].transcript.trim();
        setLiveTranscript(primary);

        if (res.isFinal) {
          const spokenTokens = tokenizeArabicTranscript(primary);
          let cur = cursorIdxRef.current;
          const targets = flatWordsRef.current;
          const markUpdates = {};
          const newErrors = [];

          for (const sw of spokenTokens) {
            if (cur >= targets.length) break;
            const expected = targets[cur];
            const direct = matchSpokenToUthmani(sw, expected.word);

            if (direct.matched) {
              markUpdates[expected.key] = 'ok';
              cur += 1;
            } else {
              // Check lookahead (did the student skip 1 word?)
              const next1 = targets[cur + 1];
              if (next1 && matchSpokenToUthmani(sw, next1.word).matched) {
                markUpdates[expected.key] = 'err-word';
                newErrors.push({
                  id: `err-${Date.now()}-${cur}`,
                  word: expected.word,
                  ayahNum: expected.ayahNum,
                  surahName: expected.surahName,
                  kind: 'تجاوز / نسيان كلمة',
                  heard: sw,
                });
                markUpdates[next1.key] = 'ok';
                cur += 2;
              } else {
                markUpdates[expected.key] = 'err-word';
                newErrors.push({
                  id: `err-${Date.now()}-${cur}`,
                  word: expected.word,
                  ayahNum: expected.ayahNum,
                  surahName: expected.surahName,
                  kind: 'خطأ في الكلمة أو النطق',
                  heard: sw,
                });
                cur += 1;
              }
            }
          }

          if (Object.keys(markUpdates).length) {
            setWordMarks((prev) => ({ ...prev, ...markUpdates }));
            setCursorIdx(cur);
          }
          if (newErrors.length) {
            setLiveMistakes((prev) => [...newErrors, ...prev]);
          }
        }
      }
    };

    recognition.onend = () => {
      if (keepMonitoringRef.current) {
        try {
          recognition.start();
        } catch {
          setIsMonitoring(false);
        }
      } else {
        setIsMonitoring(false);
      }
    };

    recognitionRef.current = recognition;
    keepMonitoringRef.current = true;
    try {
      recognition.start();
    } catch {
      setIsMonitoring(false);
    }
  }

  // Teacher manually pins a word/tashkeel/tajweed note on any word in the live Mushaf
  function applyTeacherPin(tokenInfo, kindCode, kindLabel) {
    setWordMarks((prev) => ({ ...prev, [tokenInfo.key]: kindCode }));
    if (kindCode !== 'ok') {
      setLiveMistakes((prev) => [
        {
          id: `pin-${Date.now()}`,
          word: tokenInfo.word,
          ayahNum: tokenInfo.ayahNum,
          surahName: tokenInfo.surahName,
          kind: kindLabel,
          heard: 'ملاحظة المعلمة',
        },
        ...prev,
      ]);
    }
    setSelectedWordModal(null);
  }

  // Queue Actions (Strict First-Come-First-Served by arrival order!)
  function handleStudentJoinQueue(studentId) {
    if (!studentId || !studentMap[studentId]?.allowed) return;
    const alreadyIn = liveSession.queue.some((q) => q.studentId === studentId && q.status !== 'done');
    if (alreadyIn) return;

    const maxOrder = liveSession.queue.reduce((m, q) => Math.max(m, q.joinedOrder || 0), 0);
    const hasActive = liveSession.queue.some((q) => q.status === 'active');
    const nowTime = new Date().toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });

    const entry = {
      studentId,
      joinedAt: nowTime,
      joinedOrder: maxOrder + 1,
      status: hasActive ? 'waiting' : 'active',
      muted: hasActive, // Auto-muted if waiting so active speaker isn't distracted!
      mistakesCount: 0,
      grade: '',
    };

    onUpdateLiveSession({
      queue: [...liveSession.queue, entry],
    });
  }

  // Teacher advances to next student in queue ("التالي")
  function handleNextTurn() {
    if (!activeEntry) {
      if (nextEntry) {
        onUpdateLiveSession({
          queue: liveSession.queue.map((q) =>
            q.studentId === nextEntry.studentId && q.joinedOrder === nextEntry.joinedOrder
              ? { ...q, status: 'active', muted: false }
              : { ...q, muted: true }
          ),
        });
      }
      return;
    }

    stopLiveMonitor();
    const mistakesTotal = liveMistakes.length;
    const computedGrade =
      mistakesTotal === 0 ? 'ممتاز' : mistakesTotal <= 2 ? 'جيد جداً' : mistakesTotal <= 4 ? 'جيد' : 'يحتاج مراجعة';

    // Save completed recitation log automatically!
    if (activeStudent) {
      onAddTasmeeLog({
        id: `log-${Date.now()}`,
        studentName: activeStudent.name,
        surahName: formatAssignmentSummary(displayedAssignment, quranData),
        range: `حلقة اليوم`,
        grade: computedGrade,
        mistakesCount: mistakesTotal,
        date: 'الآن',
        notes:
          mistakesTotal === 0
            ? 'تسميع متقن بدون أخطاء، بارك الله فيك.'
            : `تم رصد ${toArabicDigits(mistakesTotal)} ملاحظات: ${liveMistakes
                .slice(0, 3)
                .map((m) => `${m.word} (${m.kind})`)
                .join(' • ')}`,
      });
    }

    const updatedQueue = liveSession.queue.map((q) => {
      if (q.studentId === activeEntry.studentId && q.joinedOrder === activeEntry.joinedOrder) {
        return { ...q, status: 'done', muted: true, mistakesCount: mistakesTotal, grade: computedGrade };
      }
      if (nextEntry && q.studentId === nextEntry.studentId && q.joinedOrder === nextEntry.joinedOrder) {
        return { ...q, status: 'active', muted: false };
      }
      return { ...q, muted: true };
    });

    onUpdateLiveSession({ queue: updatedQueue });
  }

  // Teacher Mic Controls
  function toggleStudentMic(entry) {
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
      queue: liveSession.queue.map((q) => ({
        ...q,
        muted: q.status !== 'active',
      })),
    });
  }

  function setAllMics(mutedValue) {
    onUpdateLiveSession({
      queue: liveSession.queue.map((q) => ({ ...q, muted: mutedValue })),
    });
  }

  function resetQueueForNewDay() {
    stopLiveMonitor();
    onUpdateLiveSession({ queue: [] });
  }

  if (!quranData) return null;

  const myStudentEntry = sortedQueue.find((q) => q.studentId === viewingStudentId && q.status !== 'done');
  const myStudentObj = studentMap[viewingStudentId];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Live Halqa Session Top Banner */}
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
              <span>{liveSession.isOpen ? 'الحلقة مفتوحة الآن — بث مباشر' : 'الحلقة مغلقة حالياً'}</span>
            </span>
            <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f' }}>
              المعلمة الحاضرة: {liveSession.teacherName}
            </span>
          </div>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem', fontFamily: 'var(--font-editorial)' }}>
            {liveSession.title}
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(250, 245, 232, 0.85)' }}>
            ورد اليوم الجماعي: <strong>{formatAssignmentSummary(liveSession.todayAssignment, quranData)}</strong>
          </p>
        </div>

        {/* Role View Switcher (Teacher Admin vs Student Experience) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          <div className="segmented" style={{ background: 'rgba(255,255,255,0.12)', borderColor: 'rgba(232,203,132,0.3)' }}>
            <button
              id="role-teacher-btn"
              type="button"
              className={`segmented-btn ${roleView === 'teacher' ? 'active' : ''}`}
              style={roleView !== 'teacher' ? { color: '#faf5e8' } : undefined}
              onClick={() => setRoleView('teacher')}
            >
              <ShieldCheck size={14} />
              <span>وضع المعلمة (الأدمن)</span>
            </button>
            <button
              id="role-student-btn"
              type="button"
              className={`segmented-btn ${roleView === 'student' ? 'active' : ''}`}
              style={roleView !== 'student' ? { color: '#faf5e8' } : undefined}
              onClick={() => setRoleView('student')}
            >
              <Users size={14} />
              <span>وضع الطالبة</span>
            </button>
          </div>

          {roleView === 'teacher' && (
            <button type="button" className="hero-cta-outline" style={{ padding: '6px 12px', fontSize: '0.8rem' }} onClick={onOpenAdmin}>
              إدارة الطالبات والمناهج
            </button>
          )}
        </div>
      </section>

      {/* Student Join Bar (when viewing as Student or adding someone to queue) */}
      <section className="card" style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <span style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--emerald-800)' }}>
            {roleView === 'teacher' ? 'تسجيل دخول طالبة في دور الحلقة:' : 'اختر اسمك من المصرّح لهم بالدخول:'}
          </span>
          <select
            id="queue-student-select"
            className="select"
            style={{ width: 'auto', minWidth: 190 }}
            value={viewingStudentId}
            onChange={(e) => setViewingStudentId(e.target.value)}
          >
            {allowedStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.badge})
              </option>
            ))}
          </select>

          <button
            id="join-queue-btn"
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!liveSession.isOpen || !viewingStudentId || Boolean(myStudentEntry)}
            onClick={() => handleStudentJoinQueue(viewingStudentId)}
          >
            <LogIn size={15} />
            <span>{myStudentEntry ? 'موجودة في قائمة الدور ✓' : 'دخول الحلقة وحجز الدور بأسبقية الحضور'}</span>
          </button>
        </div>

        {roleView === 'student' && myStudentObj && (
          <div style={{ fontSize: '0.82rem', color: 'var(--gold-700)', fontWeight: 600 }}>
            وردك المخصص من المعلمة: {formatAssignmentSummary(myStudentObj.assignment, quranData)}
          </div>
        )}
      </section>

      {/* Main Live Room 2-Column Layout: Turn Queue (Right) + Active Stage & Live Teacher Mushaf (Left) */}
      <div className="live-room-grid">
        {/* Column 1: First-Come Turn Queue & Teacher Mic Controls */}
        <aside className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <h2 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Users size={18} color="var(--emerald-700)" />
              <span>قائمة الدور (بأسبقية الدخول)</span>
            </h2>
            <span className="badge badge-emerald">{toArabicDigits(sortedQueue.length)} حضور</span>
          </div>

          {/* Teacher Global Mic Controls */}
          {roleView === 'teacher' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, padding: 10, borderRadius: 12, background: 'var(--bg-subtle)' }}>
              <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                تحكم المعلمة في المايكروفونات (منع التشتيت):
              </div>
              <button
                id="mute-except-active-btn"
                type="button"
                className="btn btn-primary btn-sm"
                onClick={muteAllExceptActive}
              >
                <VolumeX size={14} />
                <span>كتم الجميع ما عدا القارئ الآن</span>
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

          {/* Ordered Participant Rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sortedQueue.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                لا يوجد حضور في قائمة الدور بعد. اضغط «دخول الحلقة وحجز الدور» للبدء.
              </div>
            ) : (
              sortedQueue.map((entry) => {
                const st = studentMap[entry.studentId];
                if (!st) return null;
                const isCurrent = entry.status === 'active';
                const isNext = nextEntry?.studentId === entry.studentId && nextEntry?.joinedOrder === entry.joinedOrder;
                const isDone = entry.status === 'done';

                return (
                  <div
                    key={`${entry.studentId}-${entry.joinedOrder}`}
                    className={`queue-row ${isCurrent ? 'active-turn' : isNext ? 'next-turn' : isDone ? 'done-turn' : ''}`}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <span
                        className="participant-avatar"
                        style={{ background: st.color }}
                        title={st.name}
                      >
                        {getFirstArabicLetter(st.name)}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.9rem' }}>{st.name}</strong>
                          {isCurrent && <span className="badge badge-emerald">الدور الآن</span>}
                          {isNext && <span className="badge badge-gold">التالي</span>}
                          {isDone && <span className="badge badge-neutral">أتمّ ✓</span>}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)' }}>
                          ترتيب #{toArabicDigits(entry.joinedOrder)} • دخل {entry.joinedAt}
                          {entry.grade ? ` • ${entry.grade}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Per-participant Mic Control */}
                    {roleView === 'teacher' ? (
                      <button
                        type="button"
                        className="icon-btn"
                        style={{
                          width: 34,
                          height: 34,
                          background: entry.muted ? 'var(--status-error-bg)' : 'var(--status-success-bg)',
                          color: entry.muted ? 'var(--status-error-ink)' : 'var(--status-success-ink)',
                          borderColor: 'transparent',
                        }}
                        onClick={() => toggleStudentMic(entry)}
                        title={entry.muted ? 'المايك مكتوم — اضغط للفتح' : 'المايك مفتوح — اضغط للكتم'}
                        aria-label={`تحكم مايك ${st.name}`}
                      >
                        {entry.muted ? <MicOff size={15} /> : <Mic size={15} />}
                      </button>
                    ) : (
                      <span
                        className={`badge ${entry.muted ? 'badge-danger' : 'badge-emerald'}`}
                        title={entry.muted ? 'كتمته المعلمة' : 'مسموح بالتحدث'}
                      >
                        {entry.muted ? <MicOff size={12} /> : <Mic size={12} />}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {roleView === 'teacher' && sortedQueue.length > 0 && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetQueueForNewDay}>
              <RotateCcw size={14} />
              <span>تصفير قائمة الدور لحلقة جديدة</span>
            </button>
          )}
        </aside>

        {/* Column 2: Active Turn Stage + Live Mushaf with Real-Time Error Detection */}
        <section style={{ minWidth: 0 }}>
          {/* Active & Next Turn Spotlight Card */}
          <div className="turn-stage-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              {activeStudent ? (
                <>
                  <span className="participant-avatar lg" style={{ background: activeStudent.color }}>
                    {getFirstArabicLetter(activeStudent.name)}
                  </span>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--emerald-800)' }}>
                      الدور الآن في التسميع على:
                    </div>
                    <div style={{ fontSize: '1.28rem', fontWeight: 700, fontFamily: 'var(--font-editorial)' }}>
                      {activeStudent.name}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>
                      المقرر: {formatAssignmentSummary(activeStudent.assignment, quranData)}
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <strong style={{ fontSize: '1.05rem' }}>لا يوجد قارئ نشط حالياً</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    بانتظار دخول الطالبات أو الضغط على «التالي»
                  </div>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {nextStudent && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border-gold)' }}>
                  <span className="participant-avatar" style={{ width: 28, height: 28, fontSize: '0.8rem', background: nextStudent.color }}>
                    {getFirstArabicLetter(nextStudent.name)}
                  </span>
                  <div style={{ fontSize: '0.78rem' }}>
                    <span style={{ color: 'var(--ink-muted)' }}>التالي: </span>
                    <strong>{nextStudent.name}</strong>
                  </div>
                </div>
              )}

              {roleView === 'teacher' && (
                <button
                  id="teacher-next-turn-btn"
                  type="button"
                  className="btn btn-gold"
                  disabled={!activeEntry && !nextEntry}
                  onClick={handleNextTurn}
                >
                  <span>إنهاء الدور والتالي</span>
                  <SkipBack size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Live Teacher Mushaf & Real-Time Error Detection */}
          <div className="card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <BookOpen size={18} color="var(--emerald-700)" />
                  <span>
                    {roleView === 'teacher'
                      ? 'مصحف المتابعة المباشرة للمعلمة وكشف الأخطاء'
                      : 'ورد التسميع المعروض للحلقة'}
                  </span>
                </h2>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                  {formatAssignmentSummary(displayedAssignment, quranData)}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div className="segmented">
                  <button
                    type="button"
                    className={`segmented-btn ${portionScope === 'student' ? 'active' : ''}`}
                    onClick={() => setPortionScope('student')}
                  >
                    ورد القارئ الآن
                  </button>
                  <button
                    type="button"
                    className={`segmented-btn ${portionScope === 'today' ? 'active' : ''}`}
                    onClick={() => setPortionScope('today')}
                  >
                    ورد الحلقة العام
                  </button>
                </div>

                {activeEntry && !activeEntry.muted && (
                  <button
                    id="live-monitor-mic-btn"
                    type="button"
                    className={`voice-mic-btn ${isMonitoring ? 'listening' : ''}`}
                    style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                    onClick={isMonitoring ? stopLiveMonitor : startLiveMonitor}
                  >
                    {isMonitoring ? <MicOff size={15} /> : <Mic size={15} />}
                    <span>{isMonitoring ? 'إيقاف الرصد الصوتي' : 'بدء الرصد الصوتي المباشر'}</span>
                  </button>
                )}
              </div>
            </div>

            {roleView === 'teacher' && (
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginBottom: 10 }}>
                يظهر التشكيل ملوّناً لسهولة المتابعة — كما يمكن للمعلمة تشغيل الرصد الصوتي المباشر أو <strong>الضغط على أي كلمة</strong> لتسجيل خطأ كلمة أو خطأ تشكيل أو ملاحظة تجويد فوراً.
              </div>
            )}

            <TashkeelLegend />

            {liveTranscript && (
              <div style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--bg-subtle)', fontSize: '0.82rem', marginBottom: 12 }}>
                <strong>ما يُسمع مباشرة الآن:</strong> «{liveTranscript}»
              </div>
            )}

            {/* Illuminated Mushaf Portion */}
            <div className="mushaf-page-outer">
              <div className="mushaf-page-inner">
                {passageAyahs.length > 0 && (
                  <>
                    <SurahHeaderBanner
                      name={passageAyahs[0].surah.name}
                      type={passageAyahs[0].surah.type}
                      count={passageAyahs[0].surah.count}
                      number={passageAyahs[0].surah.n}
                    />
                    {passageAyahs[0].ayah.i === 1 && passageAyahs[0].surah.hasBasmalah && (
                      <BismillahBanner basmalah={quranData.basmalah} />
                    )}
                  </>
                )}

                <div className="mushaf-flow quran-text" style={{ fontSize: '27px' }}>
                  {(() => {
                    let wordCounter = 0;
                    return passageAyahs.map(({ surah, ayah }) => {
                      const words = ayah.t.split(' ').filter(Boolean);
                      return (
                        <span key={ayah.n}>
                          {words.map((w, wIdx) => {
                            const key = `${ayah.n}-${wIdx}`;
                            if (isStandaloneWaqfToken(w)) {
                              return (
                                <span key={key}>
                                  <ColoredQuranText text={w} colorize />{' '}
                                </span>
                              );
                            }
                            const thisIdx = wordCounter++;
                            const mark = wordMarks[key] || '';
                            const isCur = isMonitoring && thisIdx === cursorIdx;
                            return (
                              <span
                                key={key}
                                role={roleView === 'teacher' ? 'button' : undefined}
                                tabIndex={roleView === 'teacher' ? 0 : undefined}
                                className={`live-word ${mark} ${isCur ? 'cursor' : ''}`}
                                onClick={() => {
                                  if (roleView === 'teacher') {
                                    setSelectedWordModal({
                                      key,
                                      word: w,
                                      ayahNum: ayah.i,
                                      surahName: surah.name,
                                    });
                                  }
                                }}
                              >
                                <ColoredQuranText text={w} colorize />
                              </span>
                            );
                          })}
                          <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                        </span>
                      );
                    });
                  })()}
                </div>
              </div>
            </div>

            {/* Teacher Quick Word-Error Pinning Popover */}
            {selectedWordModal && roleView === 'teacher' && (
              <div className="ayah-inspector" style={{ marginTop: 14 }}>
                <div className="ayah-inspector-head">
                  <div>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>تحديد ملاحظة للمعلمة على الكلمة: </span>
                    <strong className="quran-text" style={{ fontSize: '1.4rem', marginInlineStart: 6 }}>
                      {selectedWordModal.word}
                    </strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginInlineStart: 8 }}>
                      ({selectedWordModal.surahName} — آية {toArabicDigits(selectedWordModal.ayahNum)})
                    </span>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedWordModal(null)}>
                    إغلاق
                  </button>
                </div>
                <div className="ayah-inspector-actions">
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => applyTeacherPin(selectedWordModal, 'err-word', 'خطأ في الكلمة / نسيان')}
                  >
                    خطأ في الكلمة / نسيان
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => applyTeacherPin(selectedWordModal, 'err-tashkeel', 'خطأ في التشكيل (حركة)')}
                  >
                    خطأ في التشكيل (فتحة/ضمة/كسرة)
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => applyTeacherPin(selectedWordModal, 'err-tajweed', 'ملاحظة تجويد (مد/غنة/مخرج)')}
                  >
                    ملاحظة تجويد
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => applyTeacherPin(selectedWordModal, 'ok', '')}
                  >
                    <CheckCircle2 size={14} />
                    <span>تلاوة صحيحة ✓</span>
                  </button>
                </div>
              </div>
            )}

            {/* Live Error Log Visible to Teacher */}
            {roleView === 'teacher' && (
              <div style={{ marginTop: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <AlertTriangle size={16} color="var(--gold-600)" />
                    <span>سجل الأخطاء والملاحظات المباشر للقارئ الحالي ({toArabicDigits(liveMistakes.length)})</span>
                  </strong>
                  {liveMistakes.length > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setLiveMistakes([]);
                        setWordMarks({});
                      }}
                    >
                      مسح الملاحظات
                    </button>
                  )}
                </div>

                {liveMistakes.length === 0 ? (
                  <div style={{ padding: 12, borderRadius: 11, background: 'var(--status-success-bg)', color: 'var(--status-success-ink)', fontSize: '0.84rem' }}>
                    لم تُسجّل أي أخطاء حتى الآن — التلاوة تسير بإتقان.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {liveMistakes.map((m) => (
                      <div
                        key={m.id}
                        style={{
                          padding: '8px 12px',
                          borderRadius: 10,
                          background: 'var(--bg-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: 8,
                          fontSize: '0.84rem',
                        }}
                      >
                        <div>
                          <strong className="quran-text" style={{ fontSize: '1.25rem', marginInlineEnd: 8 }}>
                            {m.word}
                          </strong>
                          <span className="badge badge-danger">{m.kind}</span>
                        </div>
                        <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                          {m.surahName} • آية {toArabicDigits(m.ayahNum)} ({m.heard})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Completed Session Recitation History */}
          <div className="card" style={{ padding: 18, marginTop: 16 }}>
            <h3 style={{ margin: '0 0 12px', fontSize: '1rem', display: 'flex', alignItems: 'center', gap: 7 }}>
              <ClipboardList size={17} color="var(--emerald-700)" />
              <span>سجل التسميع المكتمل في الحلقة</span>
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {tasmeeLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 12,
                    background: 'var(--bg-subtle)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                  }}
                >
                  <div>
                    <strong style={{ fontSize: '0.9rem' }}>
                      <UserCheck size={14} style={{ verticalAlign: 'middle', marginInlineEnd: 5 }} />
                      {log.studentName}
                    </strong>
                    <span style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginInlineStart: 8 }}>
                      {log.surahName}
                    </span>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>{log.notes}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-emerald">{log.grade}</span>
                    <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{log.date}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
