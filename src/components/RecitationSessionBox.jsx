import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  isStandaloneWaqfToken,
  matchSpokenToUthmani,
  toArabicDigits,
  tokenizeArabicTranscript,
} from '../utils/arabic';
import { ColoredQuranText } from './ColoredQuranText';
import { AyahEndMark, BismillahBanner, SurahHeaderBanner } from './Ornaments';

const MAX_ATTEMPTS = 3;

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${toArabicDigits(String(mins).padStart(2, '0'))}:${toArabicDigits(String(rem).padStart(2, '0'))}`;
}

/**
 * Reusable Voice-Powered Quran Recitation & Review Engine.
 * - Keeps wrong words HIDDEN during attempts 1 & 2 with red shake + mobile vibration.
 * - On attempt 3 failure, reveals the word, marks the entire Ayah for red review, and advances.
 * - Tracks live completion progress %, accuracy %, and timer for the Live Circle & Leaderboard.
 */
export default function RecitationSessionBox({
  quranData,
  ayahEntries, // [{ surah, ayah }]
  wirdTitle,
  micDisabled = false,
  defaultHideMode = 'half',
  onProgressUpdate,
}) {
  const [hideMode, setHideMode] = useState(defaultHideMode); // 'half' | 'all' | 'none'
  const [speechLang, setSpeechLang] = useState('ar-SA');

  // wordStates: key -> { status: 'correct' | 'failed', attempts }
  const [wordStates, setWordStates] = useState({});
  const [currentAttempts, setCurrentAttempts] = useState(0);
  const [wrongShakeKey, setWrongShakeKey] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');

  // Live timer (starts when user begins reciting / answering)
  const [startedAt, setStartedAt] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finishedAt, setFinishedAt] = useState(null);

  // Speech recognition state
  const recognitionRef = useRef(null);
  const keepListeningRef = useRef(false);
  const lastChunkRef = useRef('');
  const [isListening, setIsListening] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );

  // Reset cleanly whenever the assigned Wird changes
  const wirdSignature = useMemo(
    () => ayahEntries.map((e) => e.ayah.n).join(','),
    [ayahEntries]
  );

  const resetSession = useCallback(() => {
    setWordStates({});
    setCurrentAttempts(0);
    setWrongShakeKey(null);
    setFeedback(null);
    setLiveTranscript('');
    setStartedAt(null);
    setElapsedSeconds(0);
    setFinishedAt(null);
    lastChunkRef.current = '';
  }, []);

  useEffect(() => {
    resetSession();
  }, [wirdSignature, hideMode, resetSession]);

  // Tokenize ayahs into words & blank targets
  const tokenizedAyahs = useMemo(() => {
    let blankOrder = 0;
    return ayahEntries.map(({ surah, ayah }) => {
      const rawWords = ayah.t.split(' ').filter(Boolean);
      const tokens = rawWords.map((word, wIdx) => {
        const key = `${ayah.n}-${wIdx}`;
        const waqfOnly = isStandaloneWaqfToken(word);
        const isBlank =
          !waqfOnly &&
          (hideMode === 'all' || (hideMode === 'half' && wIdx % 2 === 1));
        const order = isBlank ? blankOrder++ : -1;
        return { key, word, waqfOnly, isBlank, order, ayahNum: ayah.i, surahName: surah.name };
      });
      return { surah, ayah, tokens };
    });
  }, [ayahEntries, hideMode]);

  const allBlanks = useMemo(
    () => tokenizedAyahs.flatMap((item) => item.tokens.filter((t) => t.isBlank)),
    [tokenizedAyahs]
  );

  const activeBlank = useMemo(
    () => allBlanks.find((t) => !wordStates[t.key]) || null,
    [allBlanks, wordStates]
  );

  // Compute live statistics + Red-Flagged Ayahs containing mistakes
  const stats = useMemo(() => {
    const total = allBlanks.length;
    let correct = 0;
    let failed = 0;
    for (const b of allBlanks) {
      const st = wordStates[b.key];
      if (st?.status === 'correct') correct += 1;
      else if (st?.status === 'failed') failed += 1;
    }
    const answered = correct + failed;
    const progressPct = total > 0 ? Math.round((answered / total) * 100) : 0;
    const accuracyPct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    const isComplete = total > 0 && answered === total;

    const mistakeAyahs = tokenizedAyahs
      .map((item) => {
        const missedWords = item.tokens.filter((t) => wordStates[t.key]?.status === 'failed');
        return missedWords.length > 0 ? { ...item, missedWords } : null;
      })
      .filter(Boolean);

    return { total, correct, failed, answered, progressPct, accuracyPct, isComplete, mistakeAyahs };
  }, [allBlanks, wordStates, tokenizedAyahs]);

  // Live timer ticker
  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const timer = setInterval(() => {
      setElapsedSeconds(Math.max(1, Math.floor((Date.now() - startedAt) / 1000)));
    }, 1000);
    return () => clearInterval(timer);
  }, [startedAt, finishedAt]);

  // Mark completion timestamp & notify parent (Live Circle progress + Leaderboard)
  useEffect(() => {
    if (stats.isComplete && !finishedAt) {
      const finalSec = startedAt ? Math.max(1, Math.floor((Date.now() - startedAt) / 1000)) : Math.max(1, elapsedSeconds);
      setElapsedSeconds(finalSec);
      setFinishedAt(Date.now());
      stopListening();
    }
  }, [stats.isComplete, finishedAt, startedAt, elapsedSeconds]);

  useEffect(() => {
    if (!onProgressUpdate || hideMode === 'none' || stats.total === 0) return;
    if (stats.answered === 0 && !startedAt) return;
    onProgressUpdate({
      progressPct: stats.progressPct,
      accuracyPct: stats.accuracyPct,
      elapsedSeconds: Math.max(1, elapsedSeconds),
      correctCount: stats.correct,
      failedCount: stats.failed,
      totalBlanks: stats.total,
      mistakeAyahsCount: stats.mistakeAyahs.length,
      finished: stats.isComplete,
    });
  }, [stats.answered, stats.isComplete, stats.accuracyPct, stats.progressPct, elapsedSeconds]);

  // Refs for fresh state inside speech callbacks
  const activeBlankRef = useRef(activeBlank);
  const allBlanksRef = useRef(allBlanks);
  const wordStatesRef = useRef(wordStates);
  const attemptsRef = useRef(currentAttempts);
  const startedAtRef = useRef(startedAt);

  useEffect(() => {
    activeBlankRef.current = activeBlank;
    allBlanksRef.current = allBlanks;
    wordStatesRef.current = wordStates;
    attemptsRef.current = currentAttempts;
    startedAtRef.current = startedAt;
  }, [activeBlank, allBlanks, wordStates, currentAttempts, startedAt]);

  const evaluateSpokenInput = useCallback((alternatives) => {
    const target = activeBlankRef.current;
    if (!target) return;

    if (!startedAtRef.current) {
      setStartedAt(Date.now());
    }

    const remainingBlanks = allBlanksRef.current.filter((b) => !wordStatesRef.current[b.key]);
    let bestMatches = [];

    for (const alt of alternatives) {
      const spokenWords = tokenizeArabicTranscript(alt);
      if (!spokenWords.length) continue;
      let idx = 0;
      const matched = [];
      for (const sw of spokenWords) {
        if (idx >= remainingBlanks.length) break;
        const cand = remainingBlanks[idx];
        const res = matchSpokenToUthmani(sw, cand.word);
        if (res.matched) {
          matched.push({ blank: cand, spoken: sw });
          idx += 1;
        }
      }
      if (matched.length > bestMatches.length) {
        bestMatches = matched;
      }
    }

    if (bestMatches.length > 0) {
      const updates = {};
      for (const item of bestMatches) {
        updates[item.blank.key] = {
          status: 'correct',
          attempts: attemptsRef.current + 1,
        };
      }
      setWordStates((prev) => ({ ...prev, ...updates }));
      setCurrentAttempts(0);
      setWrongShakeKey(null);
      const lastWord = bestMatches[bestMatches.length - 1].blank.word;
      setFeedback({
        type: 'success',
        text:
          bestMatches.length > 1
            ? `أحسنت! تم قبول ${toArabicDigits(bestMatches.length)} كلمات صحيحة متتالية ✓`
            : `أحسنت! إجابة صحيحة: «${lastWord}» ✓`,
      });
      return;
    }

    // WRONG ANSWER:
    // Attempts 1 & 2: DO NOT reveal the word! Shake + vibrate + red error indicator.
    // Attempt 3: Reveal the word in red, flag the Ayah for review, and advance.
    const heard = (alternatives[0] || '').trim();
    if (!heard) return;

    const nextAttempts = attemptsRef.current + 1;
    setWrongShakeKey(target.key);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([120, 60, 120]);
    }
    setTimeout(() => setWrongShakeKey(null), 550);

    if (nextAttempts >= MAX_ATTEMPTS) {
      setWordStates((prev) => ({
        ...prev,
        [target.key]: { status: 'failed', attempts: MAX_ATTEMPTS },
      }));
      setCurrentAttempts(0);
      setFeedback({
        type: 'reveal',
        text: `انتهت المحاولات الثلاث — الكلمة الصحيحة هي: «${target.word}» (سُجّلت الآية للمراجعة بالأسفل)`,
      });
    } else {
      setCurrentAttempts(nextAttempts);
      const left = MAX_ATTEMPTS - nextAttempts;
      setFeedback({
        type: 'error',
        text: `✗ خطأ — حاول مرة أخرى (تبقّى ${toArabicDigits(left)} من ${toArabicDigits(MAX_ATTEMPTS)} محاولات)`,
      });
    }
  }, []);

  const stopListening = useCallback(() => {
    keepListeningRef.current = false;
    setIsListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {}
  }, []);

  useEffect(() => {
    if (micDisabled && isListening) stopListening();
  }, [micDisabled, isListening, stopListening]);

  useEffect(() => () => stopListening(), [stopListening]);

  function startListening() {
    if (micDisabled) {
      setFeedback({ type: 'error', text: 'الميكروفون مكتوم حالياً من قِبل الأدمن.' });
      return;
    }
    if (!speechSupported) {
      setFeedback({
        type: 'error',
        text: 'المتصفح لا يدعم التعرف على الصوت — استخدم Chrome/Edge أو خانة التحقق البديلة بالأسفل.',
      });
      return;
    }
    if (!startedAtRef.current) setStartedAt(Date.now());

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = speechLang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 4;

    recognition.onstart = () => {
      setIsListening(true);
      setFeedback({
        type: 'info',
        text: 'الميكروفون يستمع الآن... اتلُ الكلمة المخفية المظلّلة بصوت واضح.',
      });
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          const alts = [];
          for (let j = 0; j < res.length; j++) alts.push(res[j].transcript.trim());
          const primary = alts[0] || '';
          setLiveTranscript(primary);
          if (primary && primary !== lastChunkRef.current) {
            lastChunkRef.current = primary;
            evaluateSpokenInput(alts);
            setTimeout(() => {
              lastChunkRef.current = '';
            }, 550);
          }
        } else {
          interim += res[0].transcript + ' ';
        }
      }
      if (interim.trim()) setLiveTranscript(interim.trim());
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        keepListeningRef.current = false;
        setIsListening(false);
        setFeedback({ type: 'error', text: 'يرجى السماح بصلاحية الميكروفون في المتصفح.' });
      }
    };

    recognition.onend = () => {
      if (keepListeningRef.current && activeBlankRef.current && !micDisabled) {
        try {
          recognition.start();
        } catch {
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    keepListeningRef.current = true;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }

  if (!ayahEntries.length) {
    return (
      <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--ink-muted)' }}>
        لم يتم تحديد آيات لهذا الورد بعد.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Assigned Wird Header + Live Progress Bar + Timer */}
      <div
        style={{
          padding: '14px 16px',
          borderRadius: 15,
          background: 'var(--bg-subtle)',
          border: '1px solid var(--border-gold)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--gold-700)', fontWeight: 700 }}>
              الورد المحدد للتسميع والمراجعة:
            </div>
            <div style={{ fontWeight: 700, fontSize: '1.02rem', fontFamily: 'var(--font-editorial)' }}>
              {wirdTitle}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="badge badge-emerald">
              الإنجاز: {toArabicDigits(stats.progressPct)}٪
            </span>
            <span className="badge badge-gold">
              الدقة: {toArabicDigits(stats.accuracyPct)}٪
            </span>
            <span className="badge badge-neutral">
              <Clock size={12} />
              <span>{formatDuration(elapsedSeconds)}</span>
            </span>
          </div>
        </div>

        {/* Live % Progress Bar */}
        <div className="progress-track" style={{ height: 11 }} aria-label="نسبة إنجاز التسميع">
          <div className="progress-fill" style={{ width: `${stats.progressPct}%` }} />
        </div>
      </div>

      {/* Controls Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div className="segmented" role="group">
          <button
            type="button"
            className={`segmented-btn ${hideMode === 'half' ? 'active' : ''}`}
            onClick={() => setHideMode('half')}
          >
            <EyeOff size={14} />
            <span>إخفاء كلمات</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${hideMode === 'all' ? 'active' : ''}`}
            onClick={() => setHideMode('all')}
          >
            <EyeOff size={14} />
            <span>تسميع كامل</span>
          </button>
          <button
            type="button"
            className={`segmented-btn ${hideMode === 'none' ? 'active' : ''}`}
            onClick={() => setHideMode('none')}
          >
            <Eye size={14} />
            <span>مراجعة ظاهرة</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto', padding: '6px 9px', fontSize: '0.8rem' }}
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            aria-label="لهجة الاستماع"
          >
            <option value="ar-SA">فصحى (السعودية)</option>
            <option value="ar-EG">مصر</option>
            <option value="ar-AE">الخليج</option>
            <option value="ar-JO">الشام</option>
          </select>

          {hideMode !== 'none' && !stats.isComplete && (
            <button
              id="recitation-mic-btn"
              type="button"
              disabled={micDisabled}
              className={`voice-mic-btn ${isListening ? 'listening' : ''}`}
              onClick={isListening ? stopListening : startListening}
            >
              {isListening ? <MicOff size={17} /> : <Mic size={17} />}
              <span>
                {micDisabled
                  ? 'المايك مكتوم من الأدمن'
                  : isListening
                    ? 'إيقاف الميكروفون'
                    : 'ابدأ التسميع بالمايك'}
              </span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              stopListening();
              resetSession();
            }}
          >
            <RotateCcw size={14} />
            <span>إعادة</span>
          </button>
        </div>
      </div>

      {/* Live Feedback Banner */}
      {hideMode !== 'none' && (
        <div
          style={{
            padding: '11px 14px',
            borderRadius: 12,
            background:
              feedback?.type === 'success'
                ? 'var(--status-success-bg)'
                : feedback?.type === 'error'
                  ? 'var(--status-error-bg)'
                  : feedback?.type === 'reveal'
                    ? 'var(--status-warn-bg)'
                    : 'var(--bg-subtle)',
            color:
              feedback?.type === 'success'
                ? 'var(--status-success-ink)'
                : feedback?.type === 'error'
                  ? 'var(--status-error-ink)'
                  : feedback?.type === 'reveal'
                    ? 'var(--status-warn-ink)'
                    : 'var(--ink-secondary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            fontSize: '0.86rem',
            fontWeight: 600,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            {feedback?.type === 'success' && <CheckCircle2 size={17} />}
            {feedback?.type === 'error' && <XCircle size={17} />}
            {feedback?.type === 'reveal' && <AlertTriangle size={17} />}
            {(!feedback || feedback.type === 'info') && <Mic size={16} />}
            <span>
              {feedback?.text ||
                'اضغط «ابدأ التسميع بالمايك» واتلُ الكلمات المخفية — عند الخطأ لن تظهر الكلمة ولك ٣ محاولات.'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {activeBlank && (
              <span className={`badge ${currentAttempts > 0 ? 'badge-danger' : 'badge-gold'}`}>
                محاولة {toArabicDigits(currentAttempts)} / {toArabicDigits(MAX_ATTEMPTS)}
              </span>
            )}
            {liveTranscript && <span className="badge badge-neutral">سُمع: «{liveTranscript}»</span>}
          </div>
        </div>
      )}

      {/* Illuminated Recitation Mushaf Frame */}
      <div className="mushaf-page-outer">
        <div className="mushaf-page-inner">
          <SurahHeaderBanner
            name={ayahEntries[0].surah.name}
            type={ayahEntries[0].surah.type}
            count={ayahEntries[0].surah.count}
            number={ayahEntries[0].surah.n}
          />
          {ayahEntries[0].ayah.i === 1 && ayahEntries[0].surah.hasBasmalah && (
            <BismillahBanner basmalah={quranData.basmalah} />
          )}

          <div className="mushaf-flow quran-text" style={{ fontSize: '27px' }}>
            {tokenizedAyahs.map(({ ayah, tokens }) => (
              <span key={ayah.n}>
                {tokens.map((tok) => {
                  if (!tok.isBlank) {
                    return (
                      <span key={tok.key}>
                        <ColoredQuranText text={tok.word} colorize />{' '}
                      </span>
                    );
                  }

                  const st = wordStates[tok.key];
                  const isActive = activeBlank?.key === tok.key;
                  const isShaking = wrongShakeKey === tok.key;

                  if (st?.status === 'correct') {
                    return (
                      <span key={tok.key} className="voice-token correct">
                        <span>
                          <ColoredQuranText text={tok.word} colorize />
                        </span>
                        <span className="token-mark-ok">✓</span>
                      </span>
                    );
                  }

                  if (st?.status === 'failed') {
                    return (
                      <span
                        key={tok.key}
                        className="voice-token failed-revealed"
                        title="أُظهرت بعد استنفاد ٣ محاولات"
                      >
                        <span>
                          <ColoredQuranText text={tok.word} colorize />
                        </span>
                        <span className="token-mark-err">✗</span>
                      </span>
                    );
                  }

                  // HIDDEN BLANK — NEVER reveals the word on attempts 1 or 2!
                  return (
                    <span
                      key={tok.key}
                      className={`voice-token ${isShaking ? 'wrong-shake' : isActive ? 'blank-active' : 'blank'}`}
                      aria-label="كلمة مخفية للتسميع"
                    >
                      {isShaking ? (
                        <span className="blank-err-icon">✗</span>
                      ) : (
                        <span className="blank-dots">••••</span>
                      )}
                    </span>
                  );
                })}
                <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
              </span>
            ))}
          </div>

          {/* Quick Fallback Input (for testing or quiet environments) */}
          {hideMode !== 'none' && activeBlank && !micDisabled && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualInput.trim()) return;
                setLiveTranscript(manualInput.trim());
                evaluateSpokenInput([manualInput.trim()]);
                setManualInput('');
              }}
              style={{
                marginTop: 14,
                paddingTop: 12,
                borderTop: '1px solid var(--border-subtle)',
                display: 'flex',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <input
                id="voice-fallback-input"
                type="text"
                className="input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="أو اكتب الكلمة هنا للتحقق السريع..."
                value={manualInput}
                onChange={(e) => setManualInput(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                <Send size={14} />
                <span>تحقق</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Completion Report & Red-Flagged Mistake Ayahs for Review */}
      {hideMode !== 'none' && (stats.isComplete || stats.mistakeAyahs.length > 0) && (
        <div className="card" style={{ padding: 18, borderColor: stats.isComplete ? 'var(--border-gold)' : 'rgba(180,35,24,0.35)' }}>
          {stats.isComplete && (
            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'linear-gradient(135deg, var(--emerald-50), var(--gold-100))',
                marginBottom: stats.mistakeAyahs.length > 0 ? 16 : 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Award size={32} color="var(--gold-600)" />
                <div>
                  <h3 style={{ margin: '0 0 3px', fontSize: '1.15rem', fontFamily: 'var(--font-editorial)', color: 'var(--emerald-900)' }}>
                    ما شاء الله! أتممت التسميع بنسبة {toArabicDigits(stats.accuracyPct)}٪
                  </h3>
                  <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)' }}>
                    صحيح: {toArabicDigits(stats.correct)} من {toArabicDigits(stats.total)} • الوقت المستغرق: {formatDuration(elapsedSeconds)}
                  </div>
                </div>
              </div>
              <span className="badge badge-emerald" style={{ fontSize: '0.9rem', padding: '6px 14px' }}>
                {stats.accuracyPct === 100
                  ? 'إتقان تام ١٠٠٪ 🌟'
                  : stats.accuracyPct >= 85
                    ? 'ممتاز'
                    : stats.accuracyPct >= 70
                      ? 'جيد جداً'
                      : 'يحتاج مراجعة'}
              </span>
            </div>
          )}

          {stats.mistakeAyahs.length > 0 && (
            <div>
              <h4 style={{ margin: '0 0 10px', fontSize: '0.96rem', color: 'var(--status-error-ink)', display: 'flex', alignItems: 'center', gap: 7 }}>
                <AlertTriangle size={17} />
                <span>الآيات التي حدثت بها أخطاء للمراجعة ({toArabicDigits(stats.mistakeAyahs.length)} آية):</span>
              </h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {stats.mistakeAyahs.map(({ surah, ayah, tokens }) => (
                  <div key={ayah.n} className="mistake-ayah-review-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span className="badge badge-danger">
                        ⚠ {surah.name} — الآية {toArabicDigits(ayah.i)} (تحتاج مراجعة)
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        ص {toArabicDigits(ayah.p)}
                      </span>
                    </div>
                    <div className="quran-text" style={{ fontSize: '23px', lineHeight: 2.3 }}>
                      {tokens.map((tok) => {
                        const isMissed = wordStates[tok.key]?.status === 'failed';
                        return (
                          <span key={tok.key} className={isMissed ? 'missed-review-highlight' : ''}>
                            <ColoredQuranText text={tok.word} colorize />{' '}
                          </span>
                        );
                      })}
                      <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
