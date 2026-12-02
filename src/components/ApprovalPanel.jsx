import { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  Square,
  ShieldCheck,
  Search,
  CheckCheck,
  ChevronsRight,
  PowerOff,
  UserCheck,
  UserX,
  Clock,
  CheckCircle2,
  RotateCcw,
  Eye,
  X,
  Copy,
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

function SlideToActivateButton({ count, lang, busy, labelBusy, labelIdle, onComplete }) {
  const trackRef = useRef(null);
  const completedRef = useRef(false);
  const [progress, setProgress] = useState(0);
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

  const triggerComplete = async () => {
    if (completedRef.current || busy) return;
    completedRef.current = true;
    setDragging(false);
    setProgress(1);
    try {
      await onComplete();
    } finally {
      setProgress(0);
      completedRef.current = false;
    }
  };

  const handlePointerDown = (e) => {
    if (busy) return;
    completedRef.current = false;
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {}
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e) => {
    if (!dragging || busy || completedRef.current) return;
    const val = updateFromClientX(e.clientX);
    if (val >= 0.88) {
      triggerComplete();
    }
  };

  const handlePointerUp = async (e) => {
    if (!dragging || busy || completedRef.current) return;
    setDragging(false);
    const finalVal = updateFromClientX(e.clientX);
    if (finalVal >= 0.72) {
      await triggerComplete();
    } else {
      setProgress(0);
    }
  };

  return (
    <div
      ref={trackRef}
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label={labelIdle || (lang === 'ar' ? `اسحب لتفعيل وإرسال الإيميل (${count})` : `Slide to Activate & Email (${count})`)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onKeyDown={async (e) => {
        if (e.key === 'Enter' && !busy) {
          await triggerComplete();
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
      <div
        className="absolute inset-y-0 left-0 bg-[#34A853] transition-[width] duration-75"
        style={{ width: `calc(${progress * 100}% + ${progress > 0 ? 24 : 0}px)` }}
      />
      <span
        className={`relative z-10 text-xs sm:text-sm font-extrabold tracking-wide pointer-events-none ${
          progress > 0.45 ? 'text-white' : 'text-[var(--ink)]'
        }`}
      >
        {busy ? labelBusy : labelIdle}
      </span>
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
  onBatchToggleActive,
  onSendBatchEmail,
}) {
  const { lang, t } = useLanguage();
  const [subTab, setSubTab] = useState('pending'); // 'pending' | 'active' | 'fired'
  const [search, setSearch] = useState('');
  const [roleFilters, setRoleFilters] = useState([]);
  const [trackFilters, setTrackFilters] = useState([]);
  const [checkedIds, setCheckedIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [confirmBanner, setConfirmBanner] = useState('');
  const [remainingQuota, setRemainingQuota] = useState(() => getRemainingEmailQuota());
  const [inspectedUser, setInspectedUser] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (!inspectedUser) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setInspectedUser(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inspectedUser]);

  const baseList = users.filter((u) => {
    if (u.id === currentUser.id) return false;
    if (u.title === 'Chapter Lead') return false; // Protected
    if (currentUser.role === 'high_board') return true;
    return u.role === 'core_team' || u.role === 'member';
  });

  if (baseList.length === 0) return null;

  const q = search.trim().toLowerCase();
  const filteredList = baseList.filter((u) => {
    if (roleFilters.length > 0 && !roleFilters.includes(u.role)) return false;
    if (trackFilters.length > 0 && !(u.trackIds || []).some((tid) => trackFilters.includes(tid))) {
      return false;
    }
    if (q) {
      const hay = `${u.name || ''} ${u.email || ''} ${u.title || ''} ${u.phone || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingList = filteredList.filter((u) => !u.active && !u.fired);
  const activeList = filteredList.filter((u) => u.active);
  const firedList = filteredList.filter((u) => !u.active && u.fired);

  const visibleList =
    subTab === 'pending' ? pendingList : subTab === 'active' ? activeList : firedList;

  const switchSubTab = (next) => {
    setSubTab(next);
    setCheckedIds([]);
  };

  const toggleRoleFilter = (role) => {
    setRoleFilters((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const toggleTrackFilter = (tid) => {
    setTrackFilters((prev) => (prev.includes(tid) ? prev.filter((t) => t !== tid) : [...prev, tid]));
  };

  const toggleChecked = (id) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllVisible = () => {
    const ids = visibleList.map((u) => u.id);
    setCheckedIds((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const deselectAllVisible = () => {
    const visibleSet = new Set(visibleList.map((u) => u.id));
    setCheckedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
  };

  const runBatchStatus = async (ids, active, fired) => {
    if (onBatchToggleActive) {
      await onBatchToggleActive(ids, active, fired);
    } else {
      await Promise.allSettled(ids.map((id) => onToggleActive(id, active, fired)));
    }
  };

  const handleSlideActivateAndEmail = async () => {
    if (!checkedIds.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    setProgressText(lang === 'ar' ? 'جاري التفعيل والإرسال...' : 'Activating & Emailing...');
    try {
      const targets = baseList.filter((u) => checkedIds.includes(u.id));
      await runBatchStatus(checkedIds, true, false);
      let sentCount = 0;
      if (onSendBatchEmail) {
        sentCount =
          (await onSendBatchEmail(targets, (delta, totalDone, total) => {
            if (delta > 0) setRemainingQuota(consumeEmailQuota(delta));
            setProgressText(
              lang === 'ar'
                ? `جاري إرسال الإيميلات (${totalDone} / ${total})...`
                : `Sending emails (${totalDone} / ${total})...`
            );
          })) ?? targets.length;
      }
      setConfirmBanner(
        lang === 'ar'
          ? `تم التأكيد: تفعيل ${targets.length} حساب وإرسال ${sentCount} إيميل بنجاح! الحسابات موجودة الآن في تبويب Active.`
          : `Confirmed: Activated ${targets.length} account(s) & sent ${sentCount} email(s)! Accounts are in Active tab.`
      );
      setCheckedIds([]);
    } catch (err) {
      setConfirmBanner(err.message || 'Failed to activate accounts');
    } finally {
      setBusy(false);
      setProgressText('');
    }
  };

  const handleBatchFire = async () => {
    if (!checkedIds.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = checkedIds.length;
      await runBatchStatus(checkedIds, false, true);
      setConfirmBanner(
        lang === 'ar'
          ? `تم إيقاف / سحب صلاحية ${count} حساب ونقلهم لتبويب Fired / Deactivated.`
          : `Deactivated / Fired ${count} account(s) and moved to Fired tab.`
      );
      setCheckedIds([]);
    } finally {
      setBusy(false);
    }
  };

  const handleBatchReactivate = async () => {
    if (!checkedIds.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = checkedIds.length;
      await runBatchStatus(checkedIds, true, false);
      setConfirmBanner(
        lang === 'ar'
          ? `تمت إعادة تفعيل ${count} حساب ونقلهم لتبويب Active.`
          : `Re-activated ${count} account(s) and moved to Active tab.`
      );
      setCheckedIds([]);
    } finally {
      setBusy(false);
    }
  };

  const availableRoles =
    currentUser.role === 'high_board' ? ROLE_FILTERS : ['core_team', 'member'];

  return (
    <section className="paper-card p-5 space-y-4 border-s-8 border-s-[#34A853]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-xl flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#34A853]" />
          {lang === 'ar' ? 'مراجعة وتفعيل الحسابات' : 'Account Approvals'}
        </h3>
        {checkedIds.length > 0 && (
          <span className="px-2.5 py-0.5 rounded-full bg-[#4285F4] text-white border border-[var(--ink)] text-xs font-extrabold">
            {lang === 'ar' ? `محدد: ${checkedIds.length}` : `Checked: ${checkedIds.length}`}
          </span>
        )}
      </div>

      {/* 3 Status Tabs: Pending / Active / Fired */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => switchSubTab('pending')}
          className={`paper-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ${
            subTab === 'pending' ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper-sm)]'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          {lang === 'ar' ? `بانتظار التفعيل (${pendingList.length})` : `Pending (${pendingList.length})`}
        </button>
        <button
          type="button"
          onClick={() => switchSubTab('active')}
          className={`paper-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ${
            subTab === 'active' ? 'bg-[#34A853] text-white' : 'bg-[var(--paper-sm)]'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          {lang === 'ar' ? `النشطين / Active (${activeList.length})` : `Active (${activeList.length})`}
        </button>
        <button
          type="button"
          onClick={() => switchSubTab('fired')}
          className={`paper-btn px-3 py-1.5 text-xs inline-flex items-center gap-1.5 ${
            subTab === 'fired' ? 'bg-[#EA4335] text-white' : 'bg-[var(--paper-sm)]'
          }`}
        >
          <UserX className="w-3.5 h-3.5" />
          {lang === 'ar' ? `الموقوفين / Fired (${firedList.length})` : `Fired / Deactivated (${firedList.length})`}
        </button>
      </div>

      {/* Select All / Deselect All + Search */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={selectAllVisible}
          className="paper-btn bg-[#34A853] text-white px-2.5 py-1.5 text-xs inline-flex items-center gap-1"
        >
          <CheckCheck className="w-3.5 h-3.5" />
          {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
        </button>
        <button
          type="button"
          onClick={deselectAllVisible}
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
            placeholder={lang === 'ar' ? 'بحث بالاسم أو الإيميل أو التليفون...' : 'Search by name, email, or phone...'}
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

      {/* Visible Tab Users Grid */}
      {visibleList.length === 0 ? (
        <p className="text-xs font-bold text-[var(--mute)] py-3">
          {subTab === 'pending'
            ? lang === 'ar'
              ? 'لا توجد حسابات بانتظار التفعيل.'
              : 'No pending accounts.'
            : subTab === 'active'
            ? lang === 'ar'
              ? 'لا توجد حسابات نشطة بعد.'
              : 'No active accounts yet.'
            : lang === 'ar'
            ? 'لا توجد حسابات موقوفة (Fired).'
            : 'No fired / deactivated accounts.'}
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-72 overflow-y-auto overflow-x-hidden pe-1">
          {visibleList.map((u) => {
            const isChecked = checkedIds.includes(u.id);
            return (
              <div
                key={u.id}
                className={`paper-card-sm min-w-0 w-full p-2.5 flex items-center gap-2 transition ${
                  isChecked
                    ? 'ring-2 ring-[#4285F4] bg-blue-50/70 dark:bg-blue-950/30'
                    : subTab === 'active'
                    ? 'bg-green-50/60 dark:bg-green-950/20'
                    : subTab === 'fired'
                    ? 'bg-red-50/60 dark:bg-red-950/20'
                    : 'bg-[var(--paper-sm)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleChecked(u.id)}
                  aria-label={`Select ${u.name}`}
                  aria-pressed={isChecked}
                  className="shrink-0 p-1 rounded border border-[var(--ink)] bg-[var(--paper)] cursor-pointer"
                >
                  {isChecked ? (
                    <CheckSquare className="w-4 h-4 text-[#4285F4]" />
                  ) : (
                    <Square className="w-4 h-4 text-[var(--mute)]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCopiedEmail(false);
                    setInspectedUser(u);
                  }}
                  className="min-w-0 flex-1 text-start cursor-pointer hover:opacity-80"
                  title={lang === 'ar' ? 'عرض تفاصيل الحساب' : 'View account details'}
                >
                  <div className="font-extrabold text-sm truncate flex items-center gap-1.5">
                    <span
                      className={`inline-block w-2 h-2 rounded-full shrink-0 ${
                        subTab === 'active'
                          ? 'bg-[#34A853]'
                          : subTab === 'fired'
                          ? 'bg-[#EA4335]'
                          : 'bg-amber-500'
                      }`}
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
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCopiedEmail(false);
                    setInspectedUser(u);
                  }}
                  aria-label={`Details for ${u.name}`}
                  className="shrink-0 p-1.5 rounded-lg border border-[var(--ink)] bg-[var(--paper)] text-[var(--ink)] hover:bg-[#FBBC04]"
                >
                  <Eye className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Action Bar per Tab */}
      {checkedIds.length > 0 && subTab === 'pending' && (
        <div className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2">
          <SlideToActivateButton
            count={checkedIds.length}
            lang={lang}
            busy={busy}
            labelBusy={progressText || (lang === 'ar' ? 'جاري التفعيل والإرسال...' : 'Activating & Emailing...')}
            labelIdle={
              lang === 'ar'
                ? `اسحب لتفعيل وإرسال الإيميل (${checkedIds.length}) →`
                : `Slide to Activate & Email (${checkedIds.length}) →`
            }
            onComplete={handleSlideActivateAndEmail}
          />
          {onSendBatchEmail && (
            <div className="text-[10px] font-bold text-[var(--mute)] text-end">
              {lang === 'ar'
                ? `المتبقي اليوم: ${remainingQuota} / ${getDailyEmailLimit()} رسالة (${getQuotaResetLabel('ar')})`
                : `Remaining today: ${remainingQuota} / ${getDailyEmailLimit()} emails (${getQuotaResetLabel('en')})`}
            </div>
          )}
        </div>
      )}

      {checkedIds.length > 0 && subTab === 'active' && (
        <div className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2.5">
          {onSendBatchEmail && (
            <>
              <SlideToActivateButton
                count={checkedIds.length}
                lang={lang}
                busy={busy}
                labelBusy={progressText || (lang === 'ar' ? 'جاري إرسال الإيميلات...' : 'Sending Portal Emails...')}
                labelIdle={
                  lang === 'ar'
                    ? `اسحب لإرسال إيميل البوابة (${checkedIds.length}) →`
                    : `Slide to Send Portal Email (${checkedIds.length}) →`
                }
                onComplete={handleSlideActivateAndEmail}
              />
              <div className="text-[10px] font-bold text-[var(--mute)] text-end">
                {lang === 'ar'
                  ? `المتبقي اليوم: ${remainingQuota} / ${getDailyEmailLimit()} رسالة (${getQuotaResetLabel('ar')})`
                  : `Remaining today: ${remainingQuota} / ${getDailyEmailLimit()} emails (${getQuotaResetLabel('en')})`}
              </div>
            </>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={handleBatchFire}
            className="paper-btn bg-[#EA4335] text-white px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <PowerOff className="w-3.5 h-3.5" />
            {lang === 'ar'
              ? `إيقاف / Fire المحدد (${checkedIds.length})`
              : `Deactivate / Fire Selected (${checkedIds.length})`}
          </button>
        </div>
      )}

      {checkedIds.length > 0 && subTab === 'fired' && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)]">
          <button
            type="button"
            disabled={busy}
            onClick={handleBatchReactivate}
            className="paper-btn bg-[#34A853] text-white px-4 py-2 text-xs inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'ar'
              ? `إعادة تفعيل المحدد (${checkedIds.length})`
              : `Re-Activate Selected (${checkedIds.length})`}
          </button>
        </div>
      )}

      {/* Prominent Confirmation Banner */}
      {confirmBanner && (
        <div
          role="status"
          className="paper-card-sm p-3 flex items-center gap-2 text-xs font-extrabold border-[#34A853]"
          style={{ backgroundColor: '#dcfce7', color: '#166534' }}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16a34a]" />
          <span>{confirmBanner}</span>
        </div>
      )}

      {/* User Account Details Modal */}
      {inspectedUser && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setInspectedUser(null)}
        >
          <div
            className="paper-card w-full max-w-md p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-dashed border-[var(--ink)]/20 pb-2">
              <h4 className="font-display text-lg">
                {lang === 'ar' ? 'تفاصيل الحساب' : 'Account Details'}
              </h4>
              <button
                type="button"
                onClick={() => setInspectedUser(null)}
                aria-label="Close"
                className="paper-btn bg-[var(--paper-sm)] p-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs font-bold">
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'الاسم:' : 'Name:'} </span>
                <span className="font-extrabold text-sm">{inspectedUser.name}</span>
              </div>
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'اسم المستخدم:' : 'Username:'} </span>
                <span dir="ltr">{inspectedUser.username || '—'}</span>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'الإيميل:' : 'Email:'}</span>
                <span dir="ltr" className="font-extrabold">{inspectedUser.email || '—'}</span>
                {inspectedUser.email && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(inspectedUser.email).catch(() => {});
                      setCopiedEmail(true);
                    }}
                    className="paper-btn bg-[var(--paper-sm)] px-2 py-0.5 text-[10px] inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedEmail ? (lang === 'ar' ? 'تم النسخ' : 'Copied') : (lang === 'ar' ? 'نسخ' : 'Copy')}
                  </button>
                )}
              </div>
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'رقم التليفون:' : 'Phone:'} </span>
                <span dir="ltr">{inspectedUser.phone || '—'}</span>
              </div>
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'المنصب / الدور:' : 'Position / Role:'} </span>
                <span>{inspectedUser.title || t(`role_${inspectedUser.role}`)}</span>
              </div>
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'التراك / اللجنة:' : 'Track / Committee:'} </span>
                <span>
                  {(inspectedUser.trackIds || [])
                    .map((tid) => TRACK_MAP[tid]?.name || tid)
                    .join(', ') || '—'}
                </span>
              </div>
              <div>
                <span className="text-[var(--mute)]">{lang === 'ar' ? 'الحالة:' : 'Status:'} </span>
                <span
                  className={`inline-block px-2 py-0.5 rounded-full border border-[var(--ink)] text-[10px] font-extrabold ${
                    inspectedUser.active
                      ? 'bg-[#34A853] text-white'
                      : inspectedUser.fired
                      ? 'bg-[#EA4335] text-white'
                      : 'bg-[#FBBC04] text-[#231f2e]'
                  }`}
                >
                  {inspectedUser.active ? 'Active' : inspectedUser.fired ? 'Fired / Deactivated' : 'Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
