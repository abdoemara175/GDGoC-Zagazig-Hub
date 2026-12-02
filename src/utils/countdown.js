export function parseSessionWindow(session) {
  if (!session?.date) return null;
  const startClock = session.startTime || session.time || '00:00';
  const startMs = new Date(`${session.date}T${startClock}:00`).getTime();
  if (!Number.isFinite(startMs)) return null;

  let endMs = startMs + 2 * 60 * 60 * 1000;
  if (session.endTime) {
    const parsedEnd = new Date(`${session.date}T${session.endTime}:00`).getTime();
    if (Number.isFinite(parsedEnd) && parsedEnd > startMs) {
      endMs = parsedEnd;
    }
  }
  return {
    startMs,
    unlockMs: startMs - 5 * 60 * 1000,
    endMs,
  };
}

export function getSessionState(session, nowMs = Date.now()) {
  const win = parseSessionWindow(session);
  if (!win) return { status: 'open', linkEnabled: true, remainingMs: 0 };
  if (nowMs < win.unlockMs) {
    return { status: 'upcoming', linkEnabled: false, remainingMs: win.startMs - nowMs };
  }
  if (nowMs < win.startMs) {
    return { status: 'starting_soon', linkEnabled: true, remainingMs: win.startMs - nowMs };
  }
  if (nowMs <= win.endMs) {
    return { status: 'live', linkEnabled: true, remainingMs: win.endMs - nowMs };
  }
  return { status: 'ended', linkEnabled: false, remainingMs: 0 };
}

export function getTaskCountdown(deadline, nowMs = Date.now()) {
  if (!deadline) return { hasDeadline: false, expired: false, remainingMs: 0 };
  const endMs = new Date(`${deadline}T23:59:59`).getTime();
  if (!Number.isFinite(endMs)) return { hasDeadline: false, expired: false, remainingMs: 0 };
  const diff = endMs - nowMs;
  return {
    hasDeadline: true,
    expired: diff <= 0,
    remainingMs: Math.max(0, diff),
  };
}

export function formatCountdown(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (days > 0) return `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}
