import { useState } from 'react';
import { Award, Eye, EyeOff, ArrowUp, ArrowDown, Globe } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACKS } from '../config/tracks';

const RANK_LABELS_EN = ['1st', '2nd', '3rd', '4th', '5th'];
const RANK_LABELS_AR = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'];

export default function BestMembersCard({
  trackId,
  bestInfo = { showBestMembers: false, bestMemberIds: [], bestMemberNames: [] },
  allBestMap = {},
  members = [],
  canEdit = false,
  variant = 'members', // 'members' | 'core'
  onSave,
}) {
  const { lang, t } = useLanguage();
  const [editing, setEditing] = useState(false);
  const [showAllModal, setShowAllModal] = useState(false);
  const [show, setShow] = useState(Boolean(bestInfo.showBestMembers));
  const [selected, setSelected] = useState(bestInfo.bestMemberIds || []);

  const isCore = variant === 'core';
  const titleText = isCore
    ? lang === 'ar'
      ? 'أفضل أعضاء الـ Core Team'
      : 'Best Core Team'
    : t('bestMembers');
  const accentColor = isCore ? '#4285F4' : '#e8a317';
  const borderClass = isCore ? 'border-s-[#4285F4]' : 'border-s-[#FBBC04]';
  const badgeBg = isCore ? 'bg-[#4285F4] text-white' : 'bg-[#FBBC04] text-[#231f2e]';
  const rankLabels = lang === 'ar' ? RANK_LABELS_AR : RANK_LABELS_EN;

  const toggleMember = (id) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) return prev;
      return [...prev, id];
    });
  };

  const moveRank = (idx, dir) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= selected.length) return;
    const copy = [...selected];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setSelected(copy);
  };

  const handleSave = async () => {
    const bestMemberNames = selected.map((id) => members.find((m) => m.id === id)?.name || id);
    await onSave(trackId, { showBestMembers: show, bestMemberIds: selected, bestMemberNames });
    setEditing(false);
  };

  // Preserve exact 1st..5th order from bestMemberIds
  const pickedMembers = (bestInfo.bestMemberIds || []).map((id, idx) => {
    const found = members.find((m) => m.id === id);
    const fallbackName = bestInfo.bestMemberNames?.[idx];
    return { id, name: found?.name || fallbackName || id };
  });

  const visibleTracksAll = TRACKS.filter((tr) => {
    const info = allBestMap[tr.id];
    return info?.showBestMembers && (info.bestMemberIds || []).length > 0;
  });

  return (
    <section className={`paper-card p-4 border-s-8 ${borderClass}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h3 className="font-display text-lg flex items-center gap-2">
            <Award className="w-5 h-5" style={{ color: accentColor }} />
            {titleText}
          </h3>
          {canEdit && (
            <p className="text-xs font-bold text-[var(--mute)]">
              {isCore
                ? lang === 'ar'
                  ? 'يحدده الـ Leads والـ High Board والـ HR (حتى 5 بالترتيب)'
                  : 'Managed by Leads, HR & High Board (Top 5 ranked)'
                : lang === 'ar'
                ? 'حتى 5 أعضاء بالترتيب من الأول للخامس'
                : 'Top 5 ranked 1st to 5th'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAllModal((v) => !v)}
            className="paper-btn bg-[var(--paper-sm)] px-2.5 py-1 text-xs inline-flex items-center gap-1"
          >
            <Globe className="w-3.5 h-3.5 text-[#4285F4]" />
            {showAllModal
              ? lang === 'ar' ? 'إخفاء الكل' : 'Close All'
              : lang === 'ar' ? 'عرض كل التراكات' : 'See All Tracks'}
          </button>
          {canEdit && (
            <>
              <span className="text-xs font-extrabold px-2.5 py-1 rounded-full border border-[var(--ink)] bg-[var(--paper-sm)] flex items-center gap-1">
                {bestInfo.showBestMembers ? (
                  <>
                    <Eye className="w-3.5 h-3.5 text-[#34A853]" /> {t('showBestMembers')}
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-[var(--mute)]" /> {t('hideBestMembers')}
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShow(Boolean(bestInfo.showBestMembers));
                  setSelected(bestInfo.bestMemberIds || []);
                  setEditing((v) => !v);
                }}
                className={`paper-btn px-3 py-1 text-xs ${badgeBg}`}
              >
                {t('edit')}
              </button>
            </>
          )}
        </div>
      </div>

      {!editing ? (
        pickedMembers.length > 0 && bestInfo.showBestMembers ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pickedMembers.map((m, idx) => (
              <div
                key={m.id}
                className="paper-card-sm px-3.5 py-2.5 flex items-center justify-between bg-[var(--paper-sm)]"
              >
                <div className="min-w-0">
                  <span className="text-xs font-extrabold" style={{ color: accentColor }}>
                    #{idx + 1} · {rankLabels[idx] || `#${idx + 1}`}
                  </span>
                  <div className="font-extrabold text-sm truncate">{m.name}</div>
                </div>
                <Award className="w-5 h-5 shrink-0" style={{ color: accentColor }} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs font-bold text-[var(--mute)]">
            {bestInfo.showBestMembers ? '—' : t('hideBestMembers')}
          </p>
        )
      ) : (
        <div className="space-y-3 bg-[var(--paper-sm)] p-3.5 rounded-xl border-2 border-[var(--ink)]">
          <label className="flex items-center gap-2 text-sm font-extrabold cursor-pointer">
            <input
              type="checkbox"
              checked={show}
              onChange={(e) => setShow(e.target.checked)}
              className="w-4 h-4 accent-[#34A853]"
            />
            {isCore
              ? lang === 'ar'
                ? 'إظهار أفضل الـ Core Team في التراك'
                : 'Show Best Core Team in Track'
              : t('showBestMembers')}
          </label>

          {selected.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-[var(--mute)]">
                {lang === 'ar' ? 'الترتيب المختار (من 1 إلى 5):' : 'Selected Ranking (1st to 5th):'}
              </div>
              {selected.map((id, idx) => {
                const m = members.find((x) => x.id === id);
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--ink)] bg-[var(--paper)]"
                  >
                    <span className="text-xs font-extrabold">
                      <span style={{ color: accentColor }}>#{idx + 1} ({rankLabels[idx]})</span> · {m?.name || id}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveRank(idx, -1)}
                        className="p-1 rounded border border-[var(--ink)] disabled:opacity-30"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === selected.length - 1}
                        onClick={() => moveRank(idx, 1)}
                        className="p-1 rounded border border-[var(--ink)] disabled:opacity-30"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <p className="text-xs font-bold text-[var(--mute)] mb-2">
              {isCore
                ? lang === 'ar'
                  ? 'اختر حتى 5 من الـ Core Team'
                  : 'Select up to 5 Best Core Team'
                : t('pickBestMembers')}{' '}
              ({selected.length}/5)
            </p>
            <div className="flex flex-wrap gap-2">
              {members.map((m) => {
                const active = selected.includes(m.id);
                const rankIdx = selected.indexOf(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMember(m.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[var(--ink)] ${
                      active ? badgeBg : 'bg-[var(--paper)] text-[var(--ink)]'
                    }`}
                  >
                    {active ? `#${rankIdx + 1} ` : ''}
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
              className="paper-btn bg-[var(--paper)] px-3 py-1 text-xs"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="paper-btn bg-[#34A853] text-white px-4 py-1 text-xs"
            >
              {t('save')}
            </button>
          </div>
        </div>
      )}

      {showAllModal && (
        <div className="mt-4 pt-3 border-t-2 border-dashed border-[var(--ink)]/20 space-y-3">
          <div className="font-display text-sm flex items-center gap-1.5">
            <Globe className="w-4 h-4 text-[#4285F4]" />
            {titleText} — {lang === 'ar' ? 'جميع التراكات' : 'All Tracks'}
          </div>
          {visibleTracksAll.length === 0 ? (
            <p className="text-xs font-bold text-[var(--mute)]">
              {lang === 'ar' ? 'لا توجد ترشيحات معلنة في التراكات الأخرى بعد.' : 'No announced winners across tracks yet.'}
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {visibleTracksAll.map((tr) => {
                const info = allBestMap[tr.id];
                return (
                  <div key={tr.id} className="paper-card-sm p-3 space-y-1.5 bg-[var(--paper)]">
                    <div className="font-extrabold text-xs" style={{ color: tr.color }}>
                      {tr.name}
                    </div>
                    {(info.bestMemberIds || []).map((id, idx) => (
                      <div key={id} className="text-xs font-bold flex items-center gap-1.5">
                        <span className="font-extrabold" style={{ color: accentColor }}>
                          #{idx + 1}
                        </span>
                        <span>{info.bestMemberNames?.[idx] || id}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
