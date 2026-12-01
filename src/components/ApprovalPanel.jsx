import { useState } from 'react';
import { CheckSquare, Square, ShieldCheck, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACKS, TRACK_MAP } from '../config/tracks';

export default function ApprovalPanel({ currentUser, users = [], onToggleActive }) {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [trackFilter, setTrackFilter] = useState('all');

  const baseList = users.filter((u) => {
    if (u.id === currentUser.id) return false;
    if (u.title === 'Chapter Lead') return false; // Protected
    if (currentUser.role === 'high_board') return true;
    return u.role === 'core_team' || u.role === 'member';
  });

  if (baseList.length === 0) return null;

  const q = search.trim().toLowerCase();
  const list = baseList.filter((u) => {
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (trackFilter !== 'all' && !(u.trackIds || []).includes(trackFilter)) return false;
    if (q) {
      const hay = `${u.name || ''} ${u.email || ''} ${u.title || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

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

      {/* Search & Filters */}
      <div className="grid sm:grid-cols-3 gap-2">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--mute)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث بالاسم أو الإيميل...' : 'Search by name or email...'}
            className="w-full border border-[var(--ink)] rounded-lg ps-8 pe-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
        >
          <option value="all">{lang === 'ar' ? 'كل الأدوار' : 'All Roles'}</option>
          {currentUser.role === 'high_board' && (
            <>
              <option value="high_board">{t('role_high_board')}</option>
              <option value="lead">{t('role_lead')}</option>
              <option value="co_lead">{t('role_co_lead')}</option>
            </>
          )}
          <option value="core_team">{t('role_core_team')}</option>
          <option value="member">{t('role_member')}</option>
        </select>
        <select
          value={trackFilter}
          onChange={(e) => setTrackFilter(e.target.value)}
          className="border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
        >
          <option value="all">{lang === 'ar' ? 'كل التراكات' : 'All Tracks'}</option>
          {TRACKS.map((tr) => (
            <option key={tr.id} value={tr.id}>{tr.name}</option>
          ))}
        </select>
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
