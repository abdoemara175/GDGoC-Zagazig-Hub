import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import { TRACKS } from '../config/tracks';
import { useLanguage } from '../context/LanguageContext';
import { generateDefaultPassword } from '../services/demoBackend';

export default function AdminUsersModal({ onClose, onCreateUser }) {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    nationalId: '',
    role: 'member',
    trackIds: ['ai'],
    title: '',
  });
  const [createdInfo, setCreatedInfo] = useState(null);
  const [err, setErr] = useState('');

  const previewPassword = generateDefaultPassword(form.name, form.phone, form.nationalId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    try {
      const res = await onCreateUser(form);
      setCreatedInfo(res);
    } catch (error) {
      setErr(error.message || 'Failed to provision user');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="paper-card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-xl flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-[#4285F4]" />
            {t('addUser')}
          </h3>
          <button type="button" onClick={onClose} className="paper-btn bg-white p-1.5">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-extrabold mb-1">{t('name')}</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('email')}</label>
              <input
                required
                type="email"
                dir="ltr"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('phone')}</label>
              <input
                required
                dir="ltr"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
              />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('nationalId')}</label>
              <input
                required
                dir="ltr"
                value={form.nationalId}
                onChange={(e) => setForm({ ...form, nationalId: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('role')}</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
              >
                <option value="member">Member (Student)</option>
                <option value="core_team">Core Team</option>
                <option value="co_lead">Co-Lead</option>
                <option value="lead">Lead</option>
                <option value="high_board">High Board</option>
              </select>
            </div>
          </div>

          {form.role !== 'high_board' && (
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('track')}</label>
              <select
                value={form.trackIds[0] || 'ai'}
                onChange={(e) => setForm({ ...form, trackIds: [e.target.value] })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
              >
                {TRACKS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="p-3 rounded-xl bg-[#f3ede2] border border-[#231f2e] text-xs">
            <div className="font-extrabold">{t('autoPasswordNote')}</div>
            <div className="mt-1 font-mono font-bold text-[#4285F4]">
              Preview: {previewPassword}
            </div>
          </div>

          {err && <p className="text-xs font-extrabold text-[#ea4335]">{err}</p>}
          {createdInfo && (
            <div className="p-3 rounded-xl bg-green-50 border-2 border-[#34A853] text-xs font-bold">
              Provisioned <b>{createdInfo.user.email}</b> · Initial password:{' '}
              <code>{createdInfo.generatedPassword}</code>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="paper-btn bg-white px-4 py-1.5 text-sm">
              {t('cancel')}
            </button>
            <button type="submit" className="paper-btn bg-[#4285F4] text-white px-4 py-1.5 text-sm">
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
