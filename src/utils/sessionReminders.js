const STORAGE_KEY = 'gdgoc_sent_session_reminders_v1';

export function getSessionStartMs(session) {
  if (!session?.date) return NaN;
  const timeStr = (session.startTime || session.time || '19:00').trim();
  const ms = new Date(`${session.date}T${timeStr}:00`).getTime();
  return Number.isFinite(ms) ? ms : NaN;
}

export function evaluateSessionReminder(session, nowMs = Date.now(), lang = 'en') {
  const startMs = getSessionStartMs(session);
  if (!Number.isFinite(startMs)) return null;
  const diffMin = (startMs - nowMs) / 60000;
  if (diffMin <= 0) return null;

  if (diffMin <= 10) {
    return {
      stage: '10m',
      title: lang === 'ar' ? `اجهز! ${session.title}` : `Get ready for ${session.title}!`,
      body:
        lang === 'ar'
          ? 'هات مشروبك وجهّز لابتوبك وورقة وقلم — السيشن هيبدأ خلال دقايق!'
          : 'Grab your drink, laptop & notebook — session starts in a few minutes!',
    };
  }
  if (diffMin >= 105 && diffMin <= 125) {
    return {
      stage: '2h',
      title: lang === 'ar' ? `باقي ساعتين: ${session.title}` : `2 Hours Left: ${session.title}`,
      body:
        lang === 'ar'
          ? `السيشن الساعة ${session.startTime || session.time || ''}`
          : `Starts at ${session.startTime || session.time || ''}`,
    };
  }
  if (diffMin >= 1380 && diffMin <= 1450) {
    return {
      stage: '24h',
      title: lang === 'ar' ? `بكرة: ${session.title}` : `Tomorrow: ${session.title}`,
      body:
        lang === 'ar'
          ? `تذكير قبل السيشن بـ 24 ساعة (${session.date} · ${session.startTime || session.time || ''})`
          : `24-hour reminder (${session.date} · ${session.startTime || session.time || ''})`,
    };
  }
  return null;
}

export function collectDueSessionReminders(sessions = [], nowMs = Date.now(), lang = 'en') {
  let sent = {};
  try {
    sent = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
  } catch {
    sent = {};
  }

  const due = [];
  for (const s of sessions) {
    const match = evaluateSessionReminder(s, nowMs, lang);
    if (!match) continue;
    const key = `${s.id}_${match.stage}`;
    if (sent[key]) continue;
    sent[key] = true;
    due.push({ ...match, sessionId: s.id, key });
  }

  if (due.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sent));
    } catch {
      // ignore storage quota errors
    }
  }
  return due;
}
