import { useState } from 'react';
import {
  BookOpen,
  Plus,
  Trash2,
  ExternalLink,
  Youtube,
  Video,
  FileText,
  Link2,
  Paperclip,
  Download,
  X,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { safeHttpUrl } from '../utils/urlSafety';
import {
  ALLOWED_MATERIAL_EXTENSIONS,
  isSafeAttachmentDataUrl,
  sanitizeFileName,
  validateMaterialFile,
} from '../utils/materialFiles';

const CATEGORIES = [
  { id: 'youtube', labelEn: 'YouTube Video', labelAr: 'فيديو يوتيوب', color: '#EA4335', Icon: Youtube },
  { id: 'record', labelEn: 'Session Record', labelAr: 'تسجيل سيشن', color: '#4285F4', Icon: Video },
  { id: 'document', labelEn: 'Document / Slides', labelAr: 'ملف / مستند', color: '#34A853', Icon: FileText },
  { id: 'other', labelEn: 'Other Reference', labelAr: 'مرجع آخر', color: '#FBBC04', Icon: Link2 },
];

const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));

const ROLE_CHOICES = [
  { id: 'all', label: 'All' },
  { id: 'lead', label: 'Leads' },
  { id: 'co_lead', label: 'Co-Leads' },
  { id: 'core_team', label: 'Core Team' },
  { id: 'member', label: 'Members' },
];

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export default function MaterialsCard({ user, trackId, materials = [], canEdit = false, onAdd, onDelete }) {
  const { lang, t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({
    title: '',
    category: 'youtube',
    notes: '',
    targetRoles: ['all'],
    items: [{ label: '', kind: 'youtube', url: '' }],
    attachments: [],
  });
  const [formError, setFormError] = useState('');

  const list = materials
    .filter((m) => m.trackId === trackId || m.trackId === 'general' || (m.targetTrackIds || []).includes(trackId))
    .filter((m) => filter === 'all' || m.category === filter);

  const allowedRoleChoices =
    user?.role === 'high_board'
      ? ROLE_CHOICES
      : user?.role === 'core_team' && !(user?.trackIds || []).includes('hr')
      ? ROLE_CHOICES.filter((r) => r.id === 'all' || r.id === 'member')
      : ROLE_CHOICES.filter((r) => ['all', 'core_team', 'member'].includes(r.id));

  const toggleRole = (roleId) => {
    setForm((prev) => {
      if (roleId === 'all') return { ...prev, targetRoles: ['all'] };
      const curr = prev.targetRoles.filter((r) => r !== 'all');
      const next = curr.includes(roleId) ? curr.filter((r) => r !== roleId) : [...curr, roleId];
      return { ...prev, targetRoles: next.length ? next : ['all'] };
    });
  };

  const updateItem = (idx, patch) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((it, i) => (i === idx ? { ...it, ...patch } : it)),
    }));
  };

  const addItemRow = () => {
    setForm((prev) => {
      if (prev.items.length >= 12) return prev;
      return { ...prev, items: [...prev.items, { label: '', kind: 'document', url: '' }] };
    });
  };

  const removeItemRow = (idx) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx),
    }));
  };

  const handleFilePick = async (e) => {
    setFormError('');
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const nextAttachments = [...form.attachments];
    for (const f of files) {
      if (nextAttachments.length >= 5) {
        setFormError(lang === 'ar' ? 'الحد الأقصى 5 ملفات في الكارت الواحد.' : 'Maximum 5 files per card.');
        break;
      }
      const check = validateMaterialFile(f);
      if (!check.ok) {
        setFormError(check.error);
        continue;
      }
      const dataUrl = await readFileAsDataUrl(f);
      if (!isSafeAttachmentDataUrl(dataUrl)) {
        setFormError(lang === 'ar' ? 'تم رفض الملف لأسباب أمنية.' : 'File rejected for security reasons.');
        continue;
      }
      nextAttachments.push({
        name: check.name,
        size: f.size,
        mime: f.type || 'application/octet-stream',
        dataUrl,
      });
    }
    setForm((prev) => ({ ...prev, attachments: nextAttachments }));
    e.target.value = '';
  };

  const removeAttachment = (idx) => {
    setForm((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== idx),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onAdd) return;
    setFormError('');

    const validItems = [];
    for (const it of form.items) {
      const rawUrl = (it.url || '').trim();
      if (!rawUrl) continue;
      try {
        const parsed = new URL(rawUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad');
      } catch {
        setFormError(
          lang === 'ar'
            ? `الرابط "${rawUrl}" غير صالح. لازم يبدأ بـ http:// أو https://`
            : `Invalid URL "${rawUrl}". Must start with http:// or https://`
        );
        return;
      }
      validItems.push({
        label: (it.label || '').trim() || CAT_MAP[it.kind]?.labelEn || 'Reference',
        kind: it.kind || 'other',
        url: rawUrl,
      });
    }

    if (validItems.length === 0 && form.attachments.length === 0) {
      setFormError(
        lang === 'ar'
          ? 'أضف رابطاً واحداً على الأقل أو ارفع ملفاً آمناً.'
          : 'Add at least one valid link or upload a safe file.'
      );
      return;
    }

    await onAdd({
      title: form.title,
      category: form.category,
      notes: form.notes,
      targetRoles: form.targetRoles,
      url: validItems[0]?.url || '',
      items: validItems,
      attachments: form.attachments,
      trackId,
    });
    setForm({
      title: '',
      category: 'youtube',
      notes: '',
      targetRoles: ['all'],
      items: [{ label: '', kind: 'youtube', url: '' }],
      attachments: [],
    });
    setShowForm(false);
  };

  return (
    <section className="paper-card p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[var(--ink)]/20 pb-2.5">
        <h3 className="font-display text-lg flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#4285F4]" />
          {lang === 'ar' ? 'المراجع والماتيريالز' : 'References & Materials'}
        </h3>
        {canEdit && onAdd && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="paper-btn bg-[#4285F4] text-white px-2.5 py-1 text-xs inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'إضافة مرجع' : 'Add Material'}
          </button>
        )}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-[var(--ink)] ${
            filter === 'all' ? 'bg-[#231f2e] text-white' : 'bg-[var(--paper-sm)] text-[var(--ink)]'
          }`}
        >
          {lang === 'ar' ? 'الكل' : 'All'}
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setFilter(c.id)}
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-[var(--ink)] inline-flex items-center gap-1 ${
              filter === c.id ? 'text-white' : 'bg-[var(--paper-sm)] text-[var(--ink)]'
            }`}
            style={filter === c.id ? { backgroundColor: c.color } : undefined}
          >
            <c.Icon className="w-3 h-3" />
            {lang === 'ar' ? c.labelAr : c.labelEn}
          </button>
        ))}
      </div>

      {showForm && canEdit && (
        <form onSubmit={handleSubmit} className="space-y-3 bg-[var(--paper-sm)] p-3.5 rounded-xl border-2 border-[var(--ink)]">
          <div className="grid sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
                {lang === 'ar' ? 'التصنيف الرئيسي' : 'Primary Category'}
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {lang === 'ar' ? c.labelAr : c.labelEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
                {t('title')}
              </label>
              <input
                required
                placeholder={lang === 'ar' ? 'عنوان الكارت (مثال: سيشن 1 — المراجع والملفات)' : 'Card Title (e.g. Session 1 Pack)'}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
              />
            </div>
          </div>

          {/* Multiple Links inside One Card */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-extrabold text-[var(--mute)]">
                {lang === 'ar' ? 'الروابط داخل الكارت (YouTube, Drive, Slides...)' : 'Links inside this Card (YouTube, Drive, Slides...)'}
              </label>
              <button
                type="button"
                onClick={addItemRow}
                className="text-[11px] font-extrabold text-[#4285F4] inline-flex items-center gap-0.5 hover:underline"
              >
                <Plus className="w-3 h-3" /> {lang === 'ar' ? 'إضافة رابط آخر' : 'Add another link'}
              </button>
            </div>
            {form.items.map((it, idx) => (
              <div key={idx} className="grid sm:grid-cols-12 gap-1.5 items-center">
                <select
                  value={it.kind}
                  onChange={(e) => updateItem(idx, { kind: e.target.value })}
                  className="sm:col-span-3 border border-[var(--ink)] rounded-lg px-2 py-1.5 text-xs font-bold bg-[var(--paper)]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {lang === 'ar' ? c.labelAr : c.labelEn}
                    </option>
                  ))}
                </select>
                <input
                  placeholder={lang === 'ar' ? 'اسم الرابط (مثلاً: تسجيل السيشن)' : 'Label (e.g. Session Record)'}
                  value={it.label}
                  onChange={(e) => updateItem(idx, { label: e.target.value })}
                  className="sm:col-span-3 border border-[var(--ink)] rounded-lg px-2 py-1.5 text-xs font-semibold bg-[var(--paper)]"
                />
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://..."
                  value={it.url}
                  onChange={(e) => updateItem(idx, { url: e.target.value })}
                  className="sm:col-span-5 border border-[var(--ink)] rounded-lg px-2 py-1.5 text-xs font-semibold bg-[var(--paper)]"
                />
                {form.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItemRow(idx)}
                    aria-label="Remove link"
                    className="sm:col-span-1 p-1.5 text-[#EA4335] hover:bg-red-50 rounded-lg justify-self-end"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Safe File Upload (PDF, PPT, MD, Code, ZIP) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-extrabold text-[var(--mute)]">
              {lang === 'ar'
                ? 'رفع ملفات آمنة (PDF, PowerPoint, Markdown, كود، ZIP — بحد أقصى 400KB للملف)'
                : 'Upload Safe Files (PDF, PowerPoint, Markdown, Code, ZIP — max 400KB/file)'}
            </label>
            <label className="inline-flex items-center gap-1.5 paper-btn bg-[var(--paper)] px-3 py-1.5 text-xs cursor-pointer">
              <Paperclip className="w-3.5 h-3.5 text-[#4285F4]" />
              <span>{lang === 'ar' ? 'اختيار ملفات' : 'Choose Files'}</span>
              <input
                type="file"
                multiple
                accept={ALLOWED_MATERIAL_EXTENSIONS.join(',')}
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
            {form.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {form.attachments.map((att, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--ink)] bg-[var(--paper)] text-[11px] font-bold"
                  >
                    <FileText className="w-3 h-3 text-[#34A853]" />
                    <span className="truncate max-w-[160px]">{att.name}</span>
                    <button type="button" onClick={() => removeAttachment(i)} className="text-[#EA4335]">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {formError && (
            <p className="text-[11px] font-extrabold text-[#EA4335]">{formError}</p>
          )}

          <textarea
            placeholder={lang === 'ar' ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs bg-[var(--paper)] text-[var(--ink)]"
          />

          <div>
            <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
              {lang === 'ar' ? 'الفئة المستهدفة' : 'Target Audience'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allowedRoleChoices.map((r) => {
                const active = form.targetRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRole(r.id)}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border border-[var(--ink)] ${
                      active ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper)] text-[var(--ink)]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="submit" className="paper-btn bg-[#34A853] text-white px-3 py-1.5 text-xs">
            {t('save')}
          </button>
        </form>
      )}

      {list.length === 0 ? (
        <p className="text-xs font-bold text-[var(--mute)]">
          {lang === 'ar' ? 'لا توجد مراجع أو مواد مضافة بعد.' : 'No references or materials added yet.'}
        </p>
      ) : (
        <div className="space-y-2">
          {list.map((m) => {
            const cat = CAT_MAP[m.category] || CAT_MAP.other;
            const Icon = cat.Icon;
            const cardItems =
              Array.isArray(m.items) && m.items.length > 0
                ? m.items
                : m.url
                ? [{ label: lang === 'ar' ? 'فتح الرابط' : 'Open Link', kind: m.category, url: m.url }]
                : [];
            const cardAttachments = Array.isArray(m.attachments) ? m.attachments : [];

            return (
              <div key={m.id} className="paper-card-sm p-3 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-extrabold px-2 py-0.5 rounded-full text-white"
                      style={{ backgroundColor: cat.color }}
                    >
                      <Icon className="w-3 h-3" />
                      {lang === 'ar' ? cat.labelAr : cat.labelEn}
                    </span>
                    <span className="font-extrabold text-sm break-words" dir="auto">{m.title}</span>
                  </div>
                  {m.notes && (
                    <p className="text-xs text-[var(--mute)] break-words" dir="auto">{m.notes}</p>
                  )}
                  {m.authorName && (
                    <div className="text-[10px] font-bold text-[var(--mute)]">
                      {m.authorName}
                      {m.authorRole ? ` · ${m.authorRole}` : ''}
                      {m.authorTrack ? ` · ${m.authorTrack}` : ''}
                    </div>
                  )}

                  {/* Multi-Link Pills */}
                  {cardItems.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {cardItems.map((it, idx) => {
                        const itemCat = CAT_MAP[it.kind] || CAT_MAP.other;
                        const ItemIcon = itemCat.Icon;
                        return (
                          <a
                            key={idx}
                            href={safeHttpUrl(it.url)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--ink)] bg-[var(--paper)] text-xs font-extrabold text-[#4285F4] hover:underline"
                          >
                            <ItemIcon className="w-3.5 h-3.5 shrink-0" style={{ color: itemCat.color }} />
                            <span>{it.label || (lang === 'ar' ? 'فتح الرابط' : 'Open Link')}</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        );
                      })}
                    </div>
                  )}

                  {/* Safe Download-Only File Attachments */}
                  {cardAttachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {cardAttachments
                        .filter((att) => isSafeAttachmentDataUrl(att?.dataUrl))
                        .map((att, idx) => (
                          <a
                            key={idx}
                            href={att.dataUrl}
                            download={sanitizeFileName(att.name)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--ink)] bg-green-50 dark:bg-green-950/30 text-xs font-extrabold text-[#34A853]"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate max-w-[180px]">{sanitizeFileName(att.name)}</span>
                          </a>
                        ))}
                    </div>
                  )}
                </div>

                {canEdit && onDelete && (user?.role !== 'core_team' || (user?.trackIds || []).includes('hr') || m.authorId === user?.id) && (
                  <button
                    type="button"
                    aria-label={t('delete')}
                    onClick={() => onDelete(m.id)}
                    className="paper-btn bg-[#EA4335] text-white p-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
