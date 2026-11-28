import { useState } from 'react';
import { Award, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function BestMembersCard({
  trackId,
  bestInfo = { showBestMembers: false, bestMemberIds: [] },
  members = [],
  canEdit = false,
  onSave,
}) {
  const { t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [show, setShow] = useState(Boolean(bestInfo.showBestMembers));
  const [selected, setSelected] = useState(bestInfo.bestMemberIds || []);

  const toggleMember = (id) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const handleSave = async () => {
    await onSave(trackId, { showBestMembers: show, bestMemberIds: selected });
    setEditing(false);
  };

  const pickedMembers = members.filter((m) => (bestInfo.bestMemberIds || []).includes(m.id));

  return (
    <section className="paper-card p-4 border-s-8 border-s-[#FBBC04]">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-[#e8a317]" />
            {t('bestMembers')}
          </h3>
          <p className="text-xs font-bold text-[#6b6478]">{t('bestMembersHint')}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold px-2.5 py-1 rounded-full border border-[#231f2e] bg-white flex items-center gap-1">
            {bestInfo.showBestMembers ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#34A853]" /> {t('showBestMembers')}
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#6b6478]" /> {t('hideBestMembers')}
              </>
            )}
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => {
                setShow(Boolean(bestInfo.showBestMembers));
                setSelected(bestInfo.bestMemberIds || []);
                setEditing((v) => !v);
              }}
              className="paper-btn bg-[#FBBC04] text-[#231f2e] px-3 py-1 text-xs"
            >
              {t('edit')}
            </button>
          )}
        </div>
      </div>

      {!editing ? (
        pickedMembers.length > 0 && bestInfo.showBestMembers ? (
          <div className="grid sm:grid-cols-2 gap-2.5">
            {pickedMembers.map((m, idx) => (
              <div
                key={m.id}
                className="paper-card-sm px-3.5 py-2.5 flex items-center justify-between bg-[#fffdf0]"
              >
                <div>
                  <span className="text-xs font-extrabold text-[#e8a317]">#{idx + 1} Best Member</span>
                  <div className="font-extrabold text-sm">{m.name}</div>
                </div>
                <Award className="w-5 h-5 text-[#e8a317]" />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs font-bold text-[#6b6478]">
            {bestInfo.showBestMembers ? '—' : t('hideBestMembers')}
          </p>
        )
      ) : (
        <div className="space-y-3 bg-white p-3.5 rounded-xl border-2 border-[#231f2e]">
          <label className="flex items-center gap-2 text-sm font-extrabold cursor-pointer">
            <input
              type="checkbox"
              checked={show}
              onChange={(e) => setShow(e.target.checked)}
              className="w-4 h-4 accent-[#34A853]"
            />
            {t('showBestMembers')}
          </label>

          <div>
            <p className="text-xs font-bold text-[var(--mute)] mb-2">{t('pickBestMembers')} ({selected.length}/5)</p>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const active = selected.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMember(m.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[var(--ink)] ${
                      active ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper)] text-[var(--ink)]'
                    }`}
                  >
                    {m.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="paper-btn bg-white px-3 py-1 text-xs"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs"
            >
              {t('save')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
