import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Edit3,
  Plus,
  Radio,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { JUZ_LIST } from '../data/halaqatData';
import {
  AVATAR_COLORS,
  getFirstArabicLetter,
  toArabicDigits,
} from '../utils/arabic';

export function formatAssignmentSummary(assignment, quranData) {
  if (!assignment || !quranData) return 'غير محدد';
  if (assignment.mode === 'pages') {
    if (assignment.fromPage === assignment.toPage) {
      return `صفحة ${toArabicDigits(assignment.fromPage)}`;
    }
    return `من صفحة ${toArabicDigits(assignment.fromPage)} إلى ${toArabicDigits(assignment.toPage)}`;
  }
  if (assignment.mode === 'juz') {
    const j = JUZ_LIST.find((item) => item.number === Number(assignment.juzNum));
    return j ? `${j.name} (${j.label})` : `الجزء ${toArabicDigits(assignment.juzNum)}`;
  }
  const s = quranData.surahs[(assignment.surahNum || 1) - 1];
  const sName = s ? s.name : 'سورة';
  return `${sName} — آية ${toArabicDigits(assignment.fromAyah || 1)} إلى ${toArabicDigits(assignment.toAyah || s?.count || 7)}`;
}

export default function TeacherAdminView({
  quranData,
  students,
  liveSession,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onUpdateLiveSession,
  onGoToLiveRoom,
}) {
  // New Student Form State
  const [newName, setNewName] = useState('');
  const [newBadge, setNewBadge] = useState('حفظ جديد');
  const [assignMode, setAssignMode] = useState('surah'); // 'surah' | 'pages' | 'juz'
  const [surahNum, setSurahNum] = useState(67);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(12);
  const [fromPage, setFromPage] = useState(562);
  const [toPage, setToPage] = useState(563);
  const [juzNum, setJuzNum] = useState(30);
  const [note, setNote] = useState('');

  // Inline editing of existing student's assignment
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);

  const selectedSurah = quranData?.surahs[surahNum - 1];

  function pickNextUnusedColor() {
    const used = new Set(students.map((s) => s.color));
    const available = AVATAR_COLORS.find((c) => !used.has(c));
    return available || AVATAR_COLORS[students.length % AVATAR_COLORS.length];
  }

  function handleAddSubmit(e) {
    e.preventDefault();
    if (!newName.trim()) return;
    const surahObj = quranData?.surahs[surahNum - 1];
    const clampedFrom = Math.max(1, Math.min(surahObj?.count || 7, Number(fromAyah) || 1));
    const clampedTo = Math.max(clampedFrom, Math.min(surahObj?.count || 7, Number(toAyah) || clampedFrom));

    onAddStudent({
      id: `st-${Date.now()}`,
      name: newName.trim(),
      color: pickNextUnusedColor(),
      allowed: true,
      badge: newBadge,
      assignment: {
        mode: assignMode,
        surahNum: Number(surahNum),
        fromAyah: clampedFrom,
        toAyah: clampedTo,
        fromPage: Math.max(1, Math.min(604, Number(fromPage) || 1)),
        toPage: Math.max(1, Math.min(604, Number(toPage) || 1)),
        juzNum: Math.max(1, Math.min(30, Number(juzNum) || 30)),
        note: note.trim(),
      },
    });
    setNewName('');
    setNote('');
  }

  function startEdit(student) {
    setEditingId(student.id);
    setEditDraft({
      name: student.name,
      badge: student.badge || 'حفظ جديد',
      color: student.color,
      assignment: { ...student.assignment },
    });
  }

  function saveEdit(studentId) {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateStudent(studentId, {
      name: editDraft.name.trim(),
      badge: editDraft.badge,
      color: editDraft.color,
      assignment: editDraft.assignment,
    });
    setEditingId(null);
    setEditDraft(null);
  }

  if (!quranData) return null;

  const allowedCount = students.filter((s) => s.allowed).length;
  const todayA = liveSession.todayAssignment;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Admin Header */}
      <section className="halaqat-header" style={{ marginBottom: 0 }}>
        <div>
          <span className="badge" style={{ background: 'rgba(232, 203, 132, 0.2)', color: '#f3d78f', marginBottom: 8 }}>
            <ShieldCheck size={14} />
            <span>لوحة تحكم المعلمة (الأدمن)</span>
          </span>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.6rem', fontFamily: 'var(--font-editorial)' }}>
            إدارة الطالبات والمناهج الفردية وحلقة اليوم
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.85)', fontSize: '0.9rem', maxWidth: '64ch' }}>
            حدّدي من يُسمح له بالدخول، وخصّصي لكل طالب أو طالبة منهجاً مستقلاً (سورة وآيات محددة، أو عدد صفحات، أو جزء كامل)، وتابعي حلقة اليوم مباشرة.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          <button
            id="admin-open-live-btn"
            type="button"
            className="hero-cta-primary"
            onClick={onGoToLiveRoom}
          >
            <Radio size={17} />
            <span>دخول غرفة الحلقة المباشرة</span>
            <ArrowLeft size={16} />
          </button>
          <span style={{ fontSize: '0.8rem', color: 'rgba(250, 245, 232, 0.8)' }}>
            المصرّح لهم بالدخول: {toArabicDigits(allowedCount)} من {toArabicDigits(students.length)}
          </span>
        </div>
      </section>

      {/* Today's Live Session Configuration */}
      <section className="card" style={{ padding: 20 }}>
        <div className="section-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="section-title">
              <Radio size={19} color="var(--emerald-700)" />
              <span>إعدادات حلقة اليوم وورد الجماعة</span>
            </h2>
            <p className="section-sub">تظهر هذه البيانات والمصحف المحدد مباشرة داخل غرفة الحلقة للمعلمة والطالبات</p>
          </div>

          <button
            type="button"
            className={`btn btn-sm ${liveSession.isOpen ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => onUpdateLiveSession({ isOpen: !liveSession.isOpen })}
          >
            {liveSession.isOpen ? 'إغلاق الحلقة مؤقتاً' : 'فتح الحلقة الآن للبث المباشر'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              عنوان الحلقة
            </label>
            <input
              type="text"
              className="input"
              value={liveSession.title}
              onChange={(e) => onUpdateLiveSession({ title: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              اسم المعلمة الحاضرة
            </label>
            <input
              type="text"
              className="input"
              value={liveSession.teacherName}
              onChange={(e) => onUpdateLiveSession({ teacherName: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              نوع ورد حلقة اليوم
            </label>
            <select
              className="select"
              value={todayA.mode}
              onChange={(e) =>
                onUpdateLiveSession({
                  todayAssignment: { ...todayA, mode: e.target.value },
                })
              }
            >
              <option value="surah">سورة ونطاق آيات</option>
              <option value="pages">صفحات محددة من المصحف</option>
              <option value="juz">جزء محدد</option>
            </select>
          </div>

          {todayA.mode === 'surah' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  سورة ورد اليوم
                </label>
                <select
                  className="select"
                  value={todayA.surahNum}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    const s = quranData.surahs[n - 1];
                    onUpdateLiveSession({
                      todayAssignment: {
                        ...todayA,
                        surahNum: n,
                        fromAyah: 1,
                        toAyah: Math.min(s?.count || 10, 12),
                      },
                    });
                  }}
                >
                  {quranData.surahs.map((s) => (
                    <option key={s.n} value={s.n}>
                      {toArabicDigits(s.n)}. {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                    من آية
                  </label>
                  <input
                    type="number"
                    min={1}
                    className="input"
                    value={todayA.fromAyah}
                    onChange={(e) =>
                      onUpdateLiveSession({
                        todayAssignment: { ...todayA, fromAyah: Math.max(1, Number(e.target.value) || 1) },
                      })
                    }
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                    إلى آية
                  </label>
                  <input
                    type="number"
                    min={todayA.fromAyah}
                    className="input"
                    value={todayA.toAyah}
                    onChange={(e) =>
                      onUpdateLiveSession({
                        todayAssignment: {
                          ...todayA,
                          toAyah: Math.max(todayA.fromAyah, Number(e.target.value) || todayA.fromAyah),
                        },
                      })
                    }
                  />
                </div>
              </div>
            </>
          )}

          {todayA.mode === 'pages' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  من صفحة
                </label>
                <input
                  type="number"
                  min={1}
                  max={604}
                  className="input"
                  value={todayA.fromPage}
                  onChange={(e) =>
                    onUpdateLiveSession({
                      todayAssignment: { ...todayA, fromPage: Math.max(1, Math.min(604, Number(e.target.value) || 1)) },
                    })
                  }
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  إلى صفحة
                </label>
                <input
                  type="number"
                  min={todayA.fromPage}
                  max={604}
                  className="input"
                  value={todayA.toPage}
                  onChange={(e) =>
                    onUpdateLiveSession({
                      todayAssignment: {
                        ...todayA,
                        toPage: Math.max(todayA.fromPage, Math.min(604, Number(e.target.value) || todayA.fromPage)),
                      },
                    })
                  }
                />
              </div>
            </div>
          )}

          {todayA.mode === 'juz' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                الجزء المحدد
              </label>
              <select
                className="select"
                value={todayA.juzNum}
                onChange={(e) =>
                  onUpdateLiveSession({
                    todayAssignment: { ...todayA, juzNum: Number(e.target.value) },
                  })
                }
              >
                {JUZ_LIST.map((j) => (
                  <option key={j.number} value={j.number}>
                    {j.name} — {j.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Main Admin Grid: Add Student + Roster with Individualized Assignments */}
      <div className="admin-grid">
        {/* Left Panel: Add & Assign New Student */}
        <section className="card" style={{ padding: 20 }}>
          <h2 className="section-title" style={{ marginBottom: 12, fontSize: '1.1rem' }}>
            <Plus size={18} color="var(--emerald-700)" />
            <span>إضافة طالب / طالبة وتخصيص المنهج</span>
          </h2>

          <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                الاسم الكامل
              </label>
              <input
                id="admin-new-student-name"
                type="text"
                className="input"
                required
                placeholder="مثال: خديجة أحمد"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  تصنيف / تمييز
                </label>
                <select className="select" value={newBadge} onChange={(e) => setNewBadge(e.target.value)}>
                  <option value="حفظ جديد">حفظ جديد</option>
                  <option value="مراجعة وتثبيت">مراجعة وتثبيت</option>
                  <option value="تجويد وتلاوة">تجويد وتلاوة</option>
                  <option value="مميزة">مميزة / متفوقة</option>
                  <option value="الإجازة والسند">الإجازة والسند</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  نوع التكليف الفردي
                </label>
                <select className="select" value={assignMode} onChange={(e) => setAssignMode(e.target.value)}>
                  <option value="surah">سورة وآيات محددة</option>
                  <option value="pages">عدد صفحات محدد</option>
                  <option value="juz">جزء محدد</option>
                </select>
              </div>
            </div>

            {assignMode === 'surah' && (
              <>
                <select
                  className="select"
                  value={surahNum}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    const s = quranData.surahs[n - 1];
                    setSurahNum(n);
                    setFromAyah(1);
                    setToAyah(Math.min(s?.count || 10, 12));
                  }}
                >
                  {quranData.surahs.map((s) => (
                    <option key={s.n} value={s.n}>
                      {toArabicDigits(s.n)}. {s.name} ({toArabicDigits(s.count)} آية)
                    </option>
                  ))}
                </select>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    type="number"
                    min={1}
                    max={selectedSurah?.count || 286}
                    className="input"
                    placeholder="من آية"
                    value={fromAyah}
                    onChange={(e) => setFromAyah(e.target.value)}
                  />
                  <input
                    type="number"
                    min={fromAyah}
                    max={selectedSurah?.count || 286}
                    className="input"
                    placeholder="إلى آية"
                    value={toAyah}
                    onChange={(e) => setToAyah(e.target.value)}
                  />
                </div>
              </>
            )}

            {assignMode === 'pages' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input
                  type="number"
                  min={1}
                  max={604}
                  className="input"
                  placeholder="من صفحة (١–٦٠٤)"
                  value={fromPage}
                  onChange={(e) => setFromPage(e.target.value)}
                />
                <input
                  type="number"
                  min={fromPage}
                  max={604}
                  className="input"
                  placeholder="إلى صفحة"
                  value={toPage}
                  onChange={(e) => setToPage(e.target.value)}
                />
              </div>
            )}

            {assignMode === 'juz' && (
              <select className="select" value={juzNum} onChange={(e) => setJuzNum(Number(e.target.value))}>
                {JUZ_LIST.map((j) => (
                  <option key={j.number} value={j.number}>
                    {j.name} — {j.label} (ص {toArabicDigits(j.page)})
                  </option>
                ))}
              </select>
            )}

            <input
              type="text"
              className="input"
              placeholder="ملاحظة المعلمة الخاصة لهذا الطالب (اختياري)..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />

            <button id="admin-add-student-submit" type="submit" className="btn btn-primary">
              <Plus size={16} />
              <span>اعتماد وإضافة للقائمة المصرّح لها</span>
            </button>
          </form>
        </section>

        {/* Right Panel: Roster List with Per-Person Controls */}
        <section className="card" style={{ padding: 20 }}>
          <div className="section-head" style={{ marginBottom: 14 }}>
            <h2 className="section-title" style={{ fontSize: '1.12rem' }}>
              <Users size={18} color="var(--emerald-700)" />
              <span>قائمة الأعضاء والمناهج المخصصة ({toArabicDigits(students.length)})</span>
            </h2>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {students.map((st) => {
              const isEditing = editingId === st.id;
              return (
                <article
                  key={st.id}
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    border: '1px solid var(--border-subtle)',
                    background: st.allowed ? 'var(--bg-surface-elevated)' : 'var(--bg-subtle)',
                    opacity: st.allowed ? 1 : 0.72,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 11 }}>
                      <span className="participant-avatar" style={{ background: st.color }}>
                        {getFirstArabicLetter(st.name)}
                      </span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '0.98rem' }}>{st.name}</strong>
                          <span className="badge badge-gold">{st.badge}</span>
                          <span className={`badge ${st.allowed ? 'badge-emerald' : 'badge-danger'}`}>
                            {st.allowed ? 'مصرّح بالدخول' : 'موقوف'}
                          </span>
                        </div>
                        <div style={{ fontSize: '0.82rem', color: 'var(--emerald-800)', fontWeight: 600, marginTop: 3 }}>
                          <BookOpen size={13} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                          المنهج المخصص: {formatAssignmentSummary(st.assignment, quranData)}
                        </div>
                        {st.assignment?.note && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                            {st.assignment.note}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => (isEditing ? setEditingId(null) : startEdit(st))}
                        title="تعديل المنهج المخصص"
                      >
                        <Edit3 size={14} />
                        <span>تعديل التكليف</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${st.allowed ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => onUpdateStudent(st.id, { allowed: !st.allowed })}
                        title={st.allowed ? 'إيقاف صلاحية الدخول' : 'تفعيل صلاحية الدخول'}
                      >
                        {st.allowed ? <UserX size={14} /> : <UserCheck size={14} />}
                        <span>{st.allowed ? 'إيقاف' : 'سماح'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => onDeleteStudent(st.id)}
                        title="حذف من القائمة"
                      >
                        <Trash2 size={14} color="var(--status-error-ink)" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Assignment Editor */}
                  {isEditing && editDraft && (
                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTop: '1px solid var(--border-subtle)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 8,
                      }}
                    >
                      <input
                        type="text"
                        className="input"
                        value={editDraft.name}
                        onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                        placeholder="الاسم"
                      />
                      <select
                        className="select"
                        value={editDraft.assignment.mode}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            assignment: { ...editDraft.assignment, mode: e.target.value },
                          })
                        }
                      >
                        <option value="surah">سورة وآيات</option>
                        <option value="pages">صفحات محددة</option>
                        <option value="juz">جزء محدد</option>
                      </select>

                      {editDraft.assignment.mode === 'surah' && (
                        <>
                          <select
                            className="select"
                            value={editDraft.assignment.surahNum}
                            onChange={(e) => {
                              const n = Number(e.target.value);
                              const s = quranData.surahs[n - 1];
                              setEditDraft({
                                ...editDraft,
                                assignment: {
                                  ...editDraft.assignment,
                                  surahNum: n,
                                  fromAyah: 1,
                                  toAyah: Math.min(s?.count || 10, 12),
                                },
                              });
                            }}
                          >
                            {quranData.surahs.map((s) => (
                              <option key={s.n} value={s.n}>
                                {toArabicDigits(s.n)}. {s.name}
                              </option>
                            ))}
                          </select>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              type="number"
                              min={1}
                              className="input"
                              value={editDraft.assignment.fromAyah}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  assignment: { ...editDraft.assignment, fromAyah: Number(e.target.value) || 1 },
                                })
                              }
                            />
                            <input
                              type="number"
                              min={1}
                              className="input"
                              value={editDraft.assignment.toAyah}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  assignment: { ...editDraft.assignment, toAyah: Number(e.target.value) || 1 },
                                })
                              }
                            />
                          </div>
                        </>
                      )}

                      {editDraft.assignment.mode === 'pages' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input
                            type="number"
                            min={1}
                            max={604}
                            className="input"
                            value={editDraft.assignment.fromPage}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                assignment: { ...editDraft.assignment, fromPage: Number(e.target.value) || 1 },
                              })
                            }
                          />
                          <input
                            type="number"
                            min={1}
                            max={604}
                            className="input"
                            value={editDraft.assignment.toPage}
                            onChange={(e) =>
                              setEditDraft({
                                ...editDraft,
                                assignment: { ...editDraft.assignment, toPage: Number(e.target.value) || 1 },
                              })
                            }
                          />
                        </div>
                      )}

                      {editDraft.assignment.mode === 'juz' && (
                        <select
                          className="select"
                          value={editDraft.assignment.juzNum}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              assignment: { ...editDraft.assignment, juzNum: Number(e.target.value) },
                            })
                          }
                        >
                          {JUZ_LIST.map((j) => (
                            <option key={j.number} value={j.number}>
                              {j.name} — {j.label}
                            </option>
                          ))}
                        </select>
                      )}

                      <input
                        type="text"
                        className="input"
                        style={{ gridColumn: '1 / -1' }}
                        placeholder="ملاحظة المعلمة"
                        value={editDraft.assignment.note || ''}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            assignment: { ...editDraft.assignment, note: e.target.value },
                          })
                        }
                      />

                      <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>
                          إلغاء
                        </button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(st.id)}>
                          <CheckCircle2 size={14} />
                          <span>حفظ التعديل</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
