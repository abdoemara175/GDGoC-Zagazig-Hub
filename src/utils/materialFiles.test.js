import { describe, it, expect } from 'vitest';
import {
  validateMaterialFile,
  sanitizeFileName,
  isSafeAttachmentDataUrl,
  MAX_MATERIAL_FILE_BYTES,
} from './materialFiles';

describe('materialFiles security validation', () => {
  it('allows safe document, markdown, presentation, and code files within size limit', () => {
    for (const name of ['slides.pdf', 'deck.pptx', 'README.md', 'main.py', 'app.jsx', 'notes.txt']) {
      const res = validateMaterialFile({ name, size: 12000 });
      expect(res.ok).toBe(true);
    }
  });

  it('blocks executable, script, and oversized files', () => {
    for (const name of ['payload.exe', 'run.bat', 'evil.ps1', 'shell.sh', 'backdoor.php']) {
      const res = validateMaterialFile({ name, size: 1000 });
      expect(res.ok).toBe(false);
    }
    const big = validateMaterialFile({ name: 'huge.pdf', size: MAX_MATERIAL_FILE_BYTES + 1 });
    expect(big.ok).toBe(false);
  });

  it('sanitizes filenames and rejects unsafe HTML/SVG data URLs', () => {
    expect(sanitizeFileName('../../etc/passwd<script>.pdf')).toBe('.._.._etc_passwd_script_.pdf');
    expect(isSafeAttachmentDataUrl('data:application/pdf;base64,JVBERi0=')).toBe(true);
    expect(isSafeAttachmentDataUrl('data:text/html;base64,PHNjcmlwdD4=')).toBe(false);
    expect(isSafeAttachmentDataUrl('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });
});
