import { CheckSquare, Square, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACK_MAP } from '../config/tracks';

export default function ApprovalPanel({ currentUser, users = [], onToggleActive }) {
  const { lang, t } = useLanguage();

  const list = users.filter((u) => {
    if (u.id === currentUser.id) return false;
    if (u.title === 'Chapter Lead') return false; // Protected
    if (currentUser.role === 'high_board') return true;
    return u.role === 'core_team' || u.role === 'member';
  });

  if (list.length === 0) return null;

  return (
    <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#34A853]">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-xl flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#34A853]" />
          {lang === 'ar' ? 'مراجعة وتفعيل الحسابات (Checkboxes)' : 'Account Approvals (Checkboxes)'}
        </h3>
        <span className="text-xs font-extrabold text-[var(--mute)]">
          {list.filter((u) => u.active).length} / {list.length}{' '}
          {lang === 'ar' ? 'مُفعّل' : 'Active'}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto overflow-x-hidden pe-1">
        {list.map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => onToggleActive(u.id, !u.active)}
            className={`paper-card-sm min-w-0 w-full p-3 flex items-center justify-between gap-2 text-start transition ${
              u.active ? 'bg-green-50 dark:bg-green-950/25' : 'opacity-80'
            }`}
          >
            <div className="min-w-0">
              <div className="font-extrabold text-sm truncate">{u.name}</div>
              <div className="text-[11px] font-bold text-[var(--mute)] truncate">
                {u.role === 'high_board'
                  ? u.title || t('role_high_board')
                  : `${(u.trackIds || [])
                      .slice(0, 2)
                      .map((tid) => TRACK_MAP[tid]?.name || tid)
                      .join(', ')} (${t(`role_${u.role}`)})`}
              </div>
            </div>
            {u.active ? (
              <CheckSquare className="w-5 h-5 text-[#34A853] shrink-0" />
            ) : (
              <Square className="w-5 h-5 text-[var(--mute)] shrink-0" />
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
