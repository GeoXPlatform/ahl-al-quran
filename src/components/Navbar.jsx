import { BookOpen, Home, Moon, Sparkles, Sun, Users } from 'lucide-react';
import { RubElHizbEmblem } from './Ornaments';

const NAV_ITEMS = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'mushaf', label: 'المصحف الشريف', icon: BookOpen },
  { id: 'halaqat', label: 'حلقات التحفيظ', icon: Users },
  { id: 'hifz', label: 'رفيق الحفظ', icon: Sparkles },
];

export default function Navbar({ activeTab, onNavigate, theme, onToggleTheme }) {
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
              <RubElHizbEmblem size={25} color="#E8C97E" />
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
                  <Icon size={17} />
                  <span>{item.label}</span>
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
              {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation */}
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
              <Icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
