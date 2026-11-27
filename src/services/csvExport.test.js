import { describe, it, expect } from 'vitest';
import { buildCsvContent } from './csvExport';

describe('buildCsvContent', () => {
  it('prepends UTF-8 BOM and escapes commas/quotes for Arabic & English cells', () => {
    const csv = buildCsvContent(
      ['Name', 'Track', 'Note'],
      [['أحمد محمد', 'AI', 'Good, "fast" work']]
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('أحمد محمد,AI,"Good, ""fast"" work"');
  });
});
