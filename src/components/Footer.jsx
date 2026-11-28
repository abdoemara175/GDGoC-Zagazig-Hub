import { ExternalLink } from 'lucide-react';
import { CHAPTER_INFO } from '../config/guestData';
import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { lang } = useLanguage();
  const info = CHAPTER_INFO[lang] || CHAPTER_INFO.en;

  return (
    <footer className="mt-10 border-t-2 border-[var(--ink)] bg-[var(--paper-card)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid md:grid-cols-3 gap-6 items-start">
        <div className="md:col-span-2 space-y-2">
          <div className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}media/GDG On Campus Zagazig.jpg`}
              alt="GDG On Campus Zagazig"
              className="w-9 h-9 rounded-full object-cover border-2 border-[var(--ink)]"
            />
            <div>
              <div className="font-display text-base leading-tight">{info.title}</div>
              <div className="text-[11px] font-bold text-[var(--mute)]">{info.tagline}</div>
            </div>
          </div>
          <p className="text-xs font-semibold leading-relaxed text-[var(--mute)] max-w-2xl">
            {info.about}
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--mute)]">
            {lang === 'ar' ? 'تواصل معنا' : 'Connect With Us'}
          </div>
          <div className="flex flex-wrap gap-2">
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
          <p className="text-[11px] font-bold text-[var(--mute)] pt-1">
            © {new Date().getFullYear()} GDG On Campus Zagazig · Season 5
          </p>
        </div>
      </div>
    </footer>
  );
}
