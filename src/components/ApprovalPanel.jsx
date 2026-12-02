import { useState } from 'react';
import { CheckSquare, Square, ShieldCheck, Search, Send, CheckCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACKS, TRACK_MAP } from '../config/tracks';

const ROLE_FILTERS = ['high_board', 'lead', 'co_lead', 'core_team', 'member'];

export default function ApprovalPanel({
  currentUser,
  users = [],
  onToggleActive,
  onSendBatchEmail,
}) {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [roleFilters, setRoleFilters] = useState([]);
  const [trackFilters, setTrackFilters] = useState([]);
  const [checkedIds, setCheckedIds] = useState([]);
  const [swipeVal, setSwipeVal] = useState(0);
  const [sending, setSending] = useState(false);
  const [batchMsg, setBatchMsg] = useState('');

  const baseList = users.filter((u) => {
    if (u.id === currentUser.id) return false;
    if (u.title === 'Chapter Lead') return false; // Protected
    if (currentUser.role === 'high_board') return true;
    return u.role === 'core_team' || u.role === 'member';
  });

  if (baseList.length === 0) return null;

  const q = search.trim().toLowerCase();
  const list = baseList.filter((u) => {
    if (roleFilters.length > 0 && !roleFilters.includes(u.role)) return false;
    if (trackFilters.length > 0 && !(u.trackIds || []).some((tid) => trackFilters.includes(tid))) {
      return false;
    }
    if (q) {
      const hay = `${u.name || ''} ${u.email || ''} ${u.title || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const toggleRoleFilter = (role) => {
    setRoleFilters((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const toggleTrackFilter = (tid) => {
    setTrackFilters((prev) => (prev.includes(tid) ? prev.filter((t) => t !== tid) : [...prev, tid]));
  };

  const toggleChecked = (id) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllFiltered = () => {
    const ids = list.map((u) => u.id);
    setCheckedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const deselectAllFiltered = () => {
    const filteredSet = new Set(list.map((u) => u.id));
    setCheckedIds((prev) => prev.filter((id) => !filteredSet.has(id)));
  };

  const handleSwipeComplete = async (val) => {
    setSwipeVal(val);
    if (val < 95 || !onSendBatchEmail || sending) return;
    setSending(true);
    setBatchMsg('');
    try {
      const targets = baseList.filter((u) => checkedIds.includes(u.id));
      await onSendBatchEmail(targets);
      setBatchMsg(
        lang === 'ar'
          ? `تم إرسال الإيميل لـ ${targets.length} عضو بنجاح!`
          : `Sent portal email to ${targets.length} selected users!`
      );
      setCheckedIds([]);
    } catch (err) {
      setBatchMsg(err.message || 'Failed to send batch email');
    } finally {
      setSending(false);
      setSwipeVal(0);
    }
  };

  const availableRoles =
    currentUser.role === 'high_board' ? ROLE_FILTERS : ['core_team', 'member'];

  return (
    <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#34A853]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#34A853]" />
          {lang === 'ar' ? 'مراجعة وتفعيل الحسابات (Checkboxes)' : 'Account Approvals (Checkboxes)'}
        </h3>
        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
          {checkedIds.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-[#4285F4] text-white border border-[var(--ink)]">
              {lang === 'ar' ? `محدد: ${checkedIds.length}` : `Checked: ${checkedIds.length}`}
            </span>
          )}
          <span className="text-[var(--mute)]">
            {list.filter((u) => u.active).length} / {list.length}{' '}
            {lang === 'ar' ? 'مُفعّل' : 'Active'}
          </span>
        </div>
      </div>

      {/* Select All / Deselect All + Search */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={selectAllFiltered}
          className="paper-btn bg-[#34A853] text-white px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
        </button>
        <button
          type="button"
          onClick={deselectAllFiltered}
          className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1.5 text-xs"
        >
          {lang === 'ar' ? 'إلغاء التحديد' : 'Deselect All'}
        </button>
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-[var(--mute)] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === 'ar' ? 'بحث بالاسم أو الإيميل...' : 'Search by name or email...'}
            className="w-full border border-[var(--ink)] rounded-lg ps-8 pe-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
          />
        </div>
      </div>

      {/* Multi-Select Role & Track Filters */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-[var(--mute)] me-1">
            {lang === 'ar' ? 'الأدوار:' : 'Roles:'}
          </span>
          {availableRoles.map((r) => {
            const active = roleFilters.includes(r);
            return (
              <button
                key={r}
                type="button"
                onClick={() => toggleRoleFilter(r)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border border-[var(--ink)] ${
                  active ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper)] text-[var(--ink)]'
                }`}
              >
                {t(`role_${r}`)}
              </button>
            );
          })}
          {roleFilters.length > 0 && (
            <button
              type="button"
              onClick={() => setRoleFilters([])}
              className="text-[11px] font-extrabold text-[#EA4335] underline ms-1"
            >
              {lang === 'ar' ? 'مسح' : 'Clear'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold text-[var(--mute)] me-1">
            {lang === 'ar' ? 'التراكات:' : 'Tracks:'}
          </span>
          {TRACKS.map((tr) => {
            const active = trackFilters.includes(tr.id);
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => toggleTrackFilter(tr.id)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-[var(--ink)] ${
                  active ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper)] text-[var(--ink)]'
                }`}
              >
                {tr.name}
              </button>
            );
          })}
          {trackFilters.length > 0 && (
            <button
              type="button"
              onClick={() => setTrackFilters([])}
              className="text-[11px] font-extrabold text-[#EA4335] underline ms-1"
            >
              {lang === 'ar' ? 'مسح' : 'Clear'}
            </button>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto overflow-x-hidden pe-1">
        {list.map((u) => {
          const isChecked = checkedIds.includes(u.id);
          return (
            <div
              key={u.id}
              className={`paper-card-sm min-w-0 w-full p-2.5 flex items-center justify-between gap-2 transition ${
                u.active ? 'bg-green-50 dark:bg-green-950/25' : 'opacity-80'
              }`}
            >
              <button
                type="button"
                onClick={() => toggleChecked(u.id)}
                aria-label={`Select ${u.name}`}
                className="shrink-0 p-1 rounded border border-[var(--ink)] bg-[var(--paper)]"
              >
                {isChecked ? (
                  <CheckSquare className="w-4 h-4 text-[#4285F4]" />
                ) : (
                  <Square className="w-4 h-4 text-[var(--mute)]" />
                )}
              </button>
              <div className="min-w-0 flex-1 text-start">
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
              <button
                type="button"
                onClick={() => onToggleActive(u.id, !u.active)}
                title={u.active ? 'Deactivate' : 'Activate'}
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-[var(--ink)] shrink-0 ${
                  u.active ? 'bg-[#34A853] text-white' : 'bg-[var(--paper)] text-[var(--mute)]'
                }`}
              >
                {u.active ? (lang === 'ar' ? 'مُفعّل' : 'Active') : (lang === 'ar' ? 'موقوف' : 'Off')}
              </button>
            </div>
          );
        })}
      </div>

      {/* Swipe to Send Email to Checked Users */}
      {onSendBatchEmail && checkedIds.length > 0 && (
        <div className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span className="flex items-center gap-1.5 text-[#4285F4]">
              <Send className="w-3.5 h-3.5" />
              {lang === 'ar'
                ? `اسحب لليمين لإرسال إيميل البوابة لـ ${checkedIds.length} حساب`
                : `Swipe right to email ${checkedIds.length} selected account(s)`}
            </span>
            <span className="text-[10px] text-[var(--mute)]">
              {lang === 'ar' ? 'حد Gmail اليومي: 100 رسالة/يوم' : 'Gmail daily limit: 100 emails/day'}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={swipeVal}
            disabled={sending}
            onChange={(e) => handleSwipeComplete(Number(e.target.value))}
            onMouseUp={() => { if (swipeVal < 95) setSwipeVal(0); }}
            onTouchEnd={() => { if (swipeVal < 95) setSwipeVal(0); }}
            className="w-full accent-[#34A853] cursor-pointer"
          />
        </div>
      )}

      {batchMsg && (
        <p className="text-xs font-extrabold text-[#34A853]">{batchMsg}</p>
      )}
    </section>
  );
}
