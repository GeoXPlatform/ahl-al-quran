import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import AuthGate, { normalizePhone } from './components/AuthGate';
import AdminPasswordModal from './components/AdminPasswordModal';
import HomeView from './components/HomeView';
import MushafView from './components/MushafView';
import LiveHalqaView from './components/LiveHalqaView';
import HifzTrainerView from './components/HifzTrainerView';
import TeacherAdminView from './components/TeacherAdminView';
import { RubElHizbEmblem } from './components/Ornaments';
import {
  INITIAL_ADMIN_CONFIG,
  INITIAL_LIVE_SESSION,
  INITIAL_STUDENTS,
} from './data/halaqatData';
import { AVATAR_COLORS, loadStored, saveStored } from './utils/arabic';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [theme, setTheme] = useState(() => loadStored('aaq_theme', 'light'));

  // Authentic clean Mushaf v2 + bundled Tafsir Muyassar (6,236 ayahs)
  const [quranData, setQuranData] = useState(null);
  const [tafsirData, setTafsirData] = useState(null);
  const [loadError, setLoadError] = useState('');

  // Official Authentication & Top-Left Admin Password state
  const [adminConfig, setAdminConfig] = useState(() =>
    loadStored('aaq_admin_config_v3', INITIAL_ADMIN_CONFIG)
  );
  const [currentUser, setCurrentUser] = useState(() =>
    loadStored('aaq_current_user_v3', null)
  );
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  // Members roster & Live Halqa session
  const [students, setStudents] = useState(() => loadStored('aaq_students_v3', INITIAL_STUDENTS));
  const [liveSession, setLiveSession] = useState(() =>
    loadStored('aaq_live_session_v3', INITIAL_LIVE_SESSION)
  );

  // Mushaf reading & personal progress
  const [mushafTarget, setMushafTarget] = useState(() =>
    loadStored('aaq_last_read', { page: 1, surah: 1, juz: 1 })
  );
  const [lastRead, setLastRead] = useState(() =>
    loadStored('aaq_last_read', { page: 1, surah: 1, juz: 1 })
  );
  const [bookmarks, setBookmarks] = useState(() => loadStored('aaq_bookmarks', []));
  const [dailyWird, setDailyWird] = useState(() =>
    loadStored('aaq_daily_wird', { done: 0, goal: 4 })
  );
  const [memorizedSurahs, setMemorizedSurahs] = useState(() =>
    loadStored('aaq_memorized', { 1: 'memorized', 112: 'memorized', 113: 'memorized', 114: 'memorized' })
  );

  // Load clean cache-busted King Fahd Mushaf v2 + bundled Tafsir Muyassar
  useEffect(() => {
    let cancelled = false;
    fetch('/data/quran-kfgqpc-v2.json')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load Mushaf v2');
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setQuranData(data);
      })
      .catch(() => {
        if (!cancelled) setLoadError('تعذر تحميل ملف المصحف الشريف. يُرجى تحديث الصفحة.');
      });

    fetch('/data/tafsir-muyassar-v2.json')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) setTafsirData(data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Theme & Persistence
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveStored('aaq_theme', theme);
  }, [theme]);

  useEffect(() => saveStored('aaq_admin_config_v3', adminConfig), [adminConfig]);
  useEffect(() => saveStored('aaq_current_user_v3', currentUser), [currentUser]);
  useEffect(() => saveStored('aaq_students_v3', students), [students]);
  useEffect(() => saveStored('aaq_live_session_v3', liveSession), [liveSession]);
  useEffect(() => saveStored('aaq_last_read', lastRead), [lastRead]);
  useEffect(() => saveStored('aaq_bookmarks', bookmarks), [bookmarks]);
  useEffect(() => saveStored('aaq_daily_wird', dailyWird), [dailyWird]);
  useEffect(() => saveStored('aaq_memorized', memorizedSurahs), [memorizedSurahs]);

  // Cross-tab live sync (Admin <-> Member tabs stay synced live)
  useEffect(() => {
    function handleStorage(e) {
      if (e.key === 'aaq_live_session_v3' && e.newValue) {
        try {
          setLiveSession(JSON.parse(e.newValue));
        } catch {}
      } else if (e.key === 'aaq_students_v3' && e.newValue) {
        try {
          setStudents(JSON.parse(e.newValue));
        } catch {}
      } else if (e.key === 'aaq_admin_config_v3' && e.newValue) {
        try {
          setAdminConfig(JSON.parse(e.newValue));
        } catch {}
      }
    }
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Keep currentUser object synced with latest Admin changes to their assignment/progress
  const syncedCurrentUser =
    currentUser?.role === 'admin'
      ? { ...currentUser, name: adminConfig.name }
      : currentUser
        ? students.find((s) => s.id === currentUser.id) || currentUser
        : null;

  // Auth Handlers
  function handleRegisterMember(name, phone) {
    const usedColors = new Set(students.map((s) => s.color));
    const color = AVATAR_COLORS.find((c) => !usedColors.has(c)) || AVATAR_COLORS[students.length % AVATAR_COLORS.length];
    const newStudent = {
      id: `st-${Date.now()}`,
      name,
      phone: normalizePhone(phone),
      color,
      allowed: true,
      badge: 'عضو جديد',
      liveProgress: { progressPct: 0, accuracyPct: 0, elapsedSeconds: 0 },
      assignment: { ...liveSession.todayAssignment },
    };
    setStudents((prev) => [...prev, newStudent]);
    setCurrentUser({ ...newStudent, role: 'student' });
    setActiveTab('home');
  }

  function handleLoginExisting(student) {
    setCurrentUser({ ...student, role: 'student' });
    setActiveTab('home');
  }

  function handleSetupAndLoginAdmin(name, password) {
    setAdminConfig({ name, password });
    setLiveSession((prev) => ({ ...prev, teacherName: name }));
    setIsAdminUnlocked(true);
    setCurrentUser({ id: 'admin', role: 'admin', name });
    setShowAdminModal(false);
    setActiveTab('admin');
  }

  function handleLoginAdmin() {
    setIsAdminUnlocked(true);
    setCurrentUser({ id: 'admin', role: 'admin', name: adminConfig.name });
    setShowAdminModal(false);
    setActiveTab('admin');
  }

  function handleTopLeftAdminClick() {
    if (isAdminUnlocked || currentUser?.role === 'admin') {
      setActiveTab('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setShowAdminModal(true);
    }
  }

  function handleLogout() {
    setCurrentUser(null);
    setIsAdminUnlocked(false);
    setActiveTab('home');
  }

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
        current === 'none' ? 'in-progress' : current === 'in-progress' ? 'memorized' : 'none';
      const updated = { ...prev };
      if (next === 'none') delete updated[surahNum];
      else updated[surahNum] = next;
      return updated;
    });
  }

  function handleRecordMemberProgress(studentId, progress) {
    setStudents((prev) =>
      prev.map((s) =>
        s.id === studentId
          ? {
              ...s,
              liveProgress: {
                progressPct: progress.progressPct,
                accuracyPct: progress.accuracyPct,
                elapsedSeconds: progress.elapsedSeconds,
                finished: progress.finished,
              },
            }
          : s
      )
    );
  }

  // Official Login Gate when not signed in
  if (!syncedCurrentUser) {
    return (
      <AuthGate
        students={students}
        adminConfig={adminConfig}
        onRegisterMember={handleRegisterMember}
        onLoginExisting={handleLoginExisting}
        onSetupAndLoginAdmin={handleSetupAndLoginAdmin}
        onLoginAdmin={handleLoginAdmin}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        liveOpen={liveSession.isOpen}
        currentUser={syncedCurrentUser}
        isAdminUnlocked={isAdminUnlocked || syncedCurrentUser.role === 'admin'}
        onAdminButtonClick={handleTopLeftAdminClick}
        onLogout={handleLogout}
      />

      {showAdminModal && (
        <AdminPasswordModal
          adminConfig={adminConfig}
          onClose={() => setShowAdminModal(false)}
          onSetupAdmin={(name, password) => {
            setAdminConfig({ name, password });
            setLiveSession((prev) => ({ ...prev, teacherName: name }));
            setIsAdminUnlocked(true);
            setShowAdminModal(false);
            setActiveTab('admin');
          }}
          onUnlockAdmin={() => {
            setIsAdminUnlocked(true);
            setShowAdminModal(false);
            setActiveTab('admin');
          }}
        />
      )}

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
            onAdminClick={handleTopLeftAdminClick}
          />
        )}

        {activeTab === 'mushaf' && (
          <MushafView
            quranData={quranData}
            tafsirData={tafsirData}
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
            currentUser={syncedCurrentUser}
            isAdminUnlocked={isAdminUnlocked}
            students={students}
            liveSession={liveSession}
            onUpdateLiveSession={(patch) => setLiveSession((prev) => ({ ...prev, ...patch }))}
            onRecordProgress={handleRecordMemberProgress}
            onOpenAdmin={handleTopLeftAdminClick}
          />
        )}

        {activeTab === 'hifz' && (
          <HifzTrainerView
            quranData={quranData}
            currentUser={syncedCurrentUser}
            liveSession={liveSession}
            memorizedSurahs={memorizedSurahs}
            onCycleSurahStatus={handleCycleSurahStatus}
            onRecordProgress={handleRecordMemberProgress}
          />
        )}

        {activeTab === 'admin' && (isAdminUnlocked || syncedCurrentUser.role === 'admin') && (
          <TeacherAdminView
            quranData={quranData}
            students={students}
            liveSession={liveSession}
            adminConfig={adminConfig}
            onUpdateAdminConfig={(patch) => setAdminConfig((prev) => ({ ...prev, ...patch }))}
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
