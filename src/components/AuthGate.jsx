import { useState } from 'react';
import { KeyRound, LogIn, Phone, ShieldCheck, User, UserPlus } from 'lucide-react';
import { RubElHizbEmblem } from './Ornaments';

export function normalizePhone(raw) {
  const arabicToWestern = String(raw || '').replace(/[٠-٩]/g, (d) =>
    String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  );
  return arabicToWestern.replace(/[^\d+]/g, '').trim();
}

export default function AuthGate({
  students,
  adminConfig,
  onRegisterMember,
  onLoginExisting,
  onSetupAndLoginAdmin,
  onLoginAdmin,
}) {
  const [mode, setMode] = useState('new'); // 'new' | 'existing' | 'admin'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [adminName, setAdminName] = useState(adminConfig.name || '');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');

  const hasAdminPassword = Boolean(adminConfig.password);

  function handleNewSubmit(e) {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const cleanPhone = normalizePhone(phone);
    if (cleanName.length < 2) {
      setError('يرجى كتابة الاسم الكامل بشكل صحيح.');
      return;
    }
    if (cleanPhone.length < 8) {
      setError('يرجى إدخال رقم موبايل صحيح (٨ أرقام على الأقل).');
      return;
    }
    const existing = students.find((s) => normalizePhone(s.phone) === cleanPhone);
    if (existing) {
      if (!existing.allowed) {
        setError('هذا الحساب موقوف مؤقتاً من قِبل الإدارة.');
        return;
      }
      onLoginExisting(existing);
      return;
    }
    onRegisterMember(cleanName, cleanPhone);
  }

  function handleExistingSubmit(e) {
    e.preventDefault();
    setError('');
    const cleanPhone = normalizePhone(phone);
    if (cleanPhone.length < 8) {
      setError('يرجى إدخال رقم الموبايل المسجّل سابقاً.');
      return;
    }
    const found = students.find((s) => normalizePhone(s.phone) === cleanPhone);
    if (!found) {
      setError('رقم الموبايل غير مسجّل بعد — يمكنك الدخول عبر تبويب «تسجيل جديد».');
      return;
    }
    if (!found.allowed) {
      setError('تم إيقاف صلاحية الدخول لهذا الحساب من قِبل الأدمن.');
      return;
    }
    onLoginExisting(found);
  }

  function handleAdminSubmit(e) {
    e.preventDefault();
    setError('');
    if (!hasAdminPassword) {
      if (adminName.trim().length < 2) {
        setError('يرجى كتابة اسم الأدمن / المعلمة.');
        return;
      }
      if (password.trim().length < 4) {
        setError('كلمة السر يجب أن تكون ٤ أحرف أو أرقام على الأقل.');
        return;
      }
      if (password !== confirmPass) {
        setError('كلمتا السر غير متطابقتين.');
        return;
      }
      onSetupAndLoginAdmin(adminName.trim(), password.trim());
    } else {
      if (password.trim() !== adminConfig.password) {
        setError('كلمة سر الأدمن غير صحيحة.');
        return;
      }
      onLoginAdmin();
    }
  }

  return (
    <div className="auth-gate-wrap">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-emblem" style={{ width: 56, height: 56, margin: '0 auto 12px' }}>
            <RubElHizbEmblem size={32} color="#E8C97E" />
          </div>
          <h1 className="calligraphy" style={{ margin: '0 0 6px', fontSize: '2.1rem', color: '#fffaf0' }}>
            أهل القرآن وخاصته
          </h1>
          <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(250, 245, 232, 0.85)' }}>
            المصحف الشريف الكامل وحلقات التسميع والمراجعة المباشرة
          </p>
        </div>

        <div className="auth-body">
          <div className="segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', marginBottom: 18 }}>
            <button
              id="auth-tab-new"
              type="button"
              className={`segmented-btn ${mode === 'new' ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => {
                setMode('new');
                setError('');
              }}
            >
              <UserPlus size={14} />
              <span>تسجيل جديد</span>
            </button>
            <button
              id="auth-tab-existing"
              type="button"
              className={`segmented-btn ${mode === 'existing' ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => {
                setMode('existing');
                setError('');
              }}
            >
              <LogIn size={14} />
              <span>حساب قديم</span>
            </button>
            <button
              id="auth-tab-admin"
              type="button"
              className={`segmented-btn ${mode === 'admin' ? 'active' : ''}`}
              style={{ justifyContent: 'center' }}
              onClick={() => {
                setMode('admin');
                setError('');
              }}
            >
              <ShieldCheck size={14} />
              <span>الأدمن</span>
            </button>
          </div>

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 11,
                background: 'var(--status-error-bg)',
                color: 'var(--status-error-ink)',
                fontSize: '0.84rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              {error}
            </div>
          )}

          {mode === 'new' && (
            <form onSubmit={handleNewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  الاسم الكامل
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-new-name"
                    type="text"
                    className="input"
                    style={{ paddingInlineStart: 36 }}
                    placeholder="اكتب اسمك ثلاثياً أو ثنائياً..."
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <User size={16} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  رقم الموبايل
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-new-phone"
                    type="tel"
                    className="input"
                    style={{ paddingInlineStart: 36 }}
                    placeholder="مثال: 01012345678"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Phone size={16} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                </div>
              </div>

              <button id="auth-new-submit" type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
                <UserPlus size={17} />
                <span>تسجيل الدخول والبدء الآن</span>
              </button>
            </form>
          )}

          {mode === 'existing' && (
            <form onSubmit={handleExistingSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  رقم الموبايل المسجّل سابقاً
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-existing-phone"
                    type="tel"
                    className="input"
                    style={{ paddingInlineStart: 36 }}
                    placeholder="اكتب رقم موبايلك للدخول مباشرة..."
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                  <Phone size={16} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                </div>
              </div>

              <button id="auth-existing-submit" type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
                <LogIn size={17} />
                <span>دخول سريع لحسابي</span>
              </button>
            </form>
          )}

          {mode === 'admin' && (
            <form onSubmit={handleAdminSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {!hasAdminPassword && (
                <>
                  <div style={{ fontSize: '0.82rem', color: 'var(--emerald-800)', background: 'var(--emerald-50)', padding: '9px 12px', borderRadius: 10 }}>
                    أول دخول للأدمن: اكتب اسم المعلمة/الأدمن وكلمة السر ليتم حفظها (ويمكنك تغييرها في أي وقت).
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                      اسم الأدمن / المعلمة
                    </label>
                    <input
                      id="auth-admin-name"
                      type="text"
                      className="input"
                      placeholder="مثال: المعلمة أميمة الشريف"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                    />
                  </div>
                </>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                  {hasAdminPassword ? 'كلمة سر الأدمن' : 'عيّن كلمة سر جديدة للأدمن'}
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-admin-pass"
                    type="password"
                    className="input"
                    style={{ paddingInlineStart: 36 }}
                    placeholder="••••••••"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <KeyRound size={16} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                </div>
              </div>

              {!hasAdminPassword && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 5 }}>
                    تأكيد كلمة السر
                  </label>
                  <input
                    id="auth-admin-pass-confirm"
                    type="password"
                    className="input"
                    placeholder="أعد كتابة كلمة السر"
                    required
                    value={confirmPass}
                    onChange={(e) => setConfirmPass(e.target.value)}
                  />
                </div>
              )}

              <button id="auth-admin-submit" type="submit" className="btn btn-gold" style={{ marginTop: 4 }}>
                <ShieldCheck size={17} />
                <span>{hasAdminPassword ? 'دخول لوحة الأدمن' : 'حفظ كلمة السر ودخول الأدمن'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
