import { describe, it, expect } from 'vitest';
import { isSafeHttpUrl, safeHttpUrl } from './urlSafety';

describe('urlSafety XSS protection', () => {
  it('allows valid http and https URLs', () => {
    expect(isSafeHttpUrl('https://github.com/gdg-zagazig')).toBe(true);
    expect(isSafeHttpUrl('http://localhost:4175/test')).toBe(true);
    expect(safeHttpUrl('  https://example.com/a?b=1  ')).toBe('https://example.com/a?b=1');
  });

  it('blocks javascript:, data:, vbscript:, and malformed URLs', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('JAVASCRIPT:alert(document.cookie)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeHttpUrl('not a url')).toBe(false);
    expect(safeHttpUrl('javascript:alert(1)')).toBe('#');
  });
});
