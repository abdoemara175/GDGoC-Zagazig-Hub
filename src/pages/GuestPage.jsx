import { ArrowLeft, ExternalLink, Users, Award } from 'lucide-react';
import { TRACKS } from '../config/tracks';
import { CHAPTER_INFO, HIGH_BOARD_LIST, TRACK_LEADS_LIST, TRACK_BRIEFS } from '../config/guestData';
import { useLanguage } from '../context/LanguageContext';

export default function GuestPage({ onBackToLogin }) {
  const { lang, t, toggleLang, theme, toggleTheme } = useLanguage();
  const info = CHAPTER_INFO[lang] || CHAPTER_INFO.en;

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Top Bar */}
      <header className="paper-card px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
            alt="GDG On Campus Zagazig"
            className="w-12 h-12 rounded-full object-cover border-2 border-[var(--ink)]"
          />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-xl sm:text-2xl leading-none">{info.title}</h1>
              <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#FBBC04] text-[#231f2e] border border-[#231f2e]">
                {t('guestBadge')}
              </span>
            </div>
            <p className="text-xs font-bold text-[var(--mute)] mt-1">{info.tagline}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleLang} className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs">
            {t('langSwitch')}
          </button>
          <button type="button" onClick={toggleTheme} className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs">
            {theme === 'light' ? t('themeDark') : t('themeLight')}
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className="paper-btn bg-[#4285F4] text-white px-4 py-1.5 text-xs flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            {t('backToLogin')}
          </button>
        </div>
      </header>

      {/* Who We Are */}
      <section className="paper-card p-6 border-s-8 border-s-[#4285F4] space-y-3">
        <h2 className="font-display text-2xl">{t('aboutChapter')}</h2>
        <p className="text-sm sm:text-base font-semibold leading-relaxed text-[var(--mute)]">{info.about}</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {Object.entries(CHAPTER_INFO.social).map(([name, url]) => (
            <a
              key={name}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs capitalize inline-flex items-center gap-1"
            >
              {name} <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </section>

      {/* High Board & Track Leads */}
      <div className="grid md:grid-cols-2 gap-5">
        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 text-[#4285F4]">
            <Award className="w-5 h-5" /> {t('highBoardTitle')}
          </h3>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {HIGH_BOARD_LIST.map((m) => (
              <div key={m.name} className="paper-card-sm p-3">
                <div className="font-extrabold text-sm">{m.name}</div>
                <div className="text-xs font-bold text-[var(--mute)]">{m.role}</div>
              </div>
            ))}
          </div>
        </section>

        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 text-[#34A853]">
            <Users className="w-5 h-5" /> {t('boardLeadsTitle')}
          </h3>
          <div className="space-y-2 max-h-72 overflow-y-auto pe-1">
            {TRACK_LEADS_LIST.map((row) => (
              <div key={row.track} className="paper-card-sm px-3 py-2 flex items-center justify-between gap-2">
                <span className="font-extrabold text-xs px-2 py-0.5 rounded-full bg-[var(--paper)] border border-[var(--ink)]">
                  {row.track}
                </span>
                <span className="text-xs font-bold text-end">{row.leads}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* All 18 Tracks & Committees */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl">{t('allTracks')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TRACKS.map((tr) => (
            <div key={tr.id} className="paper-card p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={`${import.meta.env.BASE_URL}${tr.image}`}
                  alt={tr.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[var(--ink)]"
                />
                <div>
                  <h3 className="font-display text-lg flex items-center gap-2 text-[var(--ink)]">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                    {tr.name}
                  </h3>
                  <span className="text-[11px] font-bold text-[var(--mute)] uppercase">{tr.category}</span>
                </div>
              </div>
              <p className="text-xs font-semibold leading-relaxed text-[var(--mute)]">
                {TRACK_BRIEFS[tr.id]?.[lang] || TRACK_BRIEFS[tr.id]?.en || ''}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
