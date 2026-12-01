import { useState } from 'react';
import { Megaphone, Plus, X, ExternalLink, Trash2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { safeHttpUrl } from '../utils/urlSafety';

export function canUserManageEvents(user) {
  if (!user) return false;
  if (user.role === 'high_board') return true;
  return user.role === 'lead' && (user.trackIds || []).some((t) => t === 'hr' || t === 'branding');
}

export default function EventBanner({ user, events = [], onCreateEvent, onDeleteEvent }) {
  const { lang } = useLanguage();
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '',
    brief: '',
    registrationMethod: '',
    registrationUrl: '',
    imageUrl: '',
  });

  const canManage = canUserManageEvents(user);
  const activeEvent = events[0] || null;

  if (!activeEvent && !canManage) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onCreateEvent(form);
      setForm({ title: '', brief: '', registrationMethod: '', registrationUrl: '', imageUrl: '' });
      setShowCreate(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="bg-[#4285F4] text-white border-b-2 border-[#231f2e] px-4 py-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          {activeEvent ? (
            <button
              type="button"
              onClick={() => setSelectedEvent(activeEvent)}
              className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-start hover:underline cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBBC04] text-[#231f2e] text-[11px] font-black border border-[#231f2e] shrink-0">
                <Megaphone className="w-3 h-3" /> {lang === 'ar' ? 'إيفنت جديد' : 'EVENT'}
              </span>
              <span dir="auto" className="truncate max-w-[70vw] sm:max-w-xl">
                {activeEvent.title} — {lang === 'ar' ? 'اضغط للتفاصيل والتسجيل' : 'Click for details & registration'}
              </span>
            </button>
          ) : (
            <span className="text-xs font-bold opacity-90">
              {lang === 'ar' ? 'لا توجد فعاليات منشورة حالياً' : 'No active events announced'}
            </span>
          )}

          {canManage && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="px-2.5 py-1 rounded-lg bg-[#FBBC04] text-[#231f2e] border border-[#231f2e] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> {lang === 'ar' ? 'نشر إيفنت' : 'New Event'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Event Details Modal */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="paper-card w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-xl" dir="auto">{selectedEvent.title}</h3>
              <div className="flex items-center gap-1.5">
                {canManage && onDeleteEvent && (
                  <button
                    type="button"
                    aria-label="Delete event"
                    onClick={async () => {
                      await onDeleteEvent(selectedEvent.id);
                      setSelectedEvent(null);
                    }}
                    className="paper-btn bg-[#EA4335] text-white p-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setSelectedEvent(null)}
                  className="paper-btn bg-[var(--paper-sm)] p-1.5"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {selectedEvent.imageUrl && (
              <img
                src={
                  /^data:image\/(png|jpe?g|webp);base64,/i.test(selectedEvent.imageUrl)
                    ? selectedEvent.imageUrl
                    : safeHttpUrl(selectedEvent.imageUrl)
                }
                alt={selectedEvent.title}
                className="w-full max-h-60 object-cover rounded-xl border-2 border-[var(--ink)]"
              />
            )}

            <div className="space-y-2 text-sm">
              <p className="font-semibold leading-relaxed text-[var(--ink)]" dir="auto">
                {selectedEvent.brief}
              </p>
              <div className="p-3 rounded-xl bg-[var(--paper)] border border-[var(--ink)] text-xs">
                <div className="font-extrabold text-[var(--mute)] mb-1">
                  {lang === 'ar' ? 'طريقة التسجيل' : 'How to Register'}
                </div>
                <div className="font-bold" dir="auto">{selectedEvent.registrationMethod}</div>
              </div>
            </div>

            {selectedEvent.registrationUrl && (
              <div className="flex justify-end">
                <a
                  href={safeHttpUrl(selectedEvent.registrationUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="paper-btn bg-[#34A853] text-white px-4 py-2 text-sm inline-flex items-center gap-1.5"
                >
                  {lang === 'ar' ? 'انضم الآن (Join Us)' : 'Join Us'}
                  <ExternalLink className="w-4 h-4 rtl:-scale-x-100" />
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Event Modal (Chapter Lead / HR Lead / Branding Lead) */}
      {showCreate && canManage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="paper-card w-full max-w-lg p-5 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#4285F4]" />
                {lang === 'ar' ? 'إنشاء إيفنت جديد' : 'Create Chapter Event'}
              </h3>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowCreate(false)}
                className="paper-btn bg-[var(--paper-sm)] p-1.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  {lang === 'ar' ? 'اسم الإيفنت' : 'Event Name'} *
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  {lang === 'ar' ? 'نبذة عن الإيفنت' : 'Brief'} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={form.brief}
                  onChange={(e) => setForm({ ...form, brief: e.target.value })}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  {lang === 'ar' ? 'طرق التسجيل' : 'Registration Method'} *
                </label>
                <input
                  required
                  value={form.registrationMethod}
                  onChange={(e) => setForm({ ...form, registrationMethod: e.target.value })}
                  placeholder={lang === 'ar' ? 'مثال: التسجيل عبر فورم جوجل قبل يوم الخميس' : 'e.g. Fill out the Google Form before Thursday'}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  {lang === 'ar' ? 'رابط فورم التسجيل' : 'Registration Form URL'} *
                </label>
                <input
                  required
                  type="url"
                  dir="ltr"
                  placeholder="https://forms.gle/..."
                  value={form.registrationUrl}
                  onChange={(e) => setForm({ ...form, registrationUrl: e.target.value })}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold mb-1">
                  {lang === 'ar' ? 'رابط صورة الإيفنت (اختياري)' : 'Event Image URL (optional)'}
                </label>
                <input
                  type="url"
                  dir="ltr"
                  placeholder="https://..."
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="paper-btn bg-[var(--paper-sm)] px-4 py-1.5 text-sm"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="paper-btn bg-[#34A853] text-white px-4 py-1.5 text-sm"
                >
                  {saving ? (lang === 'ar' ? 'جاري النشر...' : 'Publishing...') : (lang === 'ar' ? 'نشر الإيفنت' : 'Publish Event')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
