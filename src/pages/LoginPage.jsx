import { useEffect, useState } from 'react';
import { Lock, Settings, Globe, Sun, Moon, Sparkles, Compass, Eye, EyeOff, Laptop, Code2, Cpu, ShieldCheck, Terminal, Smartphone } from 'lucide-react';
import { sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { auth, EMAIL_DOMAIN, IS_LIVE } from '../config/firebase';
import { sendEmailViaAppsScript } from '../services/api';

const DEMO_ACCOUNTS = [
  { label: 'High Board (Abdelrahman)', u: 'abdo', p: '123456', badge: '#4285F4' },
  { label: 'AI Lead (Amany)', u: 'amany', p: 'demo123', badge: '#34A853' },
  { label: 'Core Team (Omar)', u: 'omar_core', p: 'demo123', badge: '#FBBC04' },
  { label: 'Member (Sara)', u: 'sara', p: 'demo123', badge: '#EA4335' },
];

export default function LoginPage({ onEnterGuest }) {
  const { signIn } = useAuth();
  const { t, lang, toggleLang, theme, toggleTheme } = useLanguage();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [oobCode, setOobCode] = useState('');
  const [resetEmail, setResetEmail] = useState('');
  const [newResetPass, setNewResetPass] = useState('');
  const [resetDone, setResetDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get('mode');
    const code = params.get('oobCode');
    if (mode === 'resetPassword' && code && IS_LIVE && auth) {
      verifyPasswordResetCode(auth, code)
        .then((email) => {
          setOobCode(code);
          setResetEmail(email);
          setUsername(email);
        })
        .catch(() => {
          setError(
            lang === 'ar'
              ? 'رابط تغيير الباسورد منتهي الصلاحية أو غير صالح.'
              : 'Password reset link is invalid or expired.'
          );
        });
    }

    const hash = window.location.hash || '';
    if (hash.startsWith('#copy-user=')) {
      const val = decodeURIComponent(hash.slice('#copy-user='.length));
      setUsername(val);
      navigator.clipboard?.writeText(val).catch(() => {});
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } else if (hash.startsWith('#copy-pass=')) {
      const val = decodeURIComponent(hash.slice('#copy-pass='.length));
      setPassword(val);
      navigator.clipboard?.writeText(val).catch(() => {});
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    } else if (hash.startsWith('#reset-email=')) {
      const val = decodeURIComponent(hash.slice('#reset-email='.length));
      setUsername(val);
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (IS_LIVE && auth && val.includes('@')) {
        sendPasswordResetEmail(auth, val, {
          url: 'https://abdoemara175.github.io/GDGoC-Zagazig-Hub/',
          handleCodeInApp: true,
        })
          .then(() =>
            setResetMsg(
              lang === 'ar'
                ? `تم إرسال رابط تعيين/تغيير الباسورد إلى ${val}`
                : `Password reset link sent to ${val}`
            )
          )
          .catch(() => {});
      }
    }
  }, [lang]);

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    if (!oobCode || newResetPass.trim().length < 6) {
      setError(
        lang === 'ar'
          ? 'كلمة المرور الجديدة لازم تكون 6 حروف أو أرقام على الأقل.'
          : 'New password must be at least 6 characters.'
      );
      return;
    }
    setError('');
    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, newResetPass.trim());
      if (resetEmail) {
        sendEmailViaAppsScript({
          to: resetEmail,
          subject: 'Password Changed — GDG On Campus Zagazig (Season 5)',
          body: [
            'Hello,',
            'Your password for GDG On Campus Zagazig (Season 5 Hub) has been changed successfully.',
            `Email: ${resetEmail}`,
            'Portal: https://abdoemara175.github.io/GDGoC-Zagazig-Hub/',
            'Abdelrahman Emara — Chapter Lead, GDG On Campus Zagazig',
          ].join('\n'),
        }).catch(() => {});
      }
      setResetDone(true);
      setResetMsg(
        lang === 'ar'
          ? 'تم تغيير الباسورد وحفظه بنجاح! جاري تحويلك للموقع...'
          : 'Done! Password updated. Redirecting you into the portal...'
      );
      window.history.replaceState(null, '', window.location.pathname);
      if (resetEmail) {
        setTimeout(() => {
          signIn(resetEmail, newResetPass.trim()).catch(() => {
            setOobCode('');
          });
        }, 900);
      }
    } catch {
      setError(
        lang === 'ar'
          ? 'تعذر تغيير الباسورد. اطلب رابط جديد.'
          : 'Could not reset password. Please request a new link.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setResetMsg('');
    const raw = username.trim().toLowerCase();
    if (!raw) {
      setError(
        lang === 'ar'
          ? 'اكتب الإيميل أو اسم المستخدم أولاً ثم اضغط تعيين الباسورد.'
          : 'Enter your email or username first, then click Set / Reset Password.'
      );
      return;
    }
    const email = raw.includes('@') ? raw : `${raw}@${EMAIL_DOMAIN}`;
    if (!IS_LIVE || !auth) {
      setResetMsg(lang === 'ar' ? 'متاح في الوضع المباشر فقط.' : 'Available in live mode.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email, {
        url: 'https://abdoemara175.github.io/GDGoC-Zagazig-Hub/',
        handleCodeInApp: true,
      });
      setResetMsg(
        lang === 'ar'
          ? `تم إرسال رابط تعيين/تغيير الباسورد إلى ${email}`
          : `Password reset link sent to ${email}`
      );
    } catch {
      setError(
        lang === 'ar'
          ? 'تعذر إرسال رابط التعيين. تأكد من صحة الإيميل.'
          : 'Could not send reset email. Check your email address.'
      );
    }
  };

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
    <div className="flex-1 flex items-center justify-center p-3 sm:p-4 relative overflow-hidden">
      {/* Static Season 5 GDG & 17-Track Development Background */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-0 w-24 h-24 sm:w-40 sm:h-40 bg-[#EA4335] opacity-90 -translate-x-10 -translate-y-10 sm:-translate-x-12 sm:-translate-y-12 rotate-12 border-2 border-[#231f2e]" />
        <div className="absolute top-0 right-0 w-20 h-20 sm:w-36 sm:h-36 bg-[#FBBC04] opacity-90 translate-x-8 -translate-y-8 sm:translate-x-10 sm:-translate-y-10 -rotate-12 border-2 border-[#231f2e]" />
        <div className="absolute bottom-0 left-0 w-24 h-24 sm:w-40 sm:h-40 bg-[#34A853] opacity-90 -translate-x-10 translate-y-10 sm:-translate-x-12 sm:translate-y-12 -rotate-6 border-2 border-[#231f2e]" />
        <div className="absolute bottom-0 right-0 w-28 h-28 sm:w-44 sm:h-44 bg-[#4285F4] opacity-90 translate-x-10 translate-y-10 sm:translate-x-12 sm:translate-y-12 rotate-12 border-2 border-[#231f2e]" />

        {/* Mobile scattered tech icon stickers (top & bottom around the login card, inside viewport) */}
        <div className="flex md:hidden absolute top-[7%] start-5 w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center -rotate-12 opacity-70">
          <Laptop className="w-4 h-4 text-[#34A853]" />
        </div>
        <div className="flex md:hidden absolute top-[5%] start-[42%] w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center rotate-6 opacity-65">
          <Code2 className="w-4 h-4 text-[#4285F4]" />
        </div>
        <div className="flex md:hidden absolute top-[11%] end-20 w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center -rotate-6 opacity-70">
          <Cpu className="w-4 h-4 text-[#FBBC04]" />
        </div>
        <div className="flex md:hidden absolute bottom-[7%] start-6 w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center rotate-12 opacity-70">
          <ShieldCheck className="w-4 h-4 text-[#EA4335]" />
        </div>
        <div className="flex md:hidden absolute bottom-[5%] start-[46%] w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center -rotate-6 opacity-65">
          <Terminal className="w-4 h-4 text-[#34A853]" />
        </div>
        <div className="flex md:hidden absolute bottom-[9%] end-6 w-9 h-9 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center rotate-6 opacity-70">
          <Smartphone className="w-4 h-4 text-[#4285F4]" />
        </div>

        {/* Paper-craft tech icon stickers (no watermark logo or track text) */}
        <div className="hidden md:flex fixed top-[18%] start-12 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center -rotate-12 opacity-65">
          {/* Flutter geometric stroke icon */}
          <svg viewBox="0 0 24 24" className="w-6 h-6 text-[#4285F4]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.3 2L4 12.3l3.2 3.2L20.7 2h-6.4z" />
            <path d="M14.3 11.4l-5.5 5.5 3.2 3.2 8.7-8.7h-6.4z" />
            <path d="M12 20.1l2.3 2.3h6.4l-5.5-5.5" />
          </svg>
        </div>

        <div className="hidden md:flex fixed top-[42%] start-16 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center rotate-6 opacity-65">
          <Laptop className="w-6 h-6 text-[#34A853]" />
        </div>

        <div className="hidden md:flex fixed bottom-[20%] start-14 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center -rotate-6 opacity-65">
          <ShieldCheck className="w-6 h-6 text-[#EA4335]" />
        </div>

        <div className="hidden md:flex fixed top-[20%] end-14 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center rotate-12 opacity-65">
          <Code2 className="w-6 h-6 text-[#4285F4]" />
        </div>

        <div className="hidden md:flex fixed top-[46%] end-16 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center -rotate-12 opacity-65">
          <Cpu className="w-6 h-6 text-[#FBBC04]" />
        </div>

        <div className="hidden md:flex fixed bottom-[22%] end-14 w-12 h-12 rounded-2xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[3px_3px_0_#231f2e] items-center justify-center rotate-6 opacity-65">
          <Terminal className="w-6 h-6 text-[#34A853]" />
        </div>

        <div className="hidden lg:flex fixed top-[14%] start-[26%] w-10 h-10 rounded-xl bg-[var(--paper-sm)] border-2 border-[#231f2e] shadow-[2px_2px_0_#231f2e] items-center justify-center rotate-12 opacity-55">
          <Smartphone className="w-5 h-5 text-[#4285F4]" />
        </div>
      </div>

      {/* Top-end corner Settings button (auto-flips LTR/RTL, stays inside LoginPage frame) */}
      <div className="absolute top-3 end-3 sm:top-4 sm:end-4 z-30">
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

      <div className="paper-card w-full max-w-md p-5 sm:p-7 relative z-10">
        <div className="flex items-center gap-3 mb-4 sm:mb-5">
          {/* Circular GDG Zagazig Profile Logo */}
          <img
            src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
            alt="GDG On Campus Zagazig"
            className="w-12 h-12 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-[var(--ink)]"
          />
          <div>
            <h2 className="font-display text-base sm:text-lg leading-tight">{t('brandTitle')}</h2>
            <p className="text-xs font-bold text-[var(--mute)]">{t('brandSubtitle')}</p>
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-3xl mb-1">
          {oobCode
            ? lang === 'ar'
              ? 'تعيين باسورد جديد'
              : 'Set New Password'
            : t('loginTitle')}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--mute)] mb-4 sm:mb-5">
          {oobCode
            ? resetEmail || ''
            : t('loginSub')}
        </p>

        {oobCode ? (
          <form onSubmit={handleConfirmReset} className="space-y-4">
            <input
              type="password"
              required
              minLength={6}
              dir="ltr"
              placeholder={lang === 'ar' ? 'اكتب الباسورد الجديد (6 حروف على الأقل)' : 'New password (min 6 chars)'}
              value={newResetPass}
              onChange={(e) => setNewResetPass(e.target.value)}
              disabled={resetDone}
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3.5 py-2.5 bg-[var(--paper-sm)] font-semibold"
            />
            {error && (
              <p role="alert" className="text-sm font-extrabold text-[#ea4335] bg-red-50 dark:bg-red-950/40 border border-[#ea4335] rounded-lg px-3 py-2">
                {error}
              </p>
            )}
            {resetMsg && (
              <p role="status" className="text-sm font-extrabold text-[#34a853] bg-green-50 dark:bg-green-950/40 border border-[#34a853] rounded-lg px-3 py-2">
                {resetMsg}
              </p>
            )}
            {!resetDone && (
              <button
                type="submit"
                disabled={loading}
                className="paper-btn w-full bg-[#34A853] text-white py-2.5 font-extrabold"
              >
                {lang === 'ar' ? 'حفظ الباسورد والدخول للموقع' : 'Save Password & Enter Portal'}
              </button>
            )}
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
          <div className="relative">
            <input
              id="login-user"
              type="text"
              required
              dir="ltr"
              placeholder=" "
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="peer w-full border-2 border-[var(--ink)] rounded-xl px-3.5 pt-4 pb-2 bg-[var(--paper-sm)] font-semibold focus:outline-none"
            />
            <label
              htmlFor="login-user"
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 px-1.5 text-sm font-extrabold text-[var(--mute)] bg-transparent peer-focus:bg-[var(--paper-sm)] peer-[:not(:placeholder-shown)]:bg-[var(--paper-sm)] transition-all duration-150 peer-focus:top-0 peer-focus:text-xs peer-focus:text-[#4285F4] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs"
            >
              {t('usernameOrEmail')}
            </label>
          </div>

          <div className="relative">
            <input
              id="login-pass"
              type={showPassword ? 'text' : 'password'}
              required
              dir="ltr"
              placeholder=" "
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="peer w-full border-2 border-[var(--ink)] rounded-xl px-3.5 pt-4 pb-2 pe-11 bg-[var(--paper-sm)] font-semibold focus:outline-none"
            />
            <label
              htmlFor="login-pass"
              className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 px-1.5 text-sm font-extrabold text-[var(--mute)] bg-transparent peer-focus:bg-[var(--paper-sm)] peer-[:not(:placeholder-shown)]:bg-[var(--paper-sm)] transition-all duration-150 peer-focus:top-0 peer-focus:text-xs peer-focus:text-[#4285F4] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:text-xs"
            >
              {t('password')}
            </label>
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={
                showPassword
                  ? lang === 'ar'
                    ? 'إخفاء كلمة المرور'
                    : 'Hide password'
                  : lang === 'ar'
                  ? 'إظهار كلمة المرور'
                  : 'Show password'
              }
              className="absolute inset-y-0 end-2.5 flex items-center text-[var(--mute)] hover:text-[var(--ink)]"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleForgotPassword}
              className="text-xs font-extrabold text-[#4285F4] hover:underline"
            >
              {lang === 'ar' ? 'نسيت الباسورد / تعيين باسورد جديد؟' : 'Forgot / Set Password?'}
            </button>
          </div>

          {error && (
            <p role="alert" className="text-sm font-extrabold text-[#ea4335] bg-red-50 dark:bg-red-950/40 border border-[#ea4335] rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          {resetMsg && (
            <p role="status" className="text-sm font-extrabold text-[#34a853] bg-green-50 dark:bg-green-950/40 border border-[#34a853] rounded-lg px-3 py-2">
              {resetMsg}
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
        )}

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
