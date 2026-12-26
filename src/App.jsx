import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import MushafView from './components/MushafView';
import LiveHalqaView from './components/LiveHalqaView';
import HifzTrainerView from './components/HifzTrainerView';
import TeacherAdminView from './components/TeacherAdminView';
import { RubElHizbEmblem } from './components/Ornaments';
import {
  INITIAL_LIVE_SESSION,
  INITIAL_STUDENTS,
  INITIAL_TASMEE_LOGS,
} from './data/halaqatData';
import { loadStored, saveStored } from './utils/arabic';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [theme, setTheme] = useState(() => loadStored('aaq_theme', 'light'));

  // Authentic complete King Fahd Unicode Uthmani Quran dataset
  const [quranData, setQuranData] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Mushaf navigation state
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

  // Teacher Admin & Live Halqa states (with live cross-tab sync!)
  const [students, setStudents] = useState(() => loadStored('aaq_students_v2', INITIAL_STUDENTS));
  const [liveSession, setLiveSession] = useState(() =>
    loadStored('aaq_live_session_v2', INITIAL_LIVE_SESSION)
  );
  const [tasmeeLogs, setTasmeeLogs] = useState(() =>
    loadStored('aaq_tasmee_logs_v2', INITIAL_TASMEE_LOGS)
  );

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

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveStored('aaq_theme', theme);
  }, [theme]);

  useEffect(() => saveStored('aaq_last_read', lastRead), [lastRead]);
  useEffect(() => saveStored('aaq_bookmarks', bookmarks), [bookmarks]);
  useEffect(() => saveStored('aaq_daily_wird', dailyWird), [dailyWird]);
  useEffect(() => saveStored('aaq_memorized', memorizedSurahs), [memorizedSurahs]);
  useEffect(() => saveStored('aaq_students_v2', students), [students]);
  useEffect(() => saveStored('aaq_live_session_v2', liveSession), [liveSession]);
  useEffect(() => saveStored('aaq_tasmee_logs_v2', tasmeeLogs), [tasmeeLogs]);

  // Live cross-tab sync (e.g. Teacher tab & Student tab side-by-side)
  useEffect(() => {
    function handleStorage(e) {
      if (e.key === 'aaq_live_session_v2' && e.newValue) {
        try {
          setLiveSession(JSON.parse(e.newValue));
        } catch {}
      } else if (e.key === 'aaq_students_v2' && e.newValue) {
        try {
          setStudents(JSON.parse(e.newValue));
        } catch {}
      } else if (e.key === 'aaq_tasmee_logs_v2' && e.newValue) {
        try {
          setTasmeeLogs(JSON.parse(e.newValue));
        } catch {}
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  function handleOpenMushaf(target) {
    setMushafTarget({ ...target, _ts: Date.now() });
    setActiveTab('mushaf');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleNavigate(tab) {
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

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        liveOpen={liveSession.isOpen}
      />

      <main className="main-content">
        {loadError && (
          <div className="card" style={{ padding: 18, marginBottom: 16, color: 'var(--status-warn-ink)' }}>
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
            students={students}
            liveSession={liveSession}
            onOpenMushaf={handleOpenMushaf}
            onNavigate={handleNavigate}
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
          <LiveHalqaView
            quranData={quranData}
            students={students}
            liveSession={liveSession}
            tasmeeLogs={tasmeeLogs}
            onUpdateLiveSession={(patch) => setLiveSession((prev) => ({ ...prev, ...patch }))}
            onAddTasmeeLog={(log) => setTasmeeLogs((prev) => [log, ...prev])}
            onOpenAdmin={() => handleNavigate('admin')}
          />
        )}

        {activeTab === 'hifz' && (
          <HifzTrainerView
            quranData={quranData}
            memorizedSurahs={memorizedSurahs}
            onCycleSurahStatus={handleCycleSurahStatus}
          />
        )}

        {activeTab === 'admin' && (
          <TeacherAdminView
            quranData={quranData}
            students={students}
            liveSession={liveSession}
            onAddStudent={(st) => setStudents((prev) => [...prev, st])}
            onUpdateStudent={(id, patch) =>
              setStudents((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)))
            }
            onDeleteStudent={(id) => {
              setStudents((prev) => prev.filter((s) => s.id !== id));
              setLiveSession((prev) => ({
                ...prev,
                queue: prev.queue.filter((q) => q.studentId !== id),
              }));
            }}
            onUpdateLiveSession={(patch) => setLiveSession((prev) => ({ ...prev, ...patch }))}
            onGoToLiveRoom={() => handleNavigate('halaqat')}
          />
        )}
      </main>

      <footer className="site-footer">
        <div className="footer-inner">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--emerald-800)', fontWeight: 700 }}>
            <RubElHizbEmblem size={18} color="var(--gold-600)" />
            <span className="calligraphy" style={{ fontSize: '1.15rem' }}>أهل القرآن وخاصته</span>
          </div>
          <div>
            النص القرآني بالرسم العثماني القياسي لمجمع الملك فهد (حفص عن عاصم — ١١٤ سورة • ٦٬٢٣٦ آية • ٦٠٤ صفحات)
          </div>
        </div>
      </footer>
    </div>
  );
}
