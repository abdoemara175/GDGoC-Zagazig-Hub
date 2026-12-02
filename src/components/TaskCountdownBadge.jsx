import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { formatCountdown, getTaskCountdown } from '../utils/countdown';

export default function TaskCountdownBadge({ deadline }) {
  const { lang } = useLanguage();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!deadline) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [deadline]);

  const info = getTaskCountdown(deadline, nowMs);
  if (!info.hasDeadline) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-extrabold border border-[var(--ink)] ${
        info.expired
          ? 'bg-red-100 text-[#EA4335] dark:bg-red-950/40'
          : 'bg-amber-100 text-[#231f2e] dark:bg-amber-900/40 dark:text-amber-200'
      }`}
    >
      <Timer className="w-3 h-3" />
      {info.expired
        ? lang === 'ar'
          ? 'انتهى الموعد'
          : 'Deadline Passed'
        : `${lang === 'ar' ? 'باقي' : 'Left'} ${formatCountdown(info.remainingMs)}`}
    </span>
  );
}
