import { useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  ShieldCheck,
  Search,
  Send,
  CheckCheck,
  ChevronsRight,
  PowerOff,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACKS, TRACK_MAP } from '../config/tracks';
import {
  getDailyEmailLimit,
  getRemainingEmailQuota,
  consumeEmailQuota,
  getQuotaResetLabel,
} from '../utils/emailQuota';

const ROLE_FILTERS = ['high_board', 'lead', 'co_lead', 'core_team', 'member'];

function SlideToActivateButton({ count, lang, busy, onComplete }) {
  const trackRef = useRef(null);
  const [progress, setProgress] = useState(0); // 0 to 1
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = (clientX) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const thumbSize = 40;
    const usable = Math.max(1, rect.width - thumbSize - 8);
    const raw = (clientX - rect.left - thumbSize / 2 - 4) / usable;
    const clamped = Math.max(0, Math.min(1, raw));
    setProgress(clamped);
    return clamped;
  };

  const handlePointerDown = (e) => {
    if (busy) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging || busy) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = async (e) => {
    if (!dragging || busy) return;
    setDragging(false);
    const finalVal = updateFromClientX(e.clientX);
    if (finalVal >= 0.85) {
      setProgress(1);
      await onComplete();
    }
    setProgress(0);
  };

  return (
    <div
      ref={trackRef}
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label={
        lang === 'ar'
          ? 'اسحب لتفعيل الحسابات وإرسال الإيميل'
          : 'Slide to activate accounts and send email'
      }
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onKeyDown={async (e) => {
        if (e.key === 'Enter' && !busy) {
          setProgress(1);
          await onComplete();
          setProgress(0);
        }
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setDragging(false);
        setProgress(0);
      }}
      className="relative h-12 w-full rounded-full border-2 border-[var(--ink)] bg-[var(--paper)] shadow-[3px_3px_0_var(--ink)] overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing flex items-center justify-center"
    >
      {/* Green fill */}
      <div
        className="absolute inset-y-0 left-0 bg-[#34A853] transition-[width] duration-75"
        style={{ width: `calc(${progress * 100}% + ${progress > 0 ? 24 : 0}px)` }}
      />
      {/* Label */}
      <span
        className={`relative z-10 text-xs sm:text-sm font-extrabold tracking-wide pointer-events-none ${
          progress > 0.45 ? 'text-white' : 'text-[var(--ink)]'
        }`}
      >
        {busy
          ? lang === 'ar'
            ? 'جاري التفعيل والإرسال...'
            : 'Activating & Emailing...'
          : lang === 'ar'
          ? `اسحب لتفعيل وإرسال الإيميل (${count}) ←`
          : `Slide to Activate & Email (${count}) →`}
      </span>
      {/* Draggable Thumb */}
      <div
        className="absolute top-1 z-20 w-9 h-9 rounded-full border-2 border-[var(--ink)] bg-[#34A853] text-white flex items-center justify-center shadow-[2px_2px_0_var(--ink)] pointer-events-none"
        style={{ left: `calc(4px + ${progress} * (100% - 44px))` }}
      >
        <ChevronsRight className="w-4 h-4" />
      </div>
    </div>
  );
}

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
  const [busy, setBusy] = useState(false);
  const [batchMsg, setBatchMsg] = useState('');
  const [remainingQuota, setRemainingQuota] = useState(() => getRemainingEmailQuota());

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

  const handleSlideActivate = async () => {
    if (!checkedIds.length || busy) return;
    setBusy(true);
    setBatchMsg('');
    try {
      const targets = baseList.filter((u) => checkedIds.includes(u.id));
      await Promise.all(checkedIds.map((id) => onToggleActive(id, true)));
      if (onSendBatchEmail) {
        await onSendBatchEmail(targets);
        setRemainingQuota(consumeEmailQuota(targets.length));
      }
      setBatchMsg(
        lang === 'ar'
          ? `تم تفعيل ${targets.length} حساب وإرسال إيميل البوابة بنجاح!`
          : `Activated ${targets.length} account(s) and sent portal email!`
      );
      setCheckedIds([]);
    } catch (err) {
      setBatchMsg(err.message || 'Failed to activate accounts');
    } finally {
      setBusy(false);
    }
  };

  const handleBatchDeactivate = async () => {
    if (!checkedIds.length || busy) return;
    setBusy(true);
    setBatchMsg('');
    try {
      await Promise.all(checkedIds.map((id) => onToggleActive(id, false)));
      setBatchMsg(
        lang === 'ar'
          ? `تم إيقاف ${checkedIds.length} حساب.`
          : `Deactivated ${checkedIds.length} selected account(s).`
      );
      setCheckedIds([]);
    } catch (err) {
      setBatchMsg(err.message || 'Failed to deactivate accounts');
    } finally {
      setBusy(false);
    }
  };

  const handleBatchEmail = async () => {
    if (!onSendBatchEmail || !checkedIds.length || busy) return;
    setBusy(true);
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
      setBusy(false);
    }
  };

  const availableRoles =
    currentUser.role === 'high_board' ? ROLE_FILTERS : ['core_team', 'member'];

  return (
    <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#34A853]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#34A853]" />
          {lang === 'ar' ? 'مراجعة وتفعيل الحسابات' : 'Account Approvals'}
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

      {/* Checkbox-only User Cards (no per-card Active button) */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto overflow-x-hidden pe-1">
        {list.map((u) => {
          const isChecked = checkedIds.includes(u.id);
          return (
            <button
              key={u.id}
              type="button"
              onClick={() => toggleChecked(u.id)}
              aria-pressed={isChecked}
              className={`paper-card-sm min-w-0 w-full p-2.5 flex items-center gap-2.5 text-start transition cursor-pointer ${
                isChecked
                  ? 'ring-2 ring-[#4285F4] bg-blue-50/70 dark:bg-blue-950/30'
                  : u.active
                  ? 'bg-green-50/60 dark:bg-green-950/20'
                  : 'opacity-75'
              }`}
            >
              <span className="shrink-0 p-1 rounded border border-[var(--ink)] bg-[var(--paper)]">
                {isChecked ? (
                  <CheckSquare className="w-4 h-4 text-[#4285F4]" />
                ) : (
                  <Square className="w-4 h-4 text-[var(--mute)]" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
                  <span
                    className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                      u.active ? 'bg-[#34A853]' : 'bg-neutral-400'
                    }`}
                    title={u.active ? 'Active' : 'Inactive'}
                  />
                  <span className="truncate">{u.name}</span>
                </div>
                <div className="text-[11px] font-bold text-[var(--mute)] truncate">
                  {u.role === 'high_board'
                    ? u.title || t('role_high_board')
                    : `${(u.trackIds || [])
                        .slice(0, 2)
                        .map((tid) => TRACK_MAP[tid]?.name || tid)
                        .join(', ')} (${t(`role_${u.role}`)})`}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Bottom Slide-to-Activate Button + Batch Actions */}
      {checkedIds.length > 0 && (
        <div className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2.5">
          <SlideToActivateButton
            count={checkedIds.length}
            lang={lang}
            busy={busy}
            onComplete={handleSlideActivate}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleBatchDeactivate}
              className="paper-btn bg-[var(--paper)] px-3 py-1.5 text-xs inline-flex items-center gap-1 text-[#EA4335]"
            >
              <PowerOff className="w-3.5 h-3.5" />
              {lang === 'ar'
                ? `إيقاف الصلاحية (${checkedIds.length})`
                : `Deactivate / Revoke (${checkedIds.length})`}
            </button>
            {onSendBatchEmail && (
              <span className="text-[10px] font-bold text-[var(--mute)]">
                {lang === 'ar'
                  ? `المتبقي اليوم: ${remainingQuota} / ${getDailyEmailLimit()} رسالة (${getQuotaResetLabel('ar')})`
                  : `Remaining today: ${remainingQuota} / ${getDailyEmailLimit()} emails (${getQuotaResetLabel('en')})`}
              </span>
            )}
          </div>
        </div>
      )}

      {batchMsg && (
        <p className="text-xs font-extrabold text-[#34A853]">{batchMsg}</p>
      )}
    </section>
  );
}
