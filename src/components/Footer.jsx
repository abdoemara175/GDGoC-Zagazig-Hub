import { ExternalLink } from 'lucide-react';
import { CHAPTER_INFO } from '../config/guestData';
import { useLanguage } from '../context/LanguageContext';

export default function Footer({ extraBottomPad = false }) {
  const { lang } = useLanguage();
  const info = CHAPTER_INFO[lang] || CHAPTER_INFO.en;

  return (
    <footer className="mt-10 border-t-2 border-[var(--ink)] bg-[var(--paper-card)] w-full">
      <div className={`max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 ${extraBottomPad ? 'pb-20 sm:pb-16' : 'pb-6 sm:pb-8'}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          <div className="md:col-span-2 space-y-2.5 text-center sm:text-start">
            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <img
                src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
                alt="GDG On Campus Zagazig"
                className="w-10 h-10 rounded-full object-cover border-2 border-[var(--ink)] shrink-0"
              />
              <div>
                <div className="font-display text-base leading-tight">{info.title}</div>
                <div className="text-[11px] font-bold text-[var(--mute)]">{info.tagline}</div>
              </div>
            </div>
            <p className="text-xs font-semibold leading-relaxed text-[var(--mute)] max-w-2xl mx-auto sm:mx-0">
              {info.about}
            </p>
          </div>

          <div className="space-y-2.5 text-center md:text-start">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--mute)]">
              {lang === 'ar' ? 'تواصل معنا' : 'Connect With Us'}
            </div>
            <div className="flex flex-wrap justify-center md:justify-start gap-2">
              {Object.entries(CHAPTER_INFO.social).map(([name, url]) => (
                <a
                  key={name}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="paper-btn bg-[var(--paper-sm)] px-3 py-1.5 text-xs capitalize inline-flex items-center gap-1"
                >
                  {name} <ExternalLink className="w-3 h-3 rtl:-scale-x-100" />
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--ink)]/15 mt-5 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-bold text-[var(--mute)] text-center">
          <span>© {new Date().getFullYear()} GDG On Campus Zagazig · Season 5</span>
          <span>{lang === 'ar' ? 'جامعة الزقازيق · مجتمع مطوري جوجل' : 'Zagazig University · Google Developer Groups'}</span>
        </div>
      </div>
    </footer>
  );
}
