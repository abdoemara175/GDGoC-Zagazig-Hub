const DAILY_LIMIT = 100;

function todayKey() {
  return `gdg_email_quota_${new Date().toISOString().slice(0, 10)}`;
}

export function getDailyEmailLimit() {
  return DAILY_LIMIT;
}

export function getSentEmailsToday() {
  try {
    const raw = localStorage.getItem(todayKey());
    const n = Number(raw || 0);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function getRemainingEmailQuota() {
  return Math.max(0, DAILY_LIMIT - getSentEmailsToday());
}

export function getQuotaResetLabel(lang = 'en') {
  // Quota resets at 00:00 UTC (next UTC midnight) formatted in local time
  const now = new Date();
  const nextUtcMidnight = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
  );
  const timeStr = nextUtcMidnight.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return lang === 'ar' ? `يتجدد الساعة ${timeStr}` : `Resets at ${timeStr}`;
}

export function consumeEmailQuota(count = 1) {
  const inc = Math.max(0, Number(count) || 0);
  const next = Math.min(DAILY_LIMIT, getSentEmailsToday() + inc);
  try {
    localStorage.setItem(todayKey(), String(next));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
  return Math.max(0, DAILY_LIMIT - next);
}
