import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import { RECITERS } from '../data/halaqatData';
import {
  getAyahAudioUrl,
  isStandaloneWaqfToken,
  matchSpokenToUthmani,
  toArabicDigits,
  tokenizeArabicTranscript,
} from '../utils/arabic';
import { ColoredQuranText } from './ColoredQuranText';
import { AyahEndMark, BismillahBanner, SurahHeaderBanner } from './Ornaments';

const MAX_ATTEMPTS = 3;

export default function HifzTrainerView({
  quranData,
  memorizedSurahs,
  onCycleSurahStatus,
}) {
  const [selectedSurahNum, setSelectedSurahNum] = useState(112); // سورة الإخلاص
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(4);
  const [hideMode, setHideMode] = useState('half'); // 'half' | 'all' | 'none'
  const [speechLang, setSpeechLang] = useState('ar-SA');

  // Voice Test State per blank word
  const [wordStates, setWordStates] = useState({}); // key -> { status: 'correct'|'revealed', attempts, spoken? }
  const [currentAttempts, setCurrentAttempts] = useState(0);
  const [wrongShakeKey, setWrongShakeKey] = useState(null);
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error'|'reveal'|'info', text }
  const [liveTranscript, setLiveTranscript] = useState('');
  const [manualInput, setManualInput] = useState('');

  // Speech Recognition refs
  const recognitionRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const shouldKeepListeningRef = useRef(false);
  const lastProcessedChunkRef = useRef('');

  // Audio Loop Trainer state
  const audioRef = useRef(null);
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [loopTarget, setLoopTarget] = useState(3);
  const [loopPlaying, setLoopPlaying] = useState(false);
  const [activeAudioIdx, setActiveAudioIdx] = useState(0);
  const [currentCycle, setCurrentCycle] = useState(1);

  const [progressFilter, setProgressFilter] = useState('all');

  const surah = quranData?.surahs[selectedSurahNum - 1] || null;

  useEffect(() => {
    if (!surah) return;
    setFromAyah(1);
    setToAyah(Math.min(surah.count, 7));
    resetVoiceTest();
    setLoopPlaying(false);
    setActiveAudioIdx(0);
    setCurrentCycle(1);
  }, [selectedSurahNum, surah]);

  const practiceAyahs = useMemo(() => {
    if (!surah) return [];
    const start = Math.max(1, Math.min(fromAyah, surah.count));
    const end = Math.max(start, Math.min(toAyah, surah.count));
    return surah.ayahs.slice(start - 1, end);
  }, [surah, fromAyah, toAyah]);

  // Tokenize practice ayahs into ordered words & identify blank slots
  const tokenizedAyahs = useMemo(() => {
    let blankOrder = 0;
    return practiceAyahs.map((ayah) => {
      const rawWords = ayah.t.split(' ').filter(Boolean);
      const tokens = rawWords.map((word, wIdx) => {
        const key = `${ayah.n}-${wIdx}`;
        const waqfOnly = isStandaloneWaqfToken(word);
        const isBlank =
          !waqfOnly &&
          (hideMode === 'all' || (hideMode === 'half' && wIdx % 2 === 1));
        const order = isBlank ? blankOrder++ : -1;
        return { key, word, waqfOnly, isBlank, order, ayahNum: ayah.i };
      });
      return { ayah, tokens };
    });
  }, [practiceAyahs, hideMode]);

  const allBlankTokens = useMemo(
    () => tokenizedAyahs.flatMap((a) => a.tokens.filter((t) => t.isBlank)),
    [tokenizedAyahs]
  );

  // Active target blank = first blank not yet resolved
  const activeBlank = useMemo(
    () => allBlankTokens.find((t) => !wordStates[t.key]) || null,
    [allBlankTokens, wordStates]
  );

  // Refs to avoid stale closures inside SpeechRecognition callbacks
  const activeBlankRef = useRef(activeBlank);
  const allBlankTokensRef = useRef(allBlankTokens);
  const wordStatesRef = useRef(wordStates);
  const currentAttemptsRef = useRef(currentAttempts);

  useEffect(() => {
    activeBlankRef.current = activeBlank;
    allBlankTokensRef.current = allBlankTokens;
    wordStatesRef.current = wordStates;
    currentAttemptsRef.current = currentAttempts;
  }, [activeBlank, allBlankTokens, wordStates, currentAttempts]);

  function resetVoiceTest() {
    setWordStates({});
    setCurrentAttempts(0);
    setWrongShakeKey(null);
    setFeedback(null);
    setLiveTranscript('');
    lastProcessedChunkRef.current = '';
  }

  // Evaluate spoken candidate words (supports multiple alternatives from SpeechRecognition!)
  const evaluateSpokenInput = useCallback((alternativesList) => {
    const target = activeBlankRef.current;
    if (!target) return;

    // Try every SpeechRecognition alternative to find if ANY matches the target or consecutive targets
    let bestMatchedCount = 0;
    let bestMatchedEntries = [];

    const remainingBlanks = allBlankTokensRef.current.filter(
      (b) => !wordStatesRef.current[b.key]
    );

    for (const altText of alternativesList) {
      const spokenWords = tokenizeArabicTranscript(altText);
      if (!spokenWords.length) continue;

      // Scan spoken words sequentially against remaining blanks (allows reciting full phrases smoothly!)
      let blankIdx = 0;
      const matched = [];
      for (const sw of spokenWords) {
        if (blankIdx >= remainingBlanks.length) break;
        const candidateBlank = remainingBlanks[blankIdx];
        const res = matchSpokenToUthmani(sw, candidateBlank.word);
        if (res.matched) {
          matched.push({ blank: candidateBlank, spoken: sw, score: res.score });
          blankIdx += 1;
        }
      }

      if (matched.length > bestMatchedCount) {
        bestMatchedCount = matched.length;
        bestMatchedEntries = matched;
      }
    }

    if (bestMatchedCount > 0) {
      const updates = {};
      for (const item of bestMatchedEntries) {
        updates[item.blank.key] = {
          status: 'correct',
          attempts: currentAttemptsRef.current + 1,
          spoken: item.spoken,
        };
      }
      setWordStates((prev) => ({ ...prev, ...updates }));
      setCurrentAttempts(0);
      setWrongShakeKey(null);
      const lastWord = bestMatchedEntries[bestMatchedEntries.length - 1].blank.word;
      setFeedback({
        type: 'success',
        text:
          bestMatchedCount > 1
            ? `أحسنت! تم قبول ${toArabicDigits(bestMatchedCount)} كلمات صحيحة متتالية ✓`
            : `أحسنت! الكلمة صحيحة: «${lastWord}» ✓`,
      });
      return;
    }

    // Wrong answer — count attempt (up to 3 attempts, then reveal!)
    const heardPrimary = (alternativesList[0] || '').trim();
    if (!heardPrimary) return;

    const nextAttempts = currentAttemptsRef.current + 1;
    setWrongShakeKey(target.key);
    setTimeout(() => setWrongShakeKey(null), 500);

    if (nextAttempts >= MAX_ATTEMPTS) {
      setWordStates((prev) => ({
        ...prev,
        [target.key]: {
          status: 'revealed',
          attempts: MAX_ATTEMPTS,
          spoken: heardPrimary,
        },
      }));
      setCurrentAttempts(0);
      setFeedback({
        type: 'reveal',
        text: `انتهت المحاولات الثلاث — الكلمة الصحيحة هي: «${target.word}» (انتقلنا للكلمة التالية)`,
      });
    } else {
      setCurrentAttempts(nextAttempts);
      const left = MAX_ATTEMPTS - nextAttempts;
      setFeedback({
        type: 'error',
        text: `خطأ — سُمع: «${heardPrimary}» • تبقّى ${toArabicDigits(left)} من ${toArabicDigits(MAX_ATTEMPTS)} محاولات`,
      });
    }
  }, []);

  const stopListening = useCallback(() => {
    shouldKeepListeningRef.current = false;
    setIsListening(false);
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore stop errors
    }
  }, []);

  const startListening = useCallback(() => {
    if (!speechSupported) {
      setFeedback({
        type: 'error',
        text: 'متصفحك لا يدعم التعرف على الصوت مباشرة — استخدم Chrome أو Edge، أو اكتب الكلمة في خانة الاختبار أدناه.',
      });
      return;
    }
    if (!activeBlankRef.current) {
      resetVoiceTest();
    }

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
        text: 'الميكروفون مفتوح ويستمع الآن... اتلُ الكلمة المظللة بالذهبي بصوت واضح.',
      });
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          const alts = [];
          for (let j = 0; j < result.length; j++) {
            alts.push(result[j].transcript.trim());
          }
          const primary = alts[0] || '';
          setLiveTranscript(primary);
          if (primary && primary !== lastProcessedChunkRef.current) {
            lastProcessedChunkRef.current = primary;
            evaluateSpokenInput(alts);
            setTimeout(() => {
              lastProcessedChunkRef.current = '';
            }, 600);
          }
        } else {
          interim += result[0].transcript + ' ';
        }
      }
      if (interim.trim()) {
        setLiveTranscript(interim.trim());
      }
    };

    recognition.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        shouldKeepListeningRef.current = false;
        setIsListening(false);
        setFeedback({
          type: 'error',
          text: 'يرجى السماح بصلاحية الميكروفون من إعدادات المتصفح لبدء التسميع الصوتي.',
        });
      }
    };

    recognition.onend = () => {
      if (shouldKeepListeningRef.current && activeBlankRef.current) {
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
    shouldKeepListeningRef.current = true;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
    }
  }, [speechLang, speechSupported, evaluateSpokenInput]);

  // Stop listening automatically once all blanks are completed
  useEffect(() => {
    if (allBlankTokens.length > 0 && !activeBlank && isListening) {
      stopListening();
      setFeedback({
        type: 'success',
        text: 'ما شاء الله! أتممت اختبار التسميع الصوتي لهذا المقطع بنجاح.',
      });
    }
  }, [activeBlank, allBlankTokens.length, isListening, stopListening]);

  useEffect(() => () => stopListening(), [stopListening]);

  // Audio Loop Trainer
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !practiceAyahs.length) return;
    if (!loopPlaying) {
      audio.pause();
      return;
    }
    const current = practiceAyahs[activeAudioIdx];
    if (!current) return;
    const url = getAyahAudioUrl(reciterId, current.n);
    if (audio.src !== url) audio.src = url;
    audio.play().catch(() => setLoopPlaying(false));
  }, [loopPlaying, activeAudioIdx, reciterId, practiceAyahs]);

  function handleLoopEnded() {
    if (activeAudioIdx + 1 < practiceAyahs.length) {
      setActiveAudioIdx((i) => i + 1);
    } else if (currentCycle < loopTarget) {
      setCurrentCycle((c) => c + 1);
      setActiveAudioIdx(0);
    } else {
      setLoopPlaying(false);
      setCurrentCycle(1);
      setActiveAudioIdx(0);
    }
  }

  // Test summary counters
  const testStats = useMemo(() => {
    let correct = 0;
    let revealed = 0;
    for (const b of allBlankTokens) {
      const st = wordStates[b.key];
      if (st?.status === 'correct') correct += 1;
      else if (st?.status === 'revealed') revealed += 1;
    }
    const total = allBlankTokens.length;
    const answered = correct + revealed;
    const scorePct = answered > 0 ? Math.round((correct / answered) * 100) : 0;
    return { total, correct, revealed, answered, scorePct };
  }, [allBlankTokens, wordStates]);

  // 114-Surah Memorization Map statistics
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <audio ref={audioRef} onEnded={handleLoopEnded} />

      {/* Header */}
      <section className="halaqat-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f', marginBottom: 8 }}>
            <Mic size={14} />
            <span>اختبار التسميع الصوتي بالذكاء اللغوي العربي</span>
          </span>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.6rem', fontFamily: 'var(--font-editorial)' }}>
            رفيق الحفظ والتسميع الصوتي التفاعلي
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.86)', fontSize: '0.9rem', maxWidth: '64ch' }}>
            تُخفى الكلمات وتقرأ بصوتك في الميكروفون؛ عند الصواب تظهر الكلمة بعلامة خضراء ✓، وعند الخطأ يُنبهك ولك ٣ محاولات قبل إظهارها للتثبيت والانتقال لما بعدها.
          </p>
        </div>

        <div style={{ textAlign: 'center', minWidth: 150 }}>
          <div style={{ fontSize: '1.9rem', fontWeight: 700, color: '#f3d78f' }}>
            {toArabicDigits(testStats.correct)} / {toArabicDigits(testStats.total)}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'rgba(250, 245, 232, 0.8)' }}>
            كلمات صحيحة في هذا الاختبار
          </div>
        </div>
      </section>

      {/* Configuration & Voice Controls */}
      <section className="card" style={{ padding: 18 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              السورة
            </label>
            <select
              className="select"
              value={selectedSurahNum}
              onChange={(e) => setSelectedSurahNum(Number(e.target.value))}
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
              onChange={(e) => {
                setFromAyah(Math.max(1, Math.min(surah.count, Number(e.target.value) || 1)));
                resetVoiceTest();
              }}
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
              onChange={(e) => {
                setToAyah(Math.max(fromAyah, Math.min(surah.count, Number(e.target.value) || fromAyah)));
                resetVoiceTest();
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              لهجة الاستماع العربي
            </label>
            <select
              className="select"
              value={speechLang}
              onChange={(e) => setSpeechLang(e.target.value)}
            >
              <option value="ar-SA">العربية الفصحى (السعودية)</option>
              <option value="ar-EG">العربية (مصر)</option>
              <option value="ar-AE">العربية (الخليج)</option>
              <option value="ar-JO">العربية (الشام)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              القارئ للتلقين
            </label>
            <select className="select" value={reciterId} onChange={(e) => setReciterId(e.target.value)}>
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mode Switch + Big Voice Mic Button */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div className="segmented" role="group" aria-label="مستوى الإخفاء">
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'half' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('half');
                resetVoiceTest();
              }}
            >
              <EyeOff size={14} />
              <span>إخفاء كلمات</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'all' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('all');
                resetVoiceTest();
              }}
            >
              <EyeOff size={14} />
              <span>تسميع كامل</span>
            </button>
            <button
              type="button"
              className={`segmented-btn ${hideMode === 'none' ? 'active' : ''}`}
              onClick={() => {
                setHideMode('none');
                resetVoiceTest();
              }}
            >
              <Eye size={14} />
              <span>عرض للمراجعة</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {hideMode !== 'none' && (
              <button
                id="voice-test-mic-btn"
                type="button"
                className={`voice-mic-btn ${isListening ? 'listening' : ''}`}
                onClick={isListening ? stopListening : startListening}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                <span>{isListening ? 'إيقاف الميكروفون' : 'ابدأ التسميع بالصوت'}</span>
              </button>
            )}

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                if (loopPlaying) setLoopPlaying(false);
                else {
                  setActiveAudioIdx(0);
                  setCurrentCycle(1);
                  setLoopPlaying(true);
                }
              }}
            >
              {loopPlaying ? <Pause size={14} /> : <Volume2 size={14} />}
              <span>
                {loopPlaying
                  ? `إيقاف (${toArabicDigits(currentCycle)}/${toArabicDigits(loopTarget)})`
                  : 'استماع وتكرار'}
              </span>
            </button>

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                stopListening();
                resetVoiceTest();
              }}
            >
              <RotateCcw size={14} />
              <span>إعادة</span>
            </button>
          </div>
        </div>

        {/* Live Feedback & Transcript Banner */}
        {hideMode !== 'none' && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: 13,
              marginBottom: 14,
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
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, fontSize: '0.88rem' }}>
              {feedback?.type === 'success' && <CheckCircle2 size={18} />}
              {feedback?.type === 'error' && <XCircle size={18} />}
              {feedback?.type === 'reveal' && <AlertCircle size={18} />}
              {(!feedback || feedback.type === 'info') && <Mic size={17} />}
              <span>
                {feedback?.text ||
                  'اضغط «ابدأ التسميع بالصوت» واتلُ الكلمة المظللة بالذهبي — أو جرّب الكتابة السريعة أدناه.'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {activeBlank && (
                <span className="badge badge-gold">
                  المحاولة: {toArabicDigits(currentAttempts)} / {toArabicDigits(MAX_ATTEMPTS)}
                </span>
              )}
              {liveTranscript && (
                <span className="badge badge-neutral">سُمع: «{liveTranscript}»</span>
              )}
            </div>
          </div>
        )}

        {/* Interactive Authentic Mushaf Box */}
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

            <div className="mushaf-flow quran-text" style={{ fontSize: '28px' }}>
              {tokenizedAyahs.map(({ ayah, tokens }, idx) => {
                const isAudioOn = loopPlaying && activeAudioIdx === idx;
                return (
                  <span key={ayah.n} className={`mushaf-ayah-inline ${isAudioOn ? 'playing' : ''}`}>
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

                      if (st?.status === 'revealed') {
                        return (
                          <span
                            key={tok.key}
                            className="voice-token revealed-after-3"
                            title="أُظهرت بعد ٣ محاولات للمراجعة"
                          >
                            <span>
                              <ColoredQuranText text={tok.word} colorize />
                            </span>
                            <span className="token-mark-warn">!</span>
                          </span>
                        );
                      }

                      return (
                        <span
                          key={tok.key}
                          className={`voice-token ${isShaking ? 'wrong-shake' : isActive ? 'blank-active' : 'blank'}`}
                          title={isActive ? 'اتلُ هذه الكلمة الآن في الميكروفون' : 'كلمة مخفية للتسميع'}
                        >
                          {tok.word}
                        </span>
                      );
                    })}
                    <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                  </span>
                );
              })}
            </div>

            {/* Fallback quick text check (helpful if mic is unavailable or for quiet testing) */}
            {hideMode !== 'none' && activeBlank && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!manualInput.trim()) return;
                  setLiveTranscript(manualInput.trim());
                  evaluateSpokenInput([manualInput.trim()]);
                  setManualInput('');
                }}
                style={{
                  marginTop: 16,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border-subtle)',
                  display: 'flex',
                  gap: 8,
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                <input
                  id="voice-fallback-input"
                  type="text"
                  className="input"
                  style={{ flex: 1, minWidth: 180 }}
                  placeholder="اختبار كتابي بديل (أو قل الكلمة في الميكروفون أعلاه)..."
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
      </section>

      {/* 114-Surah Memorization Progress Map */}
      <section className="card" style={{ padding: 20 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="section-title">
              <Repeat size={19} color="var(--emerald-700)" />
              <span>خريطة حفظ السور ({toArabicDigits(hifzStats.surahsDone)} / ١١٤)</span>
            </h2>
            <p className="section-sub">
              اضغط على أي سورة لتحديث حالتها: غير محددة ← قيد الحفظ ← محفوظة بالكامل
            </p>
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

        <div className="progress-track" style={{ marginBottom: 14 }}>
          <div className="progress-fill" style={{ width: `${hifzStats.pct}%` }} />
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
                  <div style={{ fontFamily: 'var(--font-editorial)', fontWeight: 700, fontSize: '1rem' }}>
                    {s.name}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                    {toArabicDigits(s.count)} آية •{' '}
                    {st === 'memorized' ? 'محفوظة' : st === 'in-progress' ? 'قيد الحفظ' : 'غير محددة'}
                  </div>
                </div>
                {st === 'memorized' ? (
                  <CheckCircle2 size={16} color="var(--status-success-ink)" />
                ) : st === 'in-progress' ? (
                  <Clock size={15} color="var(--status-warn-ink)" />
                ) : (
                  <span style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>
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
