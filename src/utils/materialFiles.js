export const ALLOWED_MATERIAL_EXTENSIONS = [
  '.pdf',
  '.ppt',
  '.pptx',
  '.doc',
  '.docx',
  '.md',
  '.txt',
  '.py',
  '.js',
  '.jsx',
  '.ts',
  '.tsx',
  '.html',
  '.css',
  '.json',
  '.csv',
  '.c',
  '.cpp',
  '.java',
  '.ipynb',
  '.zip',
];

export const BLOCKED_EXECUTABLE_EXTENSIONS = [
  '.exe',
  '.bat',
  '.cmd',
  '.ps1',
  '.sh',
  '.msi',
  '.vbs',
  '.dll',
  '.scr',
  '.php',
  '.pif',
  '.com',
  '.jar',
];

export const MAX_MATERIAL_FILE_BYTES = 400 * 1024; // 400 KB per file for safe Firestore storage

export function sanitizeFileName(name) {
  const base = String(name || 'file')
    .replace(/[/\\]/g, '_')
    .replace(/[\u0000-\u001F\u007F<>:"|?*]/g, '_')
    .trim();
  return base.slice(0, 120) || 'file';
}

export function getFileExtension(name) {
  const clean = sanitizeFileName(name).toLowerCase();
  const idx = clean.lastIndexOf('.');
  return idx >= 0 ? clean.slice(idx) : '';
}

export function validateMaterialFile(file) {
  if (!file || typeof file.name !== 'string') {
    return { ok: false, error: 'Invalid file.' };
  }
  const ext = getFileExtension(file.name);
  if (!ext || BLOCKED_EXECUTABLE_EXTENSIONS.includes(ext)) {
    return {
      ok: false,
      error: `Blocked file type (${ext || 'unknown'}). Executable scripts are not allowed.`,
    };
  }
  if (!ALLOWED_MATERIAL_EXTENSIONS.includes(ext)) {
    return {
      ok: false,
      error: `Unsupported extension (${ext}). Allowed: PDF, PPT/PPTX, DOC/DOCX, MD, TXT, code files, ZIP.`,
    };
  }
  if (typeof file.size === 'number' && file.size > MAX_MATERIAL_FILE_BYTES) {
    return {
      ok: false,
      error: `File "${sanitizeFileName(file.name)}" exceeds 400 KB limit. Use a Drive link for large files.`,
    };
  }
  return { ok: true, name: sanitizeFileName(file.name), ext };
}

export function isSafeAttachmentDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return false;
  // Only allow base64 data URLs without active HTML/SVG script execution types
  if (!dataUrl.startsWith('data:')) return false;
  const header = dataUrl.slice(0, 80).toLowerCase();
  if (header.startsWith('data:text/html') || header.startsWith('data:image/svg+xml')) {
    return false;
  }
  return dataUrl.includes(';base64,');
}
