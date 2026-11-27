import { useState, useRef, useEffect } from 'react';
import { Settings, Globe, Sun, Moon, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const ROLE_COLORS = {
  high_board: '#4285F4',
  lead: '#34A853',
  co_lead: '#34A853',
  core_team: '#FBBC04',
  member: '#EA4335',
};

export default function Navbar() {
  const { user, signOut } = useAuth();
  const { t, toggleLang, theme, toggleTheme } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  return (
    <header className="paper-card px-4 py-3 mb-6 flex flex-wrap items-center justify-between gap-4 relative z-30">
      <div className="flex items-center gap-3">
        {/* Circular GDG Zagazig Logo */}
        <img
          src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
          alt="GDG On Campus Zagazig"
          className="w-12 h-12 rounded-full object-cover border-2 border-[#231f2e] dark:border-[#f4efe6]"
        />
        <div>
          <h1 className="font-display text-xl sm:text-2xl leading-none">{t('brandTitle')}</h1>
          <p className="text-xs font-bold text-[var(--mute)] mt-1">{t('brandSubtitle')}</p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 flex-wrap">
        <div className="flex items-center gap-2 bg-[var(--paper-sm)] border-2 border-[var(--ink)] rounded-xl px-3 py-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: ROLE_COLORS[user.role] || '#4285F4' }}
          />
          <span className="font-extrabold text-sm">{user.name}</span>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--paper)] border border-[var(--ink)]">
            {user.title || t(`role_${user.role}`)}
          </span>
        </div>

        {/* Settings Dropdown (top-end corner: auto-flips LTR/RTL) */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t('settings')}
            className="paper-btn bg-[var(--paper-sm)] px-3 py-2 text-sm flex items-center gap-1.5"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">{t('settings')}</span>
          </button>

          {menuOpen && (
            <div className="paper-card-sm absolute end-0 mt-2 w-56 p-3 space-y-2 z-50">
              <button
                type="button"
                onClick={toggleLang}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--ink)] bg-[var(--paper)] text-xs font-extrabold hover:opacity-90"
              >
                <span className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#4285F4]" /> {t('languageLabel')}
                </span>
                <span>{t('langSwitch')}</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--ink)] bg-[var(--paper)] text-xs font-extrabold hover:opacity-90"
              >
                <span className="flex items-center gap-2">
                  {theme === 'light' ? (
                    <Moon className="w-4 h-4 text-[#FBBC04]" />
                  ) : (
                    <Sun className="w-4 h-4 text-[#FBBC04]" />
                  )}
                  {theme === 'light' ? t('themeDark') : t('themeLight')}
                </span>
              </button>

              <div className="pt-2 border-t border-dashed border-[var(--ink)]/30">
                <button
                  type="button"
                  onClick={signOut}
                  className="paper-btn w-full bg-[#EA4335] text-white px-3 py-2 text-xs flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" />
                  {t('signOut')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
