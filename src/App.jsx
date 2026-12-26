import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import MushafView from './components/MushafView';
import HalaqatView from './components/HalaqatView';
import HifzTrainerView from './components/HifzTrainerView';
import { RubElHizbEmblem } from './components/Ornaments';
import { INITIAL_HALAQAT, INITIAL_TASMEE_LOGS } from './data/halaqatData';
import { loadStored, saveStored } from './utils/arabic';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [theme, setTheme] = useState(() => loadStored('aaq_theme', 'light'));

  // Authentic complete Uthmani Quran dataset
  const [quranData, setQuranData] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Mushaf navigation target when jumping from Home or Halaqat
  const [mushafTarget, setMushafTarget] = useState(() =>
    loadStored('aaq_last_read', { page: 1, surah: 1, juz: 1 })
  );
  const [lastRead, setLastRead] = useState(() =>
    loadStored('aaq_last_read', { page: 1, surah: 1, juz: 1 })
  );

  // User persistence states
  const [bookmarks, setBookmarks] = useState(() => loadStored('aaq_bookmarks', []));
  const [dailyWird, setDailyWird] = useState(() =>
    loadStored('aaq_daily_wird', { done: 0, goal: 4 })
  );
  const [memorizedSurahs, setMemorizedSurahs] = useState(() =>
    loadStored('aaq_memorized', { 1: 'memorized', 112: 'memorized', 113: 'memorized', 114: 'memorized' })
  );

  // Halaqat states
  const [halaqat, setHalaqat] = useState(() => loadStored('aaq_halaqat', INITIAL_HALAQAT));
  const [enrolledIds, setEnrolledIds] = useState(() =>
    loadStored('aaq_enrolled', ['halqa-nafi'])
  );
  const [tasmeeLogs, setTasmeeLogs] = useState(() =>
    loadStored('aaq_tasmee_logs', INITIAL_TASMEE_LOGS)
  );
  const [selectedHalqaId, setSelectedHalqaId] = useState(null);

  // Load verified bundled Uthmani Quran JSON
  useEffect(() => {
    let cancelled = false;
    fetch('/data/quran-uthmani.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load Quran dataset');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setQuranData(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError('تعذر تحميل ملف المصحف الشريف. يُرجى تحديث الصفحة.');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Apply theme attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveStored('aaq_theme', theme);
  }, [theme]);

  useEffect(() => saveStored('aaq_last_read', lastRead), [lastRead]);
  useEffect(() => saveStored('aaq_bookmarks', bookmarks), [bookmarks]);
  useEffect(() => saveStored('aaq_daily_wird', dailyWird), [dailyWird]);
  useEffect(() => saveStored('aaq_memorized', memorizedSurahs), [memorizedSurahs]);
  useEffect(() => saveStored('aaq_halaqat', halaqat), [halaqat]);
  useEffect(() => saveStored('aaq_enrolled', enrolledIds), [enrolledIds]);
  useEffect(() => saveStored('aaq_tasmee_logs', tasmeeLogs), [tasmeeLogs]);

  function handleOpenMushaf(target) {
    setMushafTarget({ ...target, _ts: Date.now() });
    setActiveTab('mushaf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigate(tab) {
    setSelectedHalqaId(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleToggleBookmark(surah, ayah) {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.ayahGlobal === ayah.n);
      if (exists) return prev.filter((b) => b.ayahGlobal !== ayah.n);
      return [
        {
          ayahGlobal: ayah.n,
          surahNum: surah.n,
          surahName: surah.name,
          ayahInSurah: ayah.i,
          page: ayah.p,
        },
        ...prev,
      ];
    });
  }

  function handleCycleSurahStatus(surahNum) {
    setMemorizedSurahs((prev) => {
      const current = prev[surahNum] || 'none';
      const next =
        current === 'none'
          ? 'in-progress'
          : current === 'in-progress'
            ? 'memorized'
            : 'none';
      const updated = { ...prev };
      if (next === 'none') delete updated[surahNum];
      else updated[surahNum] = next;
      return updated;
    });
  }

  function handleToggleEnroll(halqaId) {
    setEnrolledIds((prev) =>
      prev.includes(halqaId) ? prev.filter((id) => id !== halqaId) : [...prev, halqaId]
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main className="main-content">
        {loadError && (
          <div className="card" style={{ padding: 20, marginBottom: 20, color: 'var(--status-warn-ink)' }}>
            {loadError}
          </div>
        )}

        {activeTab === 'home' && (
          <HomeView
            quranData={quranData}
            lastRead={lastRead}
            bookmarks={bookmarks}
            dailyWird={dailyWird}
            onIncrementWird={() => setDailyWird((w) => ({ ...w, done: w.done + 1 }))}
            onResetWird={() => setDailyWird((w) => ({ ...w, done: 0 }))}
            memorizedSurahs={memorizedSurahs}
            halaqat={halaqat}
            enrolledIds={enrolledIds}
            onOpenMushaf={handleOpenMushaf}
            onNavigate={handleNavigate}
            onSelectHalqa={(id) => {
              setSelectedHalqaId(id);
              setActiveTab('halaqat');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'mushaf' && (
          <MushafView
            quranData={quranData}
            initialTarget={mushafTarget}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onUpdateLastRead={setLastRead}
            onMarkWirdPage={() => setDailyWird((w) => ({ ...w, done: w.done + 1 }))}
          />
        )}

        {activeTab === 'halaqat' && (
          <HalaqatView
            quranData={quranData}
            halaqat={halaqat}
            enrolledIds={enrolledIds}
            tasmeeLogs={tasmeeLogs}
            initialSelectedId={selectedHalqaId}
            onToggleEnroll={handleToggleEnroll}
            onCreateHalqa={(h) => {
              setHalaqat((prev) => [h, ...prev]);
              setEnrolledIds((prev) => [...prev, h.id]);
            }}
            onAddTasmeeLog={(log) => setTasmeeLogs((prev) => [log, ...prev])}
            onOpenMushaf={handleOpenMushaf}
          />
        )}

        {activeTab === 'hifz' && (
          <HifzTrainerView
            quranData={quranData}
            memorizedSurahs={memorizedSurahs}
            onCycleSurahStatus={handleCycleSurahStatus}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--emerald-800)', fontWeight: 700 }}>
            <RubElHizbEmblem size={18} color="var(--gold-600)" />
            <span className="calligraphy" style={{ fontSize: '1.2rem' }}>أهل القرآن وخاصته</span>
          </div>
          <div>
            النص القرآني بالرسم العثماني الموثّق (برواية حفص عن عاصم — مطابق لمصحف المدينة المنورة، ١١٤ سورة • ٦٬٢٣٦ آية • ٦٠٤ صفحات)
          </div>
        </div>
      </footer>
    </div>
  );
}
