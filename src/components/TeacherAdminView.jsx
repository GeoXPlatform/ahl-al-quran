import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Edit3,
  KeyRound,
  Phone,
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
import CertificateGenerator from './CertificateGenerator';
import { formatDuration } from './RecitationSessionBox';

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
  adminConfig,
  onUpdateAdminConfig,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
  onUpdateLiveSession,
  onGoToLiveRoom,
}) {
  // Admin name & password change form
  const [adminNameDraft, setAdminNameDraft] = useState(adminConfig.name || '');
  const [newPassword, setNewPassword] = useState('');
  const [securitySavedMsg, setSecuritySavedMsg] = useState('');

  // New Student Form State
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBadge, setNewBadge] = useState('حفظ جديد');
  const [assignMode, setAssignMode] = useState('surah');
  const [surahNum, setSurahNum] = useState(67);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(12);
  const [fromPage, setFromPage] = useState(562);
  const [toPage, setToPage] = useState(563);
  const [juzNum, setJuzNum] = useState(30);
  const [note, setNote] = useState('');

  // Inline editing of existing student
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);

  const selectedSurah = quranData?.surahs[surahNum - 1];

  function pickNextUnusedColor() {
    const used = new Set(students.map((s) => s.color));
    return AVATAR_COLORS.find((c) => !used.has(c)) || AVATAR_COLORS[students.length % AVATAR_COLORS.length];
  }

  function handleSaveAdminSecurity(e) {
    e.preventDefault();
    const patch = { name: adminNameDraft.trim() || adminConfig.name };
    if (newPassword.trim().length >= 4) {
      patch.password = newPassword.trim();
    }
    onUpdateAdminConfig(patch);
    onUpdateLiveSession({ teacherName: patch.name });
    setNewPassword('');
    setSecuritySavedMsg('تم حفظ اسم الأدمن وكلمة السر بنجاح ✓');
    setTimeout(() => setSecuritySavedMsg(''), 2500);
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
      phone: newPhone.trim(),
      color: pickNextUnusedColor(),
      allowed: true,
      badge: newBadge,
      liveProgress: { progressPct: 0, accuracyPct: 0, elapsedSeconds: 0 },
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
    setNewPhone('');
    setNote('');
  }

  function startEdit(student) {
    setEditingId(student.id);
    setEditDraft({
      name: student.name,
      phone: student.phone || '',
      badge: student.badge || 'حفظ جديد',
      color: student.color,
      assignment: { ...student.assignment },
    });
  }

  function saveEdit(studentId) {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateStudent(studentId, {
      name: editDraft.name.trim(),
      phone: editDraft.phone.trim(),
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
            <span>لوحة التحكم الكاملة للأدمن: {adminConfig.name}</span>
          </span>
          <h1 style={{ margin: '0 0 6px', fontSize: '1.58rem', fontFamily: 'var(--font-editorial)' }}>
            إدارة الحلقة، الأعضاء، المناهج، وشهادات التكريم
          </h1>
          <p style={{ margin: 0, color: 'rgba(250, 245, 232, 0.85)', fontSize: '0.88rem', maxWidth: '64ch' }}>
            تحكم كامل في أسماء الأعضاء والموبايلات، تخصيص السور والصفحات والأجزاء لكل عضو، متابعة نسب التسميع المباشرة، وإصدار بطاقات التكريم لواتساب.
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end' }}>
          <button id="admin-open-live-btn" type="button" className="hero-cta-primary" onClick={onGoToLiveRoom}>
            <Radio size={17} />
            <span>دخول غرفة الحلقة المباشرة</span>
            <ArrowLeft size={16} />
          </button>
          <span style={{ fontSize: '0.78rem', color: 'rgba(250, 245, 232, 0.8)' }}>
            المصرّح لهم: {toArabicDigits(allowedCount)} من {toArabicDigits(students.length)} عضو
          </span>
        </div>
      </section>

      {/* Admin Name & Password Settings (Change Anytime!) */}
      <section className="card" style={{ padding: 18 }}>
        <h2 className="section-title" style={{ marginBottom: 12, fontSize: '1.08rem' }}>
          <KeyRound size={18} color="var(--gold-600)" />
          <span>بيانات الأدمن وتغيير كلمة السر</span>
        </h2>
        <form
          onSubmit={handleSaveAdminSecurity}
          style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, alignItems: 'end' }}
        >
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              اسم الأدمن / المعلمة
            </label>
            <input
              type="text"
              className="input"
              value={adminNameDraft}
              onChange={(e) => setAdminNameDraft(e.target.value)}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
              كلمة سر جديدة (اتركه فارغاً للإبقاء على الحالية)
            </label>
            <input
              id="admin-change-password-input"
              type="password"
              className="input"
              placeholder="٤ أحرف أو أرقام على الأقل..."
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-gold">
            <CheckCircle2 size={15} />
            <span>حفظ بيانات الأدمن</span>
          </button>
        </form>
        {securitySavedMsg && (
          <div style={{ marginTop: 8, fontSize: '0.84rem', color: 'var(--status-success-ink)', fontWeight: 600 }}>
            {securitySavedMsg}
          </div>
        )}
      </section>

      {/* Today's Live Circle Wird Setup */}
      <section className="card" style={{ padding: 18 }}>
        <div className="section-head" style={{ marginBottom: 12 }}>
          <div>
            <h2 className="section-title" style={{ fontSize: '1.08rem' }}>
              <Radio size={18} color="var(--emerald-700)" />
              <span>إعدادات ورد حلقة اليوم المباشرة</span>
            </h2>
            <p className="section-sub">يظهر هذا الورد فوراً في غرفة الحلقة لجميع المشاركين مع شريط الإنجاز ولوحة الأوائل</p>
          </div>
          <button
            type="button"
            className={`btn btn-sm ${liveSession.isOpen ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => onUpdateLiveSession({ isOpen: !liveSession.isOpen })}
          >
            {liveSession.isOpen ? 'إغلاق الحلقة مؤقتاً' : 'فتح الحلقة الآن'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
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
              نوع ورد الحلقة
            </label>
            <select
              className="select"
              value={todayA.mode}
              onChange={(e) =>
                onUpdateLiveSession({ todayAssignment: { ...todayA, mode: e.target.value } })
              }
            >
              <option value="surah">سورة ونطاق آيات</option>
              <option value="pages">صفحات محددة</option>
              <option value="juz">جزء محدد</option>
            </select>
          </div>

          {todayA.mode === 'surah' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', color: 'var(--ink-muted)', marginBottom: 4 }}>
                  السورة
                </label>
                <select
                  className="select"
                  value={todayA.surahNum}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    const s = quranData.surahs[n - 1];
                    onUpdateLiveSession({
                      todayAssignment: { ...todayA, surahNum: n, fromAyah: 1, toAyah: Math.min(s?.count || 10, 12) },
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
              <input
                type="number"
                min={1}
                max={604}
                className="input"
                placeholder="من صفحة"
                value={todayA.fromPage}
                onChange={(e) =>
                  onUpdateLiveSession({
                    todayAssignment: { ...todayA, fromPage: Math.max(1, Math.min(604, Number(e.target.value) || 1)) },
                  })
                }
              />
              <input
                type="number"
                min={todayA.fromPage}
                max={604}
                className="input"
                placeholder="إلى صفحة"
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
          )}

          {todayA.mode === 'juz' && (
            <select
              className="select"
              value={todayA.juzNum}
              onChange={(e) =>
                onUpdateLiveSession({ todayAssignment: { ...todayA, juzNum: Number(e.target.value) } })
              }
            >
              {JUZ_LIST.map((j) => (
                <option key={j.number} value={j.number}>
                  {j.name} — {j.label}
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      {/* Honor Certificate PNG Generator with WhatsApp Share */}
      <CertificateGenerator
        quranData={quranData}
        students={students}
        adminName={adminConfig.name}
        todayAssignment={liveSession.todayAssignment}
      />

      {/* Members Roster & Individual Assignments */}
      <div className="admin-grid">
        <section className="card" style={{ padding: 18 }}>
          <h2 className="section-title" style={{ marginBottom: 12, fontSize: '1.08rem' }}>
            <Plus size={18} color="var(--emerald-700)" />
            <span>إضافة عضو وتخصيص المنهج</span>
          </h2>

          <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <input
              id="admin-new-student-name"
              type="text"
              className="input"
              required
              placeholder="الاسم الكامل للعضو..."
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              id="admin-new-student-phone"
              type="tel"
              className="input"
              placeholder="رقم الموبايل (لتسجيل الدخول السريع)..."
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <select className="select" value={newBadge} onChange={(e) => setNewBadge(e.target.value)}>
                <option value="حفظ جديد">حفظ جديد</option>
                <option value="مراجعة وتثبيت">مراجعة وتثبيت</option>
                <option value="تجويد وتلاوة">تجويد وتلاوة</option>
                <option value="مميزة">مميزة / متفوقة</option>
              </select>
              <select className="select" value={assignMode} onChange={(e) => setAssignMode(e.target.value)}>
                <option value="surah">سورة وآيات</option>
                <option value="pages">عدد صفحات</option>
                <option value="juz">جزء محدد</option>
              </select>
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
                      {toArabicDigits(s.n)}. {s.name}
                    </option>
                  ))}
                </select>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input type="number" min={1} max={selectedSurah?.count || 286} className="input" placeholder="من آية" value={fromAyah} onChange={(e) => setFromAyah(e.target.value)} />
                  <input type="number" min={fromAyah} max={selectedSurah?.count || 286} className="input" placeholder="إلى آية" value={toAyah} onChange={(e) => setToAyah(e.target.value)} />
                </div>
              </>
            )}

            {assignMode === 'pages' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <input type="number" min={1} max={604} className="input" placeholder="من صفحة" value={fromPage} onChange={(e) => setFromPage(e.target.value)} />
                <input type="number" min={fromPage} max={604} className="input" placeholder="إلى صفحة" value={toPage} onChange={(e) => setToPage(e.target.value)} />
              </div>
            )}

            {assignMode === 'juz' && (
              <select className="select" value={juzNum} onChange={(e) => setJuzNum(Number(e.target.value))}>
                {JUZ_LIST.map((j) => (
                  <option key={j.number} value={j.number}>
                    {j.name} — {j.label}
                  </option>
                ))}
              </select>
            )}

            <input type="text" className="input" placeholder="ملاحظة خاصة (اختياري)..." value={note} onChange={(e) => setNote(e.target.value)} />
            <button id="admin-add-student-submit" type="submit" className="btn btn-primary">
              <Plus size={16} />
              <span>إضافة للعضوية المصرّح لها</span>
            </button>
          </form>
        </section>

        <section className="card" style={{ padding: 18 }}>
          <h2 className="section-title" style={{ marginBottom: 14, fontSize: '1.08rem' }}>
            <Users size={18} color="var(--emerald-700)" />
            <span>الأعضاء المسجلون ومتابعة إنجازهم ({toArabicDigits(students.length)})</span>
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {students.map((st) => {
              const isEditing = editingId === st.id;
              const p = st.liveProgress || { progressPct: 0, accuracyPct: 0, elapsedSeconds: 0 };

              return (
                <article
                  key={st.id}
                  style={{
                    padding: 13,
                    borderRadius: 14,
                    border: '1px solid var(--border-subtle)',
                    background: st.allowed ? 'var(--bg-surface-elevated)' : 'var(--bg-subtle)',
                    opacity: st.allowed ? 1 : 0.72,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="participant-avatar" style={{ background: st.color }}>
                        {getFirstArabicLetter(st.name)}
                      </span>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <strong>{st.name}</strong>
                          <span className="badge badge-gold">{st.badge}</span>
                          {st.phone && (
                            <span style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                              <Phone size={11} style={{ verticalAlign: 'middle', marginInlineEnd: 3 }} />
                              {st.phone}
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--emerald-800)', fontWeight: 600, marginTop: 2 }}>
                          <BookOpen size={12} style={{ verticalAlign: 'middle', marginInlineEnd: 4 }} />
                          {formatAssignmentSummary(st.assignment, quranData)}
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                          إنجاز الورد: <strong>{toArabicDigits(p.progressPct || 0)}٪</strong> • الدقة: <strong>{toArabicDigits(p.accuracyPct || 0)}٪</strong> • الزمن: {formatDuration(p.elapsedSeconds)}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => (isEditing ? setEditingId(null) : startEdit(st))}>
                        <Edit3 size={13} />
                        <span>تعديل</span>
                      </button>
                      <button
                        type="button"
                        className={`btn btn-sm ${st.allowed ? 'btn-secondary' : 'btn-primary'}`}
                        onClick={() => onUpdateStudent(st.id, { allowed: !st.allowed })}
                      >
                        {st.allowed ? <UserX size={13} /> : <UserCheck size={13} />}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => onDeleteStudent(st.id)}>
                        <Trash2 size={14} color="var(--status-error-ink)" />
                      </button>
                    </div>
                  </div>

                  {/* Live Member Progress Bar visible to Admin */}
                  <div className="progress-track" style={{ height: 6, marginTop: 8 }}>
                    <div className="progress-fill" style={{ width: `${p.progressPct || 0}%` }} />
                  </div>

                  {isEditing && editDraft && (
                    <div
                      style={{
                        marginTop: 12,
                        paddingTop: 12,
                        borderTop: '1px solid var(--border-subtle)',
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                        gap: 8,
                      }}
                    >
                      <input type="text" className="input" value={editDraft.name} onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })} placeholder="الاسم" />
                      <input type="tel" className="input" value={editDraft.phone} onChange={(e) => setEditDraft({ ...editDraft, phone: e.target.value })} placeholder="رقم الموبايل" />
                      <select
                        className="select"
                        value={editDraft.assignment.mode}
                        onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, mode: e.target.value } })}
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
                                assignment: { ...editDraft.assignment, surahNum: n, fromAyah: 1, toAyah: Math.min(s?.count || 10, 12) },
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
                            <input type="number" min={1} className="input" value={editDraft.assignment.fromAyah} onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, fromAyah: Number(e.target.value) || 1 } })} />
                            <input type="number" min={1} className="input" value={editDraft.assignment.toAyah} onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, toAyah: Number(e.target.value) || 1 } })} />
                          </div>
                        </>
                      )}

                      {editDraft.assignment.mode === 'pages' && (
                        <div style={{ display: 'flex', gap: 6 }}>
                          <input type="number" min={1} max={604} className="input" value={editDraft.assignment.fromPage} onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, fromPage: Number(e.target.value) || 1 } })} />
                          <input type="number" min={1} max={604} className="input" value={editDraft.assignment.toPage} onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, toPage: Number(e.target.value) || 1 } })} />
                        </div>
                      )}

                      {editDraft.assignment.mode === 'juz' && (
                        <select className="select" value={editDraft.assignment.juzNum} onChange={(e) => setEditDraft({ ...editDraft, assignment: { ...editDraft.assignment, juzNum: Number(e.target.value) } })}>
                          {JUZ_LIST.map((j) => (
                            <option key={j.number} value={j.number}>
                              {j.name} — {j.label}
                            </option>
                          ))}
                        </select>
                      )}

                      <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingId(null)}>إلغاء</button>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(st.id)}>
                          <CheckCircle2 size={14} />
                          <span>حفظ</span>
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
