import { useState } from 'react';
import { Lock, Settings, Globe, Sun, Moon, Sparkles, Compass } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { IS_LIVE } from '../config/firebase';

const DEMO_ACCOUNTS = [
  { label: 'High Board (Abdelrahman)', u: 'abdo', p: 'demo123', badge: '#4285F4' },
  { label: 'AI Lead (Amany)', u: 'amany', p: 'demo123', badge: '#34A853' },
  { label: 'Core Team (Omar)', u: 'omar_core', p: 'demo123', badge: '#FBBC04' },
  { label: 'Member (Sara)', u: 'sara', p: 'demo123', badge: '#EA4335' },
];

export default function LoginPage({ onEnterGuest }) {
  const { signIn } = useAuth();
  const { t, toggleLang, theme, toggleTheme } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(username, password);
    } catch (err) {
      if (err.message === 'ACCOUNT_INACTIVE') {
        setError(t('accountInactive'));
      } else {
        setError(t('invalidCredentials'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Season 5 GDG 4-color decorative corners */}
      <div className="fixed top-0 left-0 w-36 h-36 bg-[#EA4335] opacity-90 -translate-x-14 -translate-y-14 rotate-12 border-2 border-[#231f2e] pointer-events-none" />
      <div className="fixed top-0 right-0 w-32 h-32 bg-[#FBBC04] opacity-90 translate-x-12 -translate-y-10 -rotate-12 border-2 border-[#231f2e] pointer-events-none" />
      <div className="fixed bottom-0 left-0 w-36 h-36 bg-[#34A853] opacity-90 -translate-x-12 translate-y-14 -rotate-6 border-2 border-[#231f2e] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-40 h-40 bg-[#4285F4] opacity-90 translate-x-14 translate-y-14 rotate-12 border-2 border-[#231f2e] pointer-events-none" />

      {/* Top-end corner Settings button (auto-flips LTR/RTL) */}
      <div className="fixed top-4 end-4 z-30">
        <button
          type="button"
          onClick={() => setSettingsOpen((v) => !v)}
          className="paper-btn bg-[var(--paper-sm)] px-3 py-2 text-xs flex items-center gap-1.5"
        >
          <Settings className="w-4 h-4" />
          {t('settings')}
        </button>
        {settingsOpen && (
          <div className="paper-card-sm absolute end-0 mt-2 w-48 p-2.5 space-y-2">
            <button
              type="button"
              onClick={toggleLang}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg border border-[var(--ink)] bg-[var(--paper)] text-xs font-extrabold"
            >
              <span className="flex items-center gap-1.5"><Globe className="w-3.5 h-3.5 text-[#4285F4]" /> {t('languageLabel')}</span>
              <span>{t('langSwitch')}</span>
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg border border-[var(--ink)] bg-[var(--paper)] text-xs font-extrabold"
            >
              <span className="flex items-center gap-1.5">
                {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-[#FBBC04]" /> : <Sun className="w-3.5 h-3.5 text-[#FBBC04]" />}
                {theme === 'light' ? t('themeDark') : t('themeLight')}
              </span>
            </button>
          </div>
        )}
      </div>

      <div className="paper-card w-full max-w-md p-7 relative z-10">
        <div className="flex items-center gap-3 mb-5">
          {/* Circular GDG Zagazig Profile Logo */}
          <img
            src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
            alt="GDG On Campus Zagazig"
            className="w-16 h-16 rounded-full object-cover border-2 border-[var(--ink)]"
          />
          <div>
            <h2 className="font-display text-lg leading-tight">{t('brandTitle')}</h2>
            <p className="text-xs font-bold text-[var(--mute)]">{t('brandSubtitle')}</p>
          </div>
        </div>

        <h1 className="font-display text-3xl mb-1">{t('loginTitle')}</h1>
        <p className="text-sm text-[var(--mute)] mb-5">{t('loginSub')}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-extrabold mb-1">{t('usernameOrEmail')}</label>
            <input
              type="text"
              required
              dir="ltr"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="abdo@gdg-zagazig.app"
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3.5 py-2.5 bg-[var(--paper-sm)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
            />
          </div>
          <div>
            <label className="block text-sm font-extrabold mb-1">{t('password')}</label>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3.5 py-2.5 bg-[var(--paper-sm)] font-semibold focus:outline-none focus:ring-2 focus:ring-[#4285F4]"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-extrabold text-[#ea4335] bg-red-50 border border-[#ea4335] rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="paper-btn w-full bg-[#4285F4] text-white py-2.5 flex items-center justify-center gap-2"
          >
            <Lock className="w-4 h-4" />
            {t('signIn')}
          </button>
        </form>

        <button
          type="button"
          onClick={onEnterGuest}
          className="paper-btn w-full mt-3 bg-[#34A853] text-white py-2.5 flex items-center justify-center gap-2 text-sm"
        >
          <Compass className="w-4 h-4" />
          {t('browseAsGuest')}
        </button>

        {!IS_LIVE && (
          <div className="mt-5 p-3.5 rounded-xl bg-[#fff8dc] dark:bg-[#2a2438] border-2 border-dashed border-[#fbbc04]">
            <div className="flex items-center gap-1.5 font-extrabold text-xs mb-1">
              <Sparkles className="w-3.5 h-3.5 text-[#e8a317]" />
              {t('demoModeTitle')}
            </div>
            <p className="text-xs text-[var(--mute)] mb-2">{t('demoModeDesc')}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.u}
                  type="button"
                  onClick={() => {
                    setUsername(acc.u);
                    setPassword(acc.p);
                  }}
                  className="text-start text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[var(--paper-sm)] border border-[var(--ink)] hover:opacity-80 truncate"
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full me-1.5"
                    style={{ backgroundColor: acc.badge }}
                  />
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
