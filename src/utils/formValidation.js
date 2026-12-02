const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

export function normalizeDigits(str) {
  return String(str || '').replace(/[٠-٩]/g, (d) => String(ARABIC_DIGITS.indexOf(d)));
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function normalizeEgyptPhone(raw) {
  const digits = normalizeDigits(raw).replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('20')) return '0' + digits.slice(2);
  if (digits.length === 10 && digits.startsWith('1')) return '0' + digits;
  return digits;
}

export function isValidEgyptPhone(raw) {
  return /^01[0125]\d{8}$/.test(normalizeEgyptPhone(raw));
}

export function isValidHttpUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return Boolean(u.hostname && u.hostname.includes('.'));
  } catch {
    return false;
  }
}

export function validateJoinRequest(form, lang = 'en') {
  const name = String(form?.name || '').trim();
  const email = String(form?.email || '').trim();
  const phone = normalizeEgyptPhone(form?.phone);

  if (name.length < 3) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء إدخال الاسم ثلاثي على الأقل.' : 'Please enter your full name (at least 3 characters).',
    };
  }
  if (!isValidEmail(email)) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء إدخال بريد إلكتروني صحيح.' : 'Please enter a valid email address.',
    };
  }
  if (!/^01[0125]\d{8}$/.test(phone)) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء إدخال رقم هاتف مصري صحيح مكوّن من 11 رقم (يبدأ بـ 01).' : 'Please enter a valid 11-digit Egyptian phone number (01XXXXXXXXX).',
    };
  }
  return { ok: true, normalizedPhone: phone, email };
}

export function validateSessionForm(form, lang = 'en') {
  const title = String(form?.title || '').trim();
  const link = String(form?.link || '').trim();
  const date = String(form?.date || '').trim();
  const startTime = String(form?.startTime || '').trim();
  const endTime = String(form?.endTime || '').trim();

  if (title.length < 2) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء إدخال عنوان واضح للسيشن.' : 'Please enter a valid session title.',
    };
  }
  if (!isValidHttpUrl(link)) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء إدخال رابط ميتينج صالح (Meet / Discord / Telegram يبدأ بـ https://).' : 'Please enter a valid meeting URL (Meet, Discord, Telegram, etc. starting with https://).',
    };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today) {
    return {
      ok: false,
      error: lang === 'ar' ? 'برجاء اختيار تاريخ سيشن مناسب (اليوم أو تاريخ قادم).' : 'Please select a valid session date (today or upcoming).',
    };
  }
  if (startTime && endTime && endTime <= startTime) {
    return {
      ok: false,
      error: lang === 'ar' ? 'وقت انتهاء السيشن يجب أن يكون بعد وقت البداية.' : 'Session end time must be after start time.',
    };
  }
  return { ok: true, link };
}
