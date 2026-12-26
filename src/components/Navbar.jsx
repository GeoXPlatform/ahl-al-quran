import { BookOpen, Home, LogOut, Mic, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import { getFirstArabicLetter } from '../utils/arabic';
import { RubElHizbEmblem } from './Ornaments';

const NAV_ITEMS = [
  { id: 'home', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home },
  { id: 'mushaf', label: 'المصحف الشريف', shortLabel: 'المصحف', icon: BookOpen },
  { id: 'halaqat', label: 'الحلقة المباشرة', shortLabel: 'الحلقة', icon: Users },
  { id: 'hifz', label: 'التسميع والمراجعة', shortLabel: 'التسميع', icon: Mic },
];

export default function Navbar({
  activeTab,
  onNavigate,
  theme,
  onToggleTheme,
  liveOpen,
  currentUser,
  isAdminUnlocked,
  onAdminButtonClick,
  onLogout,
}) {
  return (
    <>
      <header className="top-nav">
        <div className="top-nav-inner">
          {/* Right side (RTL start): Brand */}
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate('home')}
            aria-label="أهل القرآن وخاصته"
          >
            <span className="brand-emblem">
              <RubElHizbEmblem size={24} color="#E8C97E" />
            </span>
            <span className="brand-titles">
              <span className="brand-name">أهل القرآن وخاصته</span>
              <span className="brand-sub">
                {currentUser
                  ? currentUser.role === 'admin'
                    ? `الأدمن: ${currentUser.name}`
                    : `مرحباً، ${currentUser.name}`
                  : 'المصحف الشريف وحلقات التحفيظ'}
              </span>
            </span>
          </button>

          {/* Center: Desktop Nav Tabs */}
          <nav className="nav-links" aria-label="التنقل الرئيسي">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  id={`nav-${item.id}`}
                  type="button"
                  className={`nav-tab ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => onNavigate(item.id)}
                >
                  <Icon size={16} />
                  <span>{item.label}</span>
                  {item.id === 'halaqat' && liveOpen && <span className="live-dot" title="الحلقة مفتوحة" />}
                </button>
              );
            })}
          </nav>

          {/* Far Left (RTL end): Theme + Logout + Top-Left Admin Button */}
          <div className="nav-actions">
            {currentUser && currentUser.role !== 'admin' && (
              <span
                className="participant-avatar nav-user-avatar"
                style={{ width: 32, height: 32, fontSize: '0.85rem', background: currentUser.color || '#0E6B4F' }}
                title={`${currentUser.name} (${currentUser.phone})`}
              >
                {getFirstArabicLetter(currentUser.name)}
              </span>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي'}
              aria-label="تبديل المظهر"
            >
              {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              id="logout-btn"
              type="button"
              className="icon-btn"
              onClick={onLogout}
              title="تسجيل خروج / تبديل الحساب"
              aria-label="خروج"
            >
              <LogOut size={16} />
            </button>

            {/* Top-Left Admin Access Button (فوق خالص ع الشمال) */}
            <button
              id="top-left-admin-btn"
              type="button"
              className={`btn btn-sm ${activeTab === 'admin' || isAdminUnlocked ? 'btn-gold' : 'btn-secondary'}`}
              style={{ padding: '7px 11px', gap: 5 }}
              onClick={onAdminButtonClick}
              title="لوحة تحكم الأدمن (المعلمة)"
            >
              <ShieldCheck size={15} />
              <span>الأدمن</span>
            </button>
          </div>
        </div>
      </header>

      {/* Clean 4-tab Mobile Bottom Navigation */}
      <nav className="mobile-nav-bar" aria-label="التنقل السريع للجوال">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-item ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => onNavigate(item.id)}
            >
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <Icon size={19} />
                {item.id === 'halaqat' && liveOpen && <span className="live-dot-mini" />}
              </span>
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
