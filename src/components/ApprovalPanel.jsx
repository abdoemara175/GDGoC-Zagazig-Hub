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
    if (val >= 0.85) {
      triggerComplete();
    }
  };

  const handlePointerUp = async (e) => {
    if (!dragging || busy || completedRef.current) return;
    setDragging(false);
    const finalVal = updateFromClientX(e.clientX);
    if (finalVal >= 0.65) {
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
      aria-label={labelIdle || `Slide to Activate & Email (${count})`}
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
  joinRequests = [],
  onReviewJoinRequest,
  onToggleActive,
  onBatchToggleActive,
  onSyncPhones,
  onSendBatchEmail,
}) {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [roleFilters, setRoleFilters] = useState([]);
  const [trackFilters, setTrackFilters] = useState([]);
  const [approvalChecked, setApprovalChecked] = useState([]);
  const [activeChecked, setActiveChecked] = useState([]);
  const [firedChecked, setFiredChecked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [confirmBanner, setConfirmBanner] = useState('');
  const [remainingQuota, setRemainingQuota] = useState(() => getRemainingEmailQuota());
  const [inspectedUser, setInspectedUser] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showPhoneSync, setShowPhoneSync] = useState(false);
  const [phoneCsvText, setPhoneCsvText] = useState('');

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

  const missingPhoneCount = baseList.filter((u) => !u.phone).length;

  const q = search.trim().toLowerCase();
  const filteredUsers = baseList.filter((u) => {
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

  // 1. Pending = Guest Join Requests ONLY
  const pendingGuests = (joinRequests || []).filter((jr) => jr.status === 'pending');

  // 2. Approval = Sheet Roster not fired & not emailed yet (excluding High Board)
  const approvalList = filteredUsers.filter(
    (u) => !u.fired && !u.emailSent && u.role !== 'high_board'
  );

  // 3. Active = Emailed & Active accounts (includes High Board immediately)
  const activeList = filteredUsers.filter(
    (u) => u.active && !u.fired && (u.emailSent || u.role === 'high_board')
  );

  // 4. Fired / Deactivated
  const firedList = filteredUsers.filter((u) => !u.active && u.fired);

  const toggleRoleFilter = (role) => {
    setRoleFilters((prev) => (prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]));
  };

  const toggleTrackFilter = (tid) => {
    setTrackFilters((prev) => (prev.includes(tid) ? prev.filter((t) => t !== tid) : [...prev, tid]));
  };

  const toggleIn = (setter, id) => {
    setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const selectAllIn = (setter, list) => {
    const ids = list.map((u) => u.id);
    setter((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const clearIn = (setter, list) => {
    const set = new Set(list.map((u) => u.id));
    setter((prev) => prev.filter((id) => !set.has(id)));
  };

  const runBatchStatus = async (ids, active, fired, emailSent) => {
    if (onBatchToggleActive) {
      await onBatchToggleActive(ids, active, fired, emailSent);
    } else {
      await Promise.allSettled(ids.map((id) => onToggleActive(id, active, fired, emailSent)));
    }
  };

  const handleSlideActivateAndEmail = async () => {
    if (!approvalChecked.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    setProgressText(lang === 'ar' ? 'جاري التفعيل والإرسال...' : 'Activating & Emailing...');
    try {
      const targets = baseList.filter((u) => approvalChecked.includes(u.id));
      await runBatchStatus(approvalChecked, true, false, true);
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
          ? `تم التأكيد: تفعيل ${targets.length} حساب وإرسال ${sentCount} إيميل بنجاح! تم نقلهم إلى جدول Active.`
          : `Confirmed: Activated ${targets.length} account(s) & sent ${sentCount} email(s)! Moved to Active table.`
      );
      setApprovalChecked([]);
    } catch (err) {
      setConfirmBanner(err.message || 'Failed to activate accounts');
    } finally {
      setBusy(false);
      setProgressText('');
    }
  };

  const handleBatchMoveToApproval = async (checkedList, setter) => {
    if (!checkedList.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = checkedList.length;
      await runBatchStatus(checkedList, false, false, false);
      setConfirmBanner(
        lang === 'ar'
          ? `تم نقل ${count} حساب إلى جدول Approval (غير مُفعّل).`
          : `Moved ${count} account(s) back to Approval (Inactive) table.`
      );
      setter([]);
    } finally {
      setBusy(false);
    }
  };

  const handleBatchFire = async () => {
    if (!activeChecked.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = activeChecked.length;
      await runBatchStatus(activeChecked, false, true, undefined);
      setConfirmBanner(
        lang === 'ar'
          ? `تم إيقاف / Fire ${count} حساب ونقلهم لجدول Fired.`
          : `Deactivated / Fired ${count} account(s) and moved to Fired table.`
      );
      setActiveChecked([]);
    } finally {
      setBusy(false);
    }
  };

  const handleBatchFireFromApproval = async () => {
    if (!approvalChecked.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = approvalChecked.length;
      await runBatchStatus(approvalChecked, false, true, undefined);
      setConfirmBanner(
        lang === 'ar'
          ? `تم نقل ${count} حساب إلى جدول Fired.`
          : `Moved ${count} account(s) to Fired table.`
      );
      setApprovalChecked([]);
    } finally {
      setBusy(false);
    }
  };

  const handleBatchReactivate = async () => {
    if (!firedChecked.length || busy) return;
    setBusy(true);
    setConfirmBanner('');
    try {
      const count = firedChecked.length;
      await runBatchStatus(firedChecked, true, false, true);
      setConfirmBanner(
        lang === 'ar'
          ? `تمت إعادة تفعيل ${count} حساب ونقلهم لجدول Active.`
          : `Re-activated ${count} account(s) and moved to Active table.`
      );
      setFiredChecked([]);
    } finally {
      setBusy(false);
    }
  };

  const handlePhoneSyncSubmit = async (e) => {
    e.preventDefault();
    if (!onSyncPhones || !phoneCsvText.trim()) return;
    const byEmail = new Map(
      baseList.map((u) => [String(u.email || '').trim().toLowerCase(), u])
    );
    const updates = [];
    for (const line of phoneCsvText.split(/\r?\n/)) {
      const parts = line.split(/[,\t;]+/).map((s) => s.trim()).filter(Boolean);
      const emailPart = parts.find((p) => p.includes('@'))?.toLowerCase();
      const phonePart = parts.find((p) => /\d{7,}/.test(p.replace(/\D/g, '')));
      if (emailPart && phonePart && byEmail.has(emailPart)) {
        updates.push({ id: byEmail.get(emailPart).id, phone: phonePart });
      }
    }
    if (updates.length === 0) {
      setConfirmBanner(
        lang === 'ar'
          ? 'لم يتم العثور على إيميلات مطابقة في النص المدخل.'
          : 'No matching emails + phone numbers found in pasted text.'
      );
      return;
    }
    setBusy(true);
    try {
      const count = await onSyncPhones(updates);
      setConfirmBanner(
        lang === 'ar'
          ? `تم تحديث رقم التليفون لـ ${count} حساب بنجاح!`
          : `Synced phone numbers for ${count} account(s)!`
      );
      setPhoneCsvText('');
      setShowPhoneSync(false);
    } finally {
      setBusy(false);
    }
  };

  const availableRoles =
    currentUser.role === 'high_board' ? ROLE_FILTERS : ['core_team', 'member'];

  const renderUserGrid = (list, checkedList, setter, dotColor, bgTint) =>
    list.length === 0 ? (
      <p className="text-xs font-bold text-[var(--mute)] py-2">
        {lang === 'ar' ? 'لا توجد حسابات في هذا الجدول حالياً.' : 'No accounts in this table right now.'}
      </p>
    ) : (
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto overflow-x-hidden pe-1">
        {list.map((u) => {
          const isChecked = checkedList.includes(u.id);
          return (
            <div
              key={u.id}
              className={`paper-card-sm min-w-0 w-full p-2.5 flex items-center gap-2 transition ${
                isChecked ? 'ring-2 ring-[#4285F4] bg-blue-50/70 dark:bg-blue-950/30' : bgTint
              }`}
            >
              <button
                type="button"
                onClick={() => toggleIn(setter, u.id)}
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
                  <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${dotColor}`} />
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
    );

  return (
    <div className="space-y-6">
      {/* Shared Filter & Search Bar */}
      <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#4285F4]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-xl flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#4285F4]" />
            {lang === 'ar' ? 'إدارة الحسابات والاعتماد' : 'Account Directory & Approvals'}
          </h3>
          <div className="relative flex-1 min-w-[220px] max-w-sm">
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

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-[var(--mute)] me-1">
              {lang === 'ar' ? 'الأدوار:' : 'Roles:'}
            </span>
            <button
              type="button"
              onClick={() => setRoleFilters([])}
              className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold border border-[var(--ink)] ${
                roleFilters.length === 0 ? 'bg-[#231f2e] text-white' : 'bg-[var(--paper)] text-[var(--ink)]'
              }`}
            >
              {lang === 'ar' ? 'الكل' : 'All'}
            </button>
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
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-extrabold text-[var(--mute)] me-1">
              {lang === 'ar' ? 'التراكات:' : 'Tracks:'}
            </span>
            <button
              type="button"
              onClick={() => setTrackFilters([])}
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-[var(--ink)] ${
                trackFilters.length === 0 ? 'bg-[#231f2e] text-white' : 'bg-[var(--paper)] text-[var(--ink)]'
              }`}
            >
              {lang === 'ar' ? 'الكل' : 'All'}
            </button>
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
          </div>
        </div>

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
      </section>

      {/* TABLE 1: Pending (Guest Join Requests ONLY) */}
      <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#FBBC04]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#FBBC04]" />
            {lang === 'ar'
              ? `1. Pending — طلبات الضيوف (${pendingGuests.length})`
              : `1. Pending — Guest Join Requests (${pendingGuests.length})`}
          </h4>
        </div>
        {pendingGuests.length === 0 ? (
          <p className="text-xs font-bold text-[var(--mute)]">
            {lang === 'ar' ? 'لا توجد طلبات انضمام من الضيوف حالياً.' : 'No pending guest join requests right now.'}
          </p>
        ) : (
          <div className="space-y-2">
            {pendingGuests.map((jr) => (
              <div key={jr.id} className="paper-card-sm p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-extrabold text-sm">
                    {jr.name} · <span className="text-[#4285F4] uppercase">{jr.trackId}</span>
                  </div>
                  <div className="text-[var(--mute)] font-semibold" dir="ltr">
                    {jr.email} · {jr.phone}
                  </div>
                </div>
                {onReviewJoinRequest && (
                  <button
                    type="button"
                    onClick={() => onReviewJoinRequest(jr)}
                    className="paper-btn bg-[#4285F4] text-white px-2.5 py-1 text-xs inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'تفاصيل ومراجعة' : 'Review'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* TABLE 2: Approval (Sheet Roster — ONLY place with Slide to Activate & Email) */}
      <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#4285F4]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#4285F4]" />
            {lang === 'ar'
              ? `2. Approval — قائمة الاعتماد (${approvalList.length})`
              : `2. Approval — Sheet Roster (${approvalList.length})`}
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            {approvalChecked.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#4285F4] text-white border border-[var(--ink)] text-xs font-extrabold">
                {lang === 'ar' ? `محدد: ${approvalChecked.length}` : `Checked: ${approvalChecked.length}`}
              </span>
            )}
            <button
              type="button"
              onClick={() => selectAllIn(setApprovalChecked, approvalList)}
              className="paper-btn bg-[#34A853] text-white px-2.5 py-1 text-xs inline-flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
            </button>
            <button
              type="button"
              onClick={() => clearIn(setApprovalChecked, approvalList)}
              className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs"
            >
              {lang === 'ar' ? 'إلغاء' : 'Clear'}
            </button>
            {onSyncPhones && (
              <button
                type="button"
                onClick={() => setShowPhoneSync((v) => !v)}
                className="paper-btn bg-[#FBBC04] text-[#231f2e] px-2.5 py-1 text-xs"
              >
                {lang === 'ar'
                  ? `مزامنة الأرقام (${missingPhoneCount} بدون رقم)`
                  : `Sync Phones (${missingPhoneCount} missing)`}
              </button>
            )}
          </div>
        </div>

        {showPhoneSync && onSyncPhones && (
          <form onSubmit={handlePhoneSyncSubmit} className="p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2">
            <div className="text-xs font-extrabold">
              {lang === 'ar'
                ? 'الصق الإيميل ورقم التليفون من الشيت (كل سطر: email, phone أو انسخ الأعمدة مباشرة من Google Sheets):'
                : 'Paste Email & Phone from Sheet (one per line: email, phone or copy-paste columns from Google Sheets):'}
            </div>
            <textarea
              rows={4}
              dir="ltr"
              value={phoneCsvText}
              onChange={(e) => setPhoneCsvText(e.target.value)}
              placeholder={'user1@gmail.com, 01012345678\nuser2@gmail.com\t01198765432'}
              className="w-full border border-[var(--ink)] rounded-lg p-2 text-xs font-mono bg-[var(--paper)] text-[var(--ink)]"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowPhoneSync(false)} className="paper-btn bg-[var(--paper)] px-3 py-1 text-xs">
                {t('cancel')}
              </button>
              <button type="submit" disabled={busy} className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs">
                {t('save')}
              </button>
            </div>
          </form>
        )}

        {renderUserGrid(approvalList, approvalChecked, setApprovalChecked, 'bg-amber-500', 'bg-[var(--paper-sm)]')}

        <div className={`p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)] space-y-2 ${approvalChecked.length === 0 ? 'opacity-65' : ''}`}>
          {approvalChecked.some((id) => !baseList.find((u) => u.id === id)?.phone) && (
            <div className="text-[11px] font-extrabold text-[#EA4335]">
              {lang === 'ar'
                ? 'تنبيه: بعض الحسابات المحددة بدون رقم تليفون — استخدم Sync Phones أعلاه عشان يتبعت الباسورد الفعلي.'
                : 'Note: Some selected accounts are missing a phone number — use Sync Phones above so their actual Password is included.'}
            </div>
          )}
          <SlideToActivateButton
            count={approvalChecked.length}
            lang={lang}
            busy={busy || approvalChecked.length === 0}
            labelBusy={
              approvalChecked.length === 0
                ? lang === 'ar'
                  ? 'اختر حسابات من القائمة أعلاه للتفعيل وإرسال الإيميل →'
                  : 'Select accounts above to Activate & Email →'
                : progressText || (lang === 'ar' ? 'جاري التفعيل والإرسال...' : 'Activating & Emailing...')
            }
            labelIdle={
              lang === 'ar'
                ? `اسحب لتفعيل وإرسال الإيميل (${approvalChecked.length}) →`
                : `Slide to Activate & Email (${approvalChecked.length}) →`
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
          {approvalChecked.length > 0 && (
            <div className="flex justify-start">
              <button
                type="button"
                disabled={busy}
                onClick={handleBatchFireFromApproval}
                className="paper-btn bg-[#EA4335] text-white px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
              >
                <PowerOff className="w-3.5 h-3.5" />
                {lang === 'ar' ? `نقل إلى Fired (${approvalChecked.length})` : `Move to Fired (${approvalChecked.length})`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* TABLE 3: Active (Emailed & Active Accounts — includes High Board) */}
      <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#34A853]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-lg flex items-center gap-2 text-[#34A853]">
            <UserCheck className="w-5 h-5" />
            {lang === 'ar'
              ? `3. Active — الحسابات النشطة والمُرسل لها الإيميل (${activeList.length})`
              : `3. Active — Emailed & Active Accounts (${activeList.length})`}
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectAllIn(setActiveChecked, activeList)}
              className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs inline-flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
            </button>
            <button
              type="button"
              onClick={() => clearIn(setActiveChecked, activeList)}
              className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs"
            >
              {lang === 'ar' ? 'إلغاء' : 'Clear'}
            </button>
          </div>
        </div>

        {renderUserGrid(
          activeList,
          activeChecked,
          setActiveChecked,
          'bg-[#34A853]',
          'bg-green-50/60 dark:bg-green-950/20'
        )}

        {activeChecked.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)]">
            <button
              type="button"
              disabled={busy}
              onClick={handleBatchFire}
              className="paper-btn bg-[#EA4335] text-white px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <PowerOff className="w-3.5 h-3.5" />
              {lang === 'ar'
                ? `إيقاف / Fire المحدد (${activeChecked.length})`
                : `Deactivate / Fire Selected (${activeChecked.length})`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleBatchMoveToApproval(activeChecked, setActiveChecked)}
              className="paper-btn bg-[var(--paper)] px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'ar'
                ? `إرجاع لـ Approval (${activeChecked.length})`
                : `Move to Approval / Inactive (${activeChecked.length})`}
            </button>
          </div>
        )}
      </section>

      {/* TABLE 4: Fired / Deactivated */}
      <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#EA4335]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-display text-lg flex items-center gap-2 text-[#EA4335]">
            <UserX className="w-5 h-5" />
            {lang === 'ar'
              ? `4. Fired — الحسابات الموقوفة (${firedList.length})`
              : `4. Fired / Deactivated (${firedList.length})`}
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => selectAllIn(setFiredChecked, firedList)}
              className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs inline-flex items-center gap-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              {lang === 'ar' ? 'تحديد الكل' : 'Select All'}
            </button>
            <button
              type="button"
              onClick={() => clearIn(setFiredChecked, firedList)}
              className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs"
            >
              {lang === 'ar' ? 'إلغاء' : 'Clear'}
            </button>
          </div>
        </div>

        {renderUserGrid(
          firedList,
          firedChecked,
          setFiredChecked,
          'bg-[#EA4335]',
          'bg-red-50/60 dark:bg-red-950/20'
        )}

        {firedChecked.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-sm)]">
            <button
              type="button"
              disabled={busy}
              onClick={handleBatchReactivate}
              className="paper-btn bg-[#34A853] text-white px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {lang === 'ar'
                ? `إعادة تفعيل المحدد (${firedChecked.length})`
                : `Re-Activate Selected (${firedChecked.length})`}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleBatchMoveToApproval(firedChecked, setFiredChecked)}
              className="paper-btn bg-[var(--paper)] px-4 py-2 text-xs inline-flex items-center gap-1.5"
            >
              {lang === 'ar'
                ? `نقل إلى Approval (${firedChecked.length})`
                : `Move to Approval / Inactive (${firedChecked.length})`}
            </button>
          </div>
        )}
      </section>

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
                  {inspectedUser.active ? 'Active' : inspectedUser.fired ? 'Fired / Deactivated' : 'Approval Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
