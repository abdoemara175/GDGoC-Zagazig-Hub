import { useState } from 'react';
import { BookOpen, Plus, Trash2, ExternalLink, Youtube, Video, FileText, Link2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { safeHttpUrl } from '../utils/urlSafety';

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

export default function MaterialsCard({ user, trackId, materials = [], canEdit = false, onAdd, onDelete }) {
  const { lang, t } = useLanguage();
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ title: '', category: 'youtube', url: '', notes: '', targetRoles: ['all'] });
  const [urlError, setUrlError] = useState('');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!onAdd) return;
    const rawUrl = form.url.trim();
    let valid = false;
    try {
      const parsed = new URL(rawUrl);
      valid = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      valid = false;
    }
    if (!valid) {
      setUrlError(lang === 'ar' ? 'برجاء إدخال رابط صالح يبدأ بـ http:// أو https://' : 'Please enter a valid http:// or https:// URL');
      return;
    }
    setUrlError('');
    await onAdd({ ...form, url: rawUrl, trackId });
    setForm({ title: '', category: 'youtube', url: '', notes: '', targetRoles: ['all'] });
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
        <form onSubmit={handleSubmit} className="space-y-2.5 bg-[var(--paper-sm)] p-3 rounded-xl border-2 border-[var(--ink)]">
          <div>
            <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
              {lang === 'ar' ? 'نوع المرجع' : 'Material Type'}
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
          <input
            required
            placeholder={t('title')}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
          />
          <input
            required
            type="url"
            dir="ltr"
            placeholder="https://... (YouTube, Drive, Telegram, Docs)"
            value={form.url}
            onChange={(e) => {
              setForm({ ...form, url: e.target.value });
              if (urlError) setUrlError('');
            }}
            className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-[var(--paper)] text-[var(--ink)]"
          />
          {urlError && (
            <p className="text-[11px] font-extrabold text-[#EA4335]">{urlError}</p>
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
          <button type="submit" className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs">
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
            return (
              <div key={m.id} className="paper-card-sm p-3 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 space-y-1">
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
                  <a
                    href={safeHttpUrl(m.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#4285F4] underline"
                  >
                    {lang === 'ar' ? 'فتح الرابط' : 'Open Link'} <ExternalLink className="w-3 h-3" />
                  </a>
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
