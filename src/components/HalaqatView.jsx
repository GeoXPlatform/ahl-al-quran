import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  Search,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { HALAQAT_TRACKS } from '../data/halaqatData';
import { toArabicDigits } from '../utils/arabic';

const AUDIENCES = ['الكل', 'رجال', 'نساء', 'ناشئة'];
const GRADES = ['ممتاز', 'جيد جداً', 'جيد', 'يحتاج مراجعة'];

export default function HalaqatView({
  quranData,
  halaqat,
  enrolledIds,
  tasmeeLogs,
  initialSelectedId,
  onToggleEnroll,
  onCreateHalqa,
  onAddTasmeeLog,
  onOpenMushaf,
}) {
  const [selectedTrack, setSelectedTrack] = useState('الكل');
  const [selectedAudience, setSelectedAudience] = useState('الكل');
  const [query, setQuery] = useState('');
  const [activeHalqaId, setActiveHalqaId] = useState(initialSelectedId || null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Create Halqa Form State
  const [newHalqa, setNewHalqa] = useState({
    name: '',
    track: 'حفظ جديد',
    audience: 'رجال',
    teacher: '',
    schedule: '',
    level: '',
    capacity: 15,
    description: '',
    surahNum: 78,
  });

  // Log Tasmee Form State
  const [tasmeeForm, setTasmeeForm] = useState({
    studentName: '',
    surahNum: 1,
    range: 'الآيات ١ – ١٠',
    grade: 'ممتاز',
    notes: '',
  });

  const filteredHalaqat = useMemo(() => {
    return halaqat.filter((h) => {
      if (selectedTrack !== 'الكل' && h.track !== selectedTrack) return false;
      if (selectedAudience !== 'الكل' && h.audience !== selectedAudience) return false;
      if (query.trim()) {
        const q = query.trim();
        return (
          h.name.includes(q) ||
          h.teacher.includes(q) ||
          h.level.includes(q) ||
          h.description.includes(q)
        );
      }
      return true;
    });
  }, [halaqat, selectedTrack, selectedAudience, query]);

  const activeHalqa = halaqat.find((h) => h.id === activeHalqaId) || null;
  const activeLogs = useMemo(
    () => tasmeeLogs.filter((l) => l.halqaId === activeHalqaId),
    [tasmeeLogs, activeHalqaId]
  );

  function handleCreateSubmit(e) {
    e.preventDefault();
    if (!newHalqa.name.trim() || !newHalqa.teacher.trim()) return;
    const targetSurah = quranData?.surahs[Number(newHalqa.surahNum) - 1];
    const created = {
      id: `halqa-${Date.now()}`,
      name: newHalqa.name.trim(),
      track: newHalqa.track,
      audience: newHalqa.audience,
      teacher: newHalqa.teacher.trim(),
      teacherBio: 'معلم ومشرف حلقة تحفيظ',
      schedule: newHalqa.schedule.trim() || 'السبت، الإثنين، الأربعاء — بعد المغرب',
      timeSlot: 'المغرب',
      level: newHalqa.level.trim() || 'مفتوح للجميع',
      capacity: Math.max(4, Number(newHalqa.capacity) || 15),
      enrolledCount: 1,
      description:
        newHalqa.description.trim() ||
        'حلقة تحفيظ ومراجعة قرآنية منظمة مع متابعة فردية وتصحيح للتلاوة.',
      syllabus: targetSurah
        ? [
            {
              id: `syl-${Date.now()}`,
              day: 'المنهج المبدئي',
              target: `${targetSurah.name} — بداية من صفحة ${toArabicDigits(targetSurah.firstPage)}`,
              surah: targetSurah.n,
              page: targetSurah.firstPage,
              type: newHalqa.track,
            },
          ]
        : [],
    };
    onCreateHalqa(created);
    setShowCreateModal(false);
    setActiveHalqaId(created.id);
    setNewHalqa({
      name: '',
      track: 'حفظ جديد',
      audience: 'رجال',
      teacher: '',
      schedule: '',
      level: '',
      capacity: 15,
      description: '',
      surahNum: 78,
    });
  }

  function handleTasmeeSubmit(e) {
    e.preventDefault();
    if (!activeHalqa || !tasmeeForm.studentName.trim()) return;
    const s = quranData?.surahs[Number(tasmeeForm.surahNum) - 1];
    onAddTasmeeLog({
      id: `log-${Date.now()}`,
      halqaId: activeHalqa.id,
      studentName: tasmeeForm.studentName.trim(),
      surahName: s ? s.name : 'سُورَةُ ٱلْفَاتِحَةِ',
      range: tasmeeForm.range.trim() || 'ورد اليوم',
      grade: tasmeeForm.grade,
      date: 'الآن',
      notes: tasmeeForm.notes.trim() || 'تسميع متقن، بارك الله فيك.',
    });
    setTasmeeForm({
      studentName: '',
      surahNum: tasmeeForm.surahNum,
      range: 'الآيات ١ – ١٠',
      grade: 'ممتاز',
      notes: '',
    });
  }

  return (
    <div>
      {/* Header Banner */}
      <section className="halaqat-header">
        <div>
          <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f', marginBottom: 10 }}>
            <Users size={14} />
            <span>حلقات أهل القرآن وخاصته</span>
          </span>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.75rem', fontFamily: 'var(--font-editorial)' }}>
            حلقات تحفيظ القرآن الكريم وتصحيح التلاوة
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.84)', maxWidth: '60ch', fontSize: '0.94rem' }}>
            «خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ» — انضم لحلقة تناسب مستواك ووقتك، وتابع المنهج الأسبوعي وسجل التسميع مباشرة مع المصحف الشريف.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
          <button
            id="create-halqa-btn"
            type="button"
            className="hero-cta-primary"
            onClick={() => setShowCreateModal(true)}
          >
            <Plus size={18} />
            <span>إنشاء حلقة جديدة</span>
          </button>
          <span style={{ fontSize: '0.8rem', color: 'rgba(250, 245, 232, 0.78)' }}>
            {toArabicDigits(halaqat.length)} حلقات نشطة • أنت مسجّل في {toArabicDigits(enrolledIds.length)} حلقة
          </span>
        </div>
      </section>

      {/* Filters Bar */}
      <section className="halaqat-filters" aria-label="تصفية الحلقات">
        <div className="filter-pills">
          {HALAQAT_TRACKS.map((track) => (
            <button
              key={track}
              type="button"
              className={`filter-pill ${selectedTrack === track ? 'active' : ''}`}
              onClick={() => setSelectedTrack(track)}
            >
              {track}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select
            className="select"
            style={{ width: 'auto', padding: '8px 12px' }}
            value={selectedAudience}
            onChange={(e) => setSelectedAudience(e.target.value)}
            aria-label="تصفية حسب الفئة"
          >
            {AUDIENCES.map((aud) => (
              <option key={aud} value={aud}>
                الفئة: {aud}
              </option>
            ))}
          </select>

          <div style={{ position: 'relative', minWidth: 210 }}>
            <input
              type="search"
              className="input"
              placeholder="ابحث باسم الحلقة أو الشيخ..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingInlineStart: 36 }}
            />
            <Search
              size={16}
              style={{
                position: 'absolute',
                insetInlineStart: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--ink-muted)',
              }}
            />
          </div>
        </div>
      </section>

      {/* Circles Grid */}
      <section className="halaqat-grid" aria-label="قائمة حلقات التحفيظ">
        {filteredHalaqat.map((h) => {
          const isEnrolled = enrolledIds.includes(h.id);
          const count = h.enrolledCount + (isEnrolled ? 1 : 0);
          const pct = Math.min(100, Math.round((count / h.capacity) * 100));

          return (
            <article key={h.id} className="card halqa-card">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
                  <span className="badge badge-emerald">{h.track}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span className="badge badge-gold">{h.audience}</span>
                    {isEnrolled && (
                      <span className="badge" style={{ background: 'var(--status-success-bg)', color: 'var(--status-success-ink)' }}>
                        <CheckCircle2 size={12} />
                        <span>مسجّل</span>
                      </span>
                    )}
                  </div>
                </div>

                <h2 style={{ margin: '0 0 8px', fontSize: '1.16rem', fontFamily: 'var(--font-editorial)' }}>
                  {h.name}
                </h2>
                <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--ink-secondary)', lineHeight: 1.7 }}>
                  {h.description}
                </p>

                <div className="halqa-meta-list">
                  <div className="halqa-meta-row">
                    <Award size={15} color="var(--gold-600)" />
                    <span>
                      <strong>{h.teacher}</strong> — {h.teacherBio}
                    </span>
                  </div>
                  <div className="halqa-meta-row">
                    <Clock size={15} color="var(--gold-600)" />
                    <span>{h.schedule}</span>
                  </div>
                  <div className="halqa-meta-row">
                    <BookOpen size={15} color="var(--gold-600)" />
                    <span>{h.level}</span>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--ink-muted)', marginBottom: 6 }}>
                  <span>المقاعد المشغولة</span>
                  <span>
                    {toArabicDigits(Math.min(count, h.capacity))} / {toArabicDigits(h.capacity)}
                  </span>
                </div>
                <div className="progress-track" style={{ height: 7, marginBottom: 14 }}>
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${isEnrolled ? 'btn-secondary' : 'btn-primary'}`}
                    style={{ flex: 1 }}
                    onClick={() => onToggleEnroll(h.id)}
                  >
                    <UserCheck size={15} />
                    <span>{isEnrolled ? 'إلغاء التسجيل' : 'انضم للحلقة'}</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-gold btn-sm"
                    onClick={() => setActiveHalqaId(h.id)}
                  >
                    <span>غرفة الحلقة</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>

      {filteredHalaqat.length === 0 && (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--ink-muted)' }}>
          لا توجد حلقات مطابقة للبحث الحالي. جرّب تغيير المسار أو إنشاء حلقة جديدة.
        </div>
      )}

      {/* Interactive Halqa Room Modal */}
      {activeHalqa && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`غرفة ${activeHalqa.name}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveHalqaId(null);
          }}
        >
          <div className="modal-panel">
            <div className="modal-head">
              <div>
                <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                  <span className="badge badge-emerald">{activeHalqa.track}</span>
                  <span className="badge badge-gold">{activeHalqa.audience}</span>
                </div>
                <h2 style={{ margin: '0 0 4px', fontFamily: 'var(--font-editorial)', fontSize: '1.5rem' }}>
                  {activeHalqa.name}
                </h2>
                <div style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  بإشراف {activeHalqa.teacher} • {activeHalqa.schedule}
                </div>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setActiveHalqaId(null)}
                aria-label="إغلاق غرفة الحلقة"
              >
                <X size={18} />
              </button>
            </div>

            {/* Weekly Syllabus linked directly to Mushaf */}
            <div style={{ marginBottom: 24 }}>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.06rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Calendar size={18} color="var(--emerald-700)" />
                <span>المنهج الأسبوعي (مربوط مباشرة بالمصحف الشريف)</span>
              </h3>
              <div className="syllabus-list">
                {activeHalqa.syllabus.map((item) => (
                  <div key={item.id} className="syllabus-item">
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                        {item.day}: {item.target}
                      </div>
                      <span className="badge badge-neutral" style={{ marginTop: 4 }}>
                        {item.type}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        setActiveHalqaId(null);
                        onOpenMushaf({ page: item.page, surah: item.surah });
                      }}
                    >
                      <BookOpen size={14} />
                      <span>افتح في المصحف</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Student Tasmee' & Grading Log */}
            <div>
              <h3 style={{ margin: '0 0 12px', fontSize: '1.06rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ClipboardCheck size={18} color="var(--gold-600)" />
                <span>سجل التسميع والتقييم</span>
              </h3>

              <form
                onSubmit={handleTasmeeSubmit}
                style={{
                  background: 'var(--bg-subtle)',
                  padding: 16,
                  borderRadius: 14,
                  marginBottom: 16,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  gap: 10,
                }}
              >
                <input
                  type="text"
                  className="input"
                  placeholder="اسم الطالب / الطالبة"
                  required
                  value={tasmeeForm.studentName}
                  onChange={(e) => setTasmeeForm({ ...tasmeeForm, studentName: e.target.value })}
                />
                <select
                  className="select"
                  value={tasmeeForm.surahNum}
                  onChange={(e) => setTasmeeForm({ ...tasmeeForm, surahNum: Number(e.target.value) })}
                >
                  {quranData?.surahs.map((s) => (
                    <option key={s.n} value={s.n}>
                      {toArabicDigits(s.n)}. {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  className="input"
                  placeholder="نطاق الآيات (مثلاً: ١ – ٢٠)"
                  value={tasmeeForm.range}
                  onChange={(e) => setTasmeeForm({ ...tasmeeForm, range: e.target.value })}
                />
                <select
                  className="select"
                  value={tasmeeForm.grade}
                  onChange={(e) => setTasmeeForm({ ...tasmeeForm, grade: e.target.value })}
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      التقدير: {g}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  className="input"
                  style={{ gridColumn: '1 / -1' }}
                  placeholder="ملاحظات المُحفّظ (أحكام التجويد، التثبيت...)"
                  value={tasmeeForm.notes}
                  onChange={(e) => setTasmeeForm({ ...tasmeeForm, notes: e.target.value })}
                />
                <button type="submit" className="btn btn-primary btn-sm" style={{ gridColumn: '1 / -1' }}>
                  <Plus size={15} />
                  <span>تسجيل جلسة تسميع جديدة</span>
                </button>
              </form>

              <div className="syllabus-list">
                {activeLogs.length === 0 ? (
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.86rem', margin: 0 }}>
                    لا توجد جلسات تسميع مسجلة في هذه الحلقة بعد.
                  </p>
                ) : (
                  activeLogs.map((log) => (
                    <div key={log.id} className="syllabus-item">
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {log.studentName} — {log.surahName} ({log.range})
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                          {log.notes}
                        </div>
                      </div>
                      <div style={{ textAlign: 'left' }}>
                        <span className="badge badge-emerald">{log.grade}</span>
                        <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                          {log.date}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create New Halqa Modal */}
      {showCreateModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="إنشاء حلقة تحفيظ جديدة"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreateModal(false);
          }}
        >
          <div className="modal-panel" style={{ width: 'min(580px, 100%)' }}>
            <div className="modal-head">
              <div>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-editorial)', fontSize: '1.45rem' }}>
                  إنشاء حلقة تحفيظ قرآن جديدة
                </h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                  أضف حلقة للمسجد أو المركز أو العائلة وابدأ متابعة المنهج والتسميع
                </p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setShowCreateModal(false)}
                aria-label="إغلاق"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                type="text"
                className="input"
                required
                placeholder="اسم الحلقة (مثلاً: حلقة الفجر لتثبيت سورة البقرة)"
                value={newHalqa.name}
                onChange={(e) => setNewHalqa({ ...newHalqa, name: e.target.value })}
              />
              <input
                type="text"
                className="input"
                required
                placeholder="اسم المُحفّظ / المُحفّظة"
                value={newHalqa.teacher}
                onChange={(e) => setNewHalqa({ ...newHalqa, teacher: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <select
                  className="select"
                  value={newHalqa.track}
                  onChange={(e) => setNewHalqa({ ...newHalqa, track: e.target.value })}
                >
                  {HALAQAT_TRACKS.filter((t) => t !== 'الكل').map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <select
                  className="select"
                  value={newHalqa.audience}
                  onChange={(e) => setNewHalqa({ ...newHalqa, audience: e.target.value })}
                >
                  {AUDIENCES.filter((a) => a !== 'الكل').map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                className="input"
                placeholder="مواعيد الحلقة (مثلاً: السبت والإثنين والأربعاء بعد العصر)"
                value={newHalqa.schedule}
                onChange={(e) => setNewHalqa({ ...newHalqa, schedule: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
                <select
                  className="select"
                  value={newHalqa.surahNum}
                  onChange={(e) => setNewHalqa({ ...newHalqa, surahNum: Number(e.target.value) })}
                >
                  {quranData?.surahs.map((s) => (
                    <option key={s.n} value={s.n}>
                      بداية المنهج: {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={4}
                  max={50}
                  className="input"
                  placeholder="عدد المقاعد"
                  value={newHalqa.capacity}
                  onChange={(e) => setNewHalqa({ ...newHalqa, capacity: e.target.value })}
                />
              </div>
              <textarea
                className="textarea"
                rows={3}
                placeholder="وصف موجز لمنهج الحلقة وأهدافها..."
                value={newHalqa.description}
                onChange={(e) => setNewHalqa({ ...newHalqa, description: e.target.value })}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>
                  إلغاء
                </button>
                <button type="submit" className="btn btn-primary">
                  <Plus size={16} />
                  <span>اعتماد وإنشاء الحلقة</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
