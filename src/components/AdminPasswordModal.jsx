import { useState } from 'react';
import { KeyRound, ShieldCheck, X } from 'lucide-react';

export default function AdminPasswordModal({
  adminConfig,
  onClose,
  onSetupAdmin,
  onUnlockAdmin,
}) {
  const hasPassword = Boolean(adminConfig.password);
  const [name, setName] = useState(adminConfig.name || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!hasPassword) {
      if (name.trim().length < 2) {
        setError('يرجى كتابة اسم الأدمن / المعلمة.');
        return;
      }
      if (password.trim().length < 4) {
        setError('كلمة السر يجب أن تكون ٤ أحرف أو أرقام على الأقل.');
        return;
      }
      if (password !== confirm) {
        setError('كلمتا السر غير متطابقتين.');
        return;
      }
      onSetupAdmin(name.trim(), password.trim());
    } else {
      if (password.trim() !== adminConfig.password) {
        setError('كلمة السر غير صحيحة — حاول مرة أخرى.');
        return;
      }
      onUnlockAdmin();
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="دخول الأدمن"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel" style={{ width: 'min(440px, 100%)' }}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="brand-emblem" style={{ width: 38, height: 38 }}>
              <ShieldCheck size={20} color="#E8C97E" />
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontFamily: 'var(--font-editorial)' }}>
                {hasPassword ? 'دخول لوحة الأدمن (المعلمة)' : 'إعداد حساب الأدمن لأول مرة'}
              </h2>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                {hasPassword
                  ? 'أدخل كلمة سر الأدمن للتحكم الكامل في الحلقة والأعضاء'
                  : 'اكتب اسم الأدمن وكلمة السر ليتم حفظها (يمكن تغييرها لاحقاً)'}
              </div>
            </div>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="إغلاق">
            <X size={17} />
          </button>
        </div>

        {error && (
          <div style={{ padding: '9px 12px', borderRadius: 10, background: 'var(--status-error-bg)', color: 'var(--status-error-ink)', fontSize: '0.84rem', fontWeight: 600, marginBottom: 12 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {!hasPassword && (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
                اسم الأدمن / المعلمة
              </label>
              <input
                id="modal-admin-name"
                type="text"
                className="input"
                placeholder="مثال: المعلمة أميمة الشريف"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
              {hasPassword ? 'كلمة السر' : 'كلمة السر الجديدة'}
            </label>
            <div style={{ position: 'relative' }}>
              <input
                id="modal-admin-password"
                type="password"
                className="input"
                style={{ paddingInlineStart: 36 }}
                placeholder="••••••••"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <KeyRound size={15} style={{ position: 'absolute', insetInlineStart: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
            </div>
          </div>

          {!hasPassword && (
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 4 }}>
                تأكيد كلمة السر
              </label>
              <input
                id="modal-admin-password-confirm"
                type="password"
                className="input"
                placeholder="أعد كتابة كلمة السر"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
          )}

          <button id="modal-admin-submit" type="submit" className="btn btn-gold">
            <ShieldCheck size={16} />
            <span>{hasPassword ? 'فتح لوحة الأدمن' : 'حفظ كلمة السر وفتح اللوحة'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
