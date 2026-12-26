import { BookOpen, Home, Mic, Moon, ShieldCheck, Sun, Users } from 'lucide-react';
import { RubElHizbEmblem } from './Ornaments';

const NAV_ITEMS = [
  { id: 'home', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: Home },
  { id: 'mushaf', label: 'المصحف الشريف', shortLabel: 'المصحف', icon: BookOpen },
  { id: 'halaqat', label: 'الحلقة المباشرة', shortLabel: 'الحلقة', icon: Users },
  { id: 'hifz', label: 'اختبار الحفظ', shortLabel: 'الاختبار', icon: Mic },
  { id: 'admin', label: 'لوحة المعلمة', shortLabel: 'المعلمة', icon: ShieldCheck },
];

export default function Navbar({ activeTab, onNavigate, theme, onToggleTheme, liveOpen }) {
  return (
    <>
      <header className="top-nav">
        <div className="top-nav-inner">
          <button
            type="button"
            className="brand-btn"
            onClick={() => onNavigate('home')}
            aria-label="العودة إلى الرئيسية — أهل القرآن وخاصته"
          >
            <span className="brand-emblem">
              <RubElHizbEmblem size={24} color="#E8C97E" />
            </span>
            <span className="brand-titles">
              <span className="brand-name">أهل القرآن وخاصته</span>
              <span className="brand-sub">المصحف الشريف وحلقات التحفيظ</span>
            </span>
          </button>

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
                  {item.id === 'halaqat' && liveOpen && (
                    <span className="live-dot" title="الحلقة مفتوحة الآن" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="nav-actions">
            <button
              id="theme-toggle-btn"
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'التبديل إلى ورق المصحف النهاري' : 'التبديل إلى الوضع الليلي للقيام'}
              aria-label="تبديل المظهر"
            >
              {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation — Full-width 5-tab App Bar */}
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
