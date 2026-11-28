/**
 * Validates and sanitizes user-provided URLs to prevent XSS (javascript:, data:, vbscript:).
 * Only http:// and https:// URLs are permitted for external links.
 */
export function isSafeHttpUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function safeHttpUrl(value, fallback = '#') {
  const raw = String(value || '').trim();
  return isSafeHttpUrl(raw) ? raw : fallback;
}
