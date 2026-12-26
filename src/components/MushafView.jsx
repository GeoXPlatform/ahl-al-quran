import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  List,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { JUZ_LIST, QURAN_FONTS, RECITERS } from '../data/halaqatData';
import {
  getAyahAudioUrl,
  normalizeArabicForSearch,
  toArabicDigits,
} from '../utils/arabic';
import { AyahEndMark, BismillahBanner, SurahHeaderBanner } from './Ornaments';

export default function MushafView({
  quranData,
  initialTarget,
  bookmarks,
  onToggleBookmark,
  onUpdateLastRead,
  onMarkWirdPage,
}) {
  const [viewMode, setViewMode] = useState('page'); // 'page' (604 Mushaf pages) | 'surah'
  const [currentPage, setCurrentPage] = useState(initialTarget?.page || 1);
  const [currentSurahNum, setCurrentSurahNum] = useState(initialTarget?.surah || 1);
  const [sidebarTab, setSidebarTab] = useState('surahs'); // 'surahs' | 'juz' | 'search' | 'bookmarks'
  const [surahFilter, setSurahFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [pageInput, setPageInput] = useState(String(initialTarget?.page || 1));

  // Typography & Paper preferences
  const [fontSize, setFontSize] = useState(30);
  const [quranFont, setQuranFont] = useState('amiri-quran');
  const [paperMode, setPaperMode] = useState('parchment'); // 'parchment' | 'pure'

  // Selected Ayah & Tafsir Muyassar cache
  const [selectedAyah, setSelectedAyah] = useState(null);
  const [showTafsir, setShowTafsir] = useState(false);
  const [tafsirCache, setTafsirCache] = useState({});
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Audio Recitation State
  const audioRef = useRef(null);
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [playingAyah, setPlayingAyah] = useState(null); // { surahNum, surahName, ayah }
  const [isPlaying, setIsPlaying] = useState(false);
  const [repeatCount, setRepeatCount] = useState(1); // 1 | 3 | 5 | 0 (infinite)
  const repeatDoneRef = useRef(0);
  const [audioError, setAudioError] = useState('');

  // Sync external navigation target (from Home or Halaqat syllabus)
  useEffect(() => {
    if (!initialTarget || !quranData) return;
    if (initialTarget.page) {
      setCurrentPage(initialTarget.page);
      setPageInput(String(initialTarget.page));
    }
    if (initialTarget.surah) {
      setCurrentSurahNum(initialTarget.surah);
    }
    if (initialTarget.ayahGlobal) {
      for (const s of quranData.surahs) {
        const found = s.ayahs.find((a) => a.n === initialTarget.ayahGlobal);
        if (found) {
          setSelectedAyah({ surah: s, ayah: found });
          break;
        }
      }
    }
  }, [initialTarget, quranData]);

  // Build 604-page map and flat global ayah index once
  const { pageMap, allAyahs } = useMemo(() => {
    if (!quranData) return { pageMap: {}, allAyahs: [] };
    const pages = {};
    const flat = [];
    for (const surah of quranData.surahs) {
      for (const ayah of surah.ayahs) {
        flat.push({ surah, ayah });
        if (!pages[ayah.p]) pages[ayah.p] = [];
        const groups = pages[ayah.p];
        const lastGroup = groups[groups.length - 1];
        if (lastGroup && lastGroup.surah.n === surah.n) {
          lastGroup.ayahs.push(ayah);
        } else {
          groups.push({ surah, ayahs: [ayah] });
        }
      }
    }
    return { pageMap: pages, allAyahs: flat };
  }, [quranData]);

  // Search index built lazily only when user searches
  const searchResults = useMemo(() => {
    const q = normalizeArabicForSearch(searchQuery);
    if (q.length < 2 || !allAyahs.length) return [];
    const results = [];
    for (let i = 0; i < allAyahs.length; i++) {
      const entry = allAyahs[i];
      if (normalizeArabicForSearch(entry.ayah.t).includes(q)) {
        results.push(entry);
        if (results.length >= 60) break;
      }
    }
    return results;
  }, [searchQuery, allAyahs]);

  const filteredSurahs = useMemo(() => {
    if (!quranData) return [];
    const q = normalizeArabicForSearch(surahFilter);
    if (!q) return quranData.surahs;
    return quranData.surahs.filter(
      (s) =>
        normalizeArabicForSearch(s.name).includes(q) ||
        s.en.toLowerCase().includes(surahFilter.trim().toLowerCase()) ||
        String(s.n) === surahFilter.trim()
    );
  }, [quranData, surahFilter]);

  const currentPageGroups = pageMap[currentPage] || [];
  const currentSurah = quranData?.surahs[currentSurahNum - 1];

  // Track last read location automatically
  useEffect(() => {
    if (!quranData) return;
    if (viewMode === 'page' && currentPageGroups.length > 0) {
      const firstGroup = currentPageGroups[0];
      const firstAyah = firstGroup.ayahs[0];
      onUpdateLastRead({
        page: currentPage,
        surah: firstGroup.surah.n,
        juz: firstAyah.j,
      });
    } else if (viewMode === 'surah' && currentSurah) {
      onUpdateLastRead({
        page: currentSurah.firstPage,
        surah: currentSurah.n,
        juz: currentSurah.juzStart,
      });
    }
  }, [currentPage, currentSurahNum, viewMode, quranData]);

  // Keyboard page navigation (RTL: ArrowLeft = next page, ArrowRight = previous page)
  useEffect(() => {
    function handleKey(e) {
      if (
        viewMode !== 'page' ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        goToPage(currentPage + 1);
      } else if (e.key === 'ArrowRight') {
        goToPage(currentPage - 1);
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentPage, viewMode]);

  function goToPage(p) {
    const clamped = Math.max(1, Math.min(604, Number(p) || 1));
    setCurrentPage(clamped);
    setPageInput(String(clamped));
    const groups = pageMap[clamped];
    if (groups?.length) {
      setCurrentSurahNum(groups[0].surah.n);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSurah(surah) {
    setCurrentSurahNum(surah.n);
    setCurrentPage(surah.firstPage);
    setPageInput(String(surah.firstPage));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Fetch Tafsir Muyassar on-demand for a surah and cache it
  async function loadTafsirForSurah(surahNum) {
    if (tafsirCache[surahNum]) return;
    setTafsirLoading(true);
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/ar.muyassar`);
      const json = await res.json();
      if (json?.code === 200 && json?.data?.ayahs) {
        const map = {};
        for (const a of json.data.ayahs) {
          map[a.numberInSurah] = a.text;
        }
        setTafsirCache((prev) => ({ ...prev, [surahNum]: map }));
      }
    } catch {
      // Graceful offline fallback handled in render
    } finally {
      setTafsirLoading(false);
    }
  }

  function handleSelectAyah(surah, ayah) {
    setSelectedAyah({ surah, ayah });
    if (showTafsir) {
      loadTafsirForSurah(surah.n);
    }
  }

  function handleToggleTafsir(surah) {
    const next = !showTafsir;
    setShowTafsir(next);
    if (next && surah) {
      loadTafsirForSurah(surah.n);
    }
  }

  // Audio playback controls
  function startPlayAyah(surah, ayah, customRepeat) {
    setAudioError('');
    if (customRepeat !== undefined) {
      setRepeatCount(customRepeat);
    }
    repeatDoneRef.current = 0;
    setPlayingAyah({ surah, ayah });
    setSelectedAyah({ surah, ayah });
    setIsPlaying(true);

    if (viewMode === 'page' && ayah.p !== currentPage) {
      setCurrentPage(ayah.p);
      setPageInput(String(ayah.p));
    }
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !playingAyah) return;
    const url = getAyahAudioUrl(reciterId, playingAyah.ayah.n);
    if (audio.src !== url) {
      audio.src = url;
    }
    if (isPlaying) {
      audio.play().catch(() => {
        setAudioError('تعذر تشغيل التلاوة تلقائياً — اضغط زر التشغيل للمتابعة.');
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [playingAyah, reciterId, isPlaying]);

  function handleAudioEnded() {
    if (!playingAyah || !allAyahs.length) return;
    repeatDoneRef.current += 1;

    if (repeatCount === 0 || repeatDoneRef.current < repeatCount) {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      return;
    }

    // Advance to next Ayah seamlessly
    const nextGlobal = playingAyah.ayah.n + 1;
    if (nextGlobal <= 6236) {
      const nextEntry = allAyahs[nextGlobal - 1];
      if (nextEntry) {
        repeatDoneRef.current = 0;
        setPlayingAyah(nextEntry);
        setSelectedAyah(nextEntry);
        if (viewMode === 'page' && nextEntry.ayah.p !== currentPage) {
          setCurrentPage(nextEntry.ayah.p);
          setPageInput(String(nextEntry.ayah.p));
        } else if (viewMode === 'surah' && nextEntry.surah.n !== currentSurahNum) {
          setCurrentSurahNum(nextEntry.surah.n);
        }
        return;
      }
    }
    setIsPlaying(false);
  }

  function stepPlayingAyah(delta) {
    if (!playingAyah || !allAyahs.length) return;
    const targetGlobal = Math.max(1, Math.min(6236, playingAyah.ayah.n + delta));
    const entry = allAyahs[targetGlobal - 1];
    if (entry) startPlayAyah(entry.surah, entry.ayah);
  }

  async function copyAyah(surah, ayah) {
    const formatted = `﴿${ayah.t}﴾\n[${surah.name}: ${toArabicDigits(ayah.i)}]`;
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedId(ayah.n);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  }

  if (!quranData) {
    return (
      <div className="card" style={{ padding: 48, textAlign: 'center' }}>
        <p style={{ fontSize: '1.1rem', margin: 0 }}>جارٍ تحميل المصحف الشريف كاملاً بالرسم العثماني...</p>
      </div>
    );
  }

  const pageMetaFirstAyah = currentPageGroups[0]?.ayahs[0];
  const pageSurahNames = currentPageGroups.map((g) => g.surah.name).join(' • ');
  const currentJuz = pageMetaFirstAyah?.j || 1;
  const currentHizb = pageMetaFirstAyah ? Math.ceil(pageMetaFirstAyah.h / 4) : 1;

  const isSelectedBookmarked =
    selectedAyah && bookmarks.some((b) => b.ayahGlobal === selectedAyah.ayah.n);

  return (
    <div
      className={`mushaf-layout quran-font-${quranFont}`}
      data-paper={paperMode}
    >
      {/* Hidden audio engine */}
      <audio
        ref={audioRef}
        onEnded={handleAudioEnded}
        onError={() => {
          setAudioError('تعذر الاتصال بخادم الصوت حالياً.');
          setIsPlaying(false);
        }}
      />

      {/* Index Sidebar (Surahs / Juzs / Search / Bookmarks) */}
      <aside className="card mushaf-sidebar" aria-label="فهرس المصحف والبحث">
        <div className="sidebar-tabs" role="tablist">
          {[
            { id: 'surahs', label: 'السور' },
            { id: 'juz', label: 'الأجزاء' },
            { id: 'search', label: 'بحث' },
            { id: 'bookmarks', label: `فواصل (${toArabicDigits(bookmarks.length)})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={sidebarTab === t.id}
              className={`sidebar-tab ${sidebarTab === t.id ? 'active' : ''}`}
              onClick={() => setSidebarTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {sidebarTab === 'surahs' && (
          <>
            <div className="sidebar-search-wrap">
              <input
                type="search"
                className="input"
                placeholder="ابحث عن سورة بالاسم أو الرقم..."
                value={surahFilter}
                onChange={(e) => setSurahFilter(e.target.value)}
                aria-label="بحث في فهرس السور"
              />
            </div>
            <div className="sidebar-list">
              {filteredSurahs.map((s) => (
                <button
                  key={s.n}
                  type="button"
                  className={`surah-list-item ${currentSurahNum === s.n ? 'active' : ''}`}
                  onClick={() => openSurah(s)}
                >
                  <div className="surah-list-right">
                    <span className="surah-index-badge">{toArabicDigits(s.n)}</span>
                    <div>
                      <div className="surah-list-title">{s.name}</div>
                      <div className="surah-list-sub">
                        {s.type} • {toArabicDigits(s.count)} آية
                      </div>
                    </div>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    ص {toArabicDigits(s.firstPage)}
                  </span>
                </button>
              ))}
            </div>
          </>
        )}

        {sidebarTab === 'juz' && (
          <div className="sidebar-list">
            {JUZ_LIST.map((j) => (
              <button
                key={j.number}
                type="button"
                className={`surah-list-item ${currentJuz === j.number && viewMode === 'page' ? 'active' : ''}`}
                onClick={() => {
                  setViewMode('page');
                  goToPage(j.page);
                }}
              >
                <div className="surah-list-right">
                  <span className="surah-index-badge">{toArabicDigits(j.number)}</span>
                  <div>
                    <div className="surah-list-title">{j.name}</div>
                    <div className="surah-list-sub">بداية: {j.label}</div>
                  </div>
                </div>
                <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                  ص {toArabicDigits(j.page)}
                </span>
              </button>
            ))}
          </div>
        )}

        {sidebarTab === 'search' && (
          <>
            <div className="sidebar-search-wrap">
              <div style={{ position: 'relative' }}>
                <input
                  id="quran-fulltext-search"
                  type="search"
                  className="input"
                  placeholder="ابحث في ٦٬٢٣٦ آية (بدون تشكيل)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="البحث الشامل في آيات القرآن الكريم"
                />
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 6 }}>
                {searchQuery.trim().length < 2
                  ? 'اكتب كلمتين أو أكثر للبحث الدقيق في نص القرآن'
                  : `تم العثور على ${toArabicDigits(searchResults.length)} نتيجة`}
              </div>
            </div>
            <div className="sidebar-list">
              {searchResults.map(({ surah, ayah }) => (
                <button
                  key={ayah.n}
                  type="button"
                  className="surah-list-item"
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}
                  onClick={() => {
                    setCurrentSurahNum(surah.n);
                    setCurrentPage(ayah.p);
                    setPageInput(String(ayah.p));
                    setSelectedAyah({ surah, ayah });
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--gold-700)', fontWeight: 600 }}>
                    <span>
                      {surah.name} • آية {toArabicDigits(ayah.i)}
                    </span>
                    <span>ص {toArabicDigits(ayah.p)}</span>
                  </div>
                  <div className="quran-text" style={{ fontSize: '1.1rem', lineHeight: 1.9 }}>
                    {ayah.t}
                  </div>
                </button>
              ))}
            </div>
          </>
        )}

        {sidebarTab === 'bookmarks' && (
          <div className="sidebar-list">
            {bookmarks.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--ink-muted)', fontSize: '0.86rem' }}>
                لا توجد فواصل محفوظة بعد. اضغط على أي آية في المصحف ثم اختر «حفظ فاصلة».
              </div>
            ) : (
              bookmarks.map((b) => (
                <button
                  key={b.ayahGlobal}
                  type="button"
                  className="surah-list-item"
                  onClick={() => {
                    setCurrentSurahNum(b.surahNum);
                    setCurrentPage(b.page);
                    setPageInput(String(b.page));
                    const s = quranData.surahs[b.surahNum - 1];
                    const a = s?.ayahs[b.ayahInSurah - 1];
                    if (s && a) setSelectedAyah({ surah: s, ayah: a });
                  }}
                >
                  <div>
                    <div className="surah-list-title">{b.surahName}</div>
                    <div className="surah-list-sub">
                      الآية {toArabicDigits(b.ayahInSurah)} • صفحة {toArabicDigits(b.page)}
                    </div>
                  </div>
                  <BookmarkCheck size={17} color="var(--gold-600)" />
                </button>
              ))
            )}
          </div>
        )}
      </aside>

      {/* Main Mushaf Reading Area */}
      <section aria-label="قارئ المصحف الشريف">
        {/* Reading Toolbar */}
        <div className="card mushaf-toolbar">
          <div className="toolbar-group">
            <div className="segmented" role="group" aria-label="وضع العرض">
              <button
                id="mode-mushaf-page"
                type="button"
                className={`segmented-btn ${viewMode === 'page' ? 'active' : ''}`}
                onClick={() => setViewMode('page')}
              >
                <BookOpen size={15} />
                <span>المصحف (٦٠٤ صفحات)</span>
              </button>
              <button
                id="mode-surah-verses"
                type="button"
                className={`segmented-btn ${viewMode === 'surah' ? 'active' : ''}`}
                onClick={() => setViewMode('surah')}
              >
                <List size={15} />
                <span>السورة آية بآية</span>
              </button>
            </div>

            {viewMode === 'page' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  goToPage(pageInput);
                }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              >
                <label htmlFor="page-jump-input" style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  صفحة:
                </label>
                <input
                  id="page-jump-input"
                  type="number"
                  min={1}
                  max={604}
                  className="input"
                  style={{ width: 72, padding: '6px 8px', textAlign: 'center' }}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                />
              </form>
            )}
          </div>

          <div className="toolbar-group">
            <select
              className="select"
              style={{ width: 'auto', padding: '7px 10px', fontSize: '0.82rem' }}
              value={quranFont}
              onChange={(e) => setQuranFont(e.target.value)}
              aria-label="اختيار الخط القرآني"
            >
              {QURAN_FONTS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>

            <div className="font-size-control" aria-label="حجم الخط القرآني">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(20, s - 2))}
                title="تصغير الخط"
                aria-label="تصغير الخط"
              >
                <Minus size={14} />
              </button>
              <span style={{ fontSize: '0.78rem', minWidth: 30, textAlign: 'center' }}>
                {toArabicDigits(fontSize)}
              </span>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(46, s + 2))}
                title="تكبير الخط"
                aria-label="تكبير الخط"
              >
                <Plus size={14} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setPaperMode((p) => (p === 'parchment' ? 'pure' : 'parchment'))}
              title="تبديل لون ورق المصحف"
            >
              <FileText size={14} />
              <span>{paperMode === 'parchment' ? 'ورق المصحف' : 'ورق أبيض'}</span>
            </button>
          </div>
        </div>

        {/* MODE 1: Authentic 604-Page Medina Mushaf */}
        {viewMode === 'page' && (
          <div className="mushaf-page-outer">
            <div className="mushaf-page-inner">
              <div className="mushaf-page-header">
                <span>{pageSurahNames}</span>
                <span>
                  الجزء {toArabicDigits(currentJuz)} • الحزب {toArabicDigits(currentHizb)}
                </span>
              </div>

              {currentPageGroups.map((group) => {
                const startsSurah = group.ayahs[0]?.i === 1;
                return (
                  <div key={`${currentPage}-${group.surah.n}`}>
                    {startsSurah && (
                      <>
                        <SurahHeaderBanner
                          name={group.surah.name}
                          type={group.surah.type}
                          count={group.surah.count}
                          number={group.surah.n}
                        />
                        {group.surah.hasBasmalah && (
                          <BismillahBanner basmalah={quranData.basmalah} />
                        )}
                      </>
                    )}

                    <div
                      className="mushaf-flow quran-text"
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      {group.ayahs.map((ayah) => {
                        const isSel = selectedAyah?.ayah.n === ayah.n;
                        const isPlay = playingAyah?.ayah.n === ayah.n;
                        return (
                          <span
                            key={ayah.n}
                            role="button"
                            tabIndex={0}
                            className={`mushaf-ayah-inline ${isSel ? 'selected' : ''} ${isPlay ? 'playing' : ''}`}
                            onClick={() => handleSelectAyah(group.surah, ayah)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleSelectAyah(group.surah, ayah);
                              }
                            }}
                          >
                            {ayah.t}
                            <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Selected Ayah Inspector Panel */}
              {selectedAyah && (
                <div className="ayah-inspector" role="region" aria-label="أدوات الآية المختارة">
                  <div className="ayah-inspector-head">
                    <div>
                      <strong style={{ color: 'var(--emerald-800)' }}>
                        {selectedAyah.surah.name} — الآية {toArabicDigits(selectedAyah.ayah.i)}
                      </strong>
                      <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginInlineStart: 10 }}>
                        صفحة {toArabicDigits(selectedAyah.ayah.p)} • الجزء {toArabicDigits(selectedAyah.ayah.j)}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setSelectedAyah(null)}
                      aria-label="إغلاق لوحة الآية"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="ayah-inspector-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => startPlayAyah(selectedAyah.surah, selectedAyah.ayah, 1)}
                    >
                      <Play size={14} />
                      <span>تلاوة الآية</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-gold btn-sm"
                      onClick={() => startPlayAyah(selectedAyah.surah, selectedAyah.ayah, 3)}
                    >
                      <Repeat size={14} />
                      <span>تكرار ٣ مرات للحفظ</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleToggleTafsir(selectedAyah.surah)}
                    >
                      <BookOpen size={14} />
                      <span>{showTafsir ? 'إخفاء التفسير' : 'التفسير الميسر'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onToggleBookmark(selectedAyah.surah, selectedAyah.ayah)}
                    >
                      {isSelectedBookmarked ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
                      <span>{isSelectedBookmarked ? 'محفوظة في الفواصل' : 'حفظ فاصلة'}</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => copyAyah(selectedAyah.surah, selectedAyah.ayah)}
                    >
                      {copiedId === selectedAyah.ayah.n ? <Check size={14} /> : <Copy size={14} />}
                      <span>{copiedId === selectedAyah.ayah.n ? 'تم النسخ' : 'نسخ الآية'}</span>
                    </button>
                  </div>

                  {showTafsir && (
                    <div className="tafsir-box">
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--gold-700)', marginBottom: 6 }}>
                        التفسير الميسر (مجمع الملك فهد لطباعة المصحف الشريف):
                      </div>
                      {tafsirLoading && !tafsirCache[selectedAyah.surah.n] ? (
                        <span>جارٍ تحميل التفسير الميسر...</span>
                      ) : (
                        tafsirCache[selectedAyah.surah.n]?.[selectedAyah.ayah.i] ||
                        'التفسير الميسر غير متاح حالياً دون اتصال بالشبكة.'
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Page Navigation Footer */}
              <div className="mushaf-page-footer">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage <= 1}
                  onClick={() => goToPage(currentPage - 1)}
                >
                  <ChevronRight size={16} />
                  <span>الصفحة السابقة</span>
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="page-medallion">
                    صفحة {toArabicDigits(currentPage)} من ٦٠٤
                  </span>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={onMarkWirdPage}
                    title="أضف هذه الصفحة إلى إنجاز الورد اليومي"
                  >
                    + سجل للورد
                  </button>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={currentPage >= 604}
                  onClick={() => goToPage(currentPage + 1)}
                >
                  <span>الصفحة التالية</span>
                  <ChevronLeft size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: Surah Verse-by-Verse */}
        {viewMode === 'surah' && currentSurah && (
          <div>
            <div className="mushaf-page-outer" style={{ marginBottom: 16 }}>
              <div className="mushaf-page-inner" style={{ padding: '20px 24px' }}>
                <SurahHeaderBanner
                  name={currentSurah.name}
                  type={currentSurah.type}
                  count={currentSurah.count}
                  number={currentSurah.n}
                />
                {currentSurah.hasBasmalah && (
                  <BismillahBanner basmalah={quranData.basmalah} />
                )}
                <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => startPlayAyah(currentSurah, currentSurah.ayahs[0], 1)}
                  >
                    <Volume2 size={15} />
                    <span>تلاوة السورة من البداية</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      const next = !showTafsir;
                      setShowTafsir(next);
                      if (next) loadTafsirForSurah(currentSurah.n);
                    }}
                  >
                    <BookOpen size={15} />
                    <span>{showTafsir ? 'إخفاء التفسير الميسر' : 'إظهار التفسير الميسر'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="verse-list">
              {currentSurah.ayahs.map((ayah) => {
                const isPlay = playingAyah?.ayah.n === ayah.n;
                const isBm = bookmarks.some((b) => b.ayahGlobal === ayah.n);
                return (
                  <article
                    key={ayah.n}
                    className={`verse-card ${isPlay ? 'playing' : ''}`}
                  >
                    <div className="verse-card-top">
                      <span className="badge badge-gold">
                        الآية {toArabicDigits(ayah.i)} • ص {toArabicDigits(ayah.p)} • ج {toArabicDigits(ayah.j)}
                      </span>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => startPlayAyah(currentSurah, ayah, 1)}
                          title="استماع للآية"
                        >
                          <Play size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => startPlayAyah(currentSurah, ayah, 3)}
                          title="تكرار ٣ مرات للحفظ"
                        >
                          <Repeat size={15} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onToggleBookmark(currentSurah, ayah)}
                          title="حفظ فاصلة"
                        >
                          {isBm ? <BookmarkCheck size={15} color="var(--gold-600)" /> : <Bookmark size={15} />}
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyAyah(currentSurah, ayah)}
                          title="نسخ الآية"
                        >
                          {copiedId === ayah.n ? <Check size={15} color="var(--emerald-700)" /> : <Copy size={15} />}
                        </button>
                      </div>
                    </div>

                    <p
                      className="verse-card-text quran-text"
                      style={{ fontSize: `${fontSize}px` }}
                    >
                      {ayah.t}
                      <AyahEndMark number={ayah.i} isSajdah={ayah.s} />
                    </p>

                    {showTafsir && (
                      <div className="tafsir-box">
                        {tafsirCache[currentSurah.n]?.[ayah.i] ||
                          (tafsirLoading ? 'جارٍ تحميل التفسير...' : 'التفسير غير متاح حالياً.')}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Sticky Audio Recitation Dock */}
      {playingAyah && (
        <div className="audio-dock" role="region" aria-label="مشغل التلاوة الصوتية">
          <div className="audio-info">
            <Volume2 size={20} color="#E8C97E" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                {playingAyah.surah.name} — الآية {toArabicDigits(playingAyah.ayah.i)}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'rgba(250, 245, 232, 0.75)' }}>
                {audioError || RECITERS.find((r) => r.id === reciterId)?.name}
              </div>
            </div>
          </div>

          <div className="audio-controls">
            <button
              type="button"
              className="audio-btn"
              onClick={() => stepPlayingAyah(-1)}
              title="الآية السابقة"
              aria-label="الآية السابقة"
            >
              <SkipForward size={16} />
            </button>
            <button
              type="button"
              className="audio-btn audio-btn-main"
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isPlaying ? <Pause size={19} /> : <Play size={19} />}
            </button>
            <button
              type="button"
              className="audio-btn"
              onClick={() => stepPlayingAyah(1)}
              title="الآية التالية"
              aria-label="الآية التالية"
            >
              <SkipBack size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <select
              className="audio-select"
              value={reciterId}
              onChange={(e) => setReciterId(e.target.value)}
              aria-label="اختيار القارئ"
            >
              {RECITERS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              className="audio-select"
              value={repeatCount}
              onChange={(e) => {
                setRepeatCount(Number(e.target.value));
                repeatDoneRef.current = 0;
              }}
              aria-label="عدد تكرار الآية للحفظ"
            >
              <option value={1}>تكرار: ١×</option>
              <option value={3}>تكرار: ٣×</option>
              <option value={5}>تكرار: ٥×</option>
              <option value={0}>تكرار مستمر ∞</option>
            </select>

            <button
              type="button"
              className="audio-btn"
              onClick={() => {
                setIsPlaying(false);
                setPlayingAyah(null);
              }}
              title="إغلاق المشغل"
              aria-label="إغلاق المشغل"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
