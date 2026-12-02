import { useEffect, useState } from 'react';
import { Video, Calendar, Clock, Plus, ExternalLink, Star, CheckCircle2, Timer, Lock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACK_MAP } from '../config/tracks';
import { safeHttpUrl } from '../utils/urlSafety';
import { isManagerialCoreAsMember } from '../utils/roleAccess';
import { validateSessionForm } from '../utils/formValidation';
import { formatCountdown, getSessionState } from '../utils/countdown';

const ROLE_OPTIONS = [
  { id: 'lead', label: 'Lead' },
  { id: 'co_lead', label: 'Co-Lead' },
  { id: 'core_team', label: 'Core Team' },
  { id: 'member', label: 'Members' },
];

function StarPicker({ label, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-extrabold">{label}</span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`p-1 rounded ${n <= value ? 'text-[#FBBC04]' : 'text-neutral-300'}`}
            aria-label={`${label} ${n}`}
          >
            <Star className="w-4 h-4 fill-current" />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function SessionsTab({
  user,
  sessions,
  sessionFeedback = [],
  allowedTracks,
  onAddSession,
  onRateSession,
}) {
  const { lang, t } = useLanguage();
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const [sessionErr, setSessionErr] = useState('');
  const [ratingSessionId, setRatingSessionId] = useState(null);
  const [evalForm, setEvalForm] = useState({
    contentRating: 5,
    instructorRating: 5,
    interactionRating: 5,
    comment: '',
  });

  const defaultRoles =
    user.role === 'core_team'
      ? ['member']
      : user.role === 'lead' || user.role === 'co_lead'
      ? ['core_team', 'member']
      : ['all'];

  const [form, setForm] = useState({
    trackId: user.role === 'high_board' ? 'general' : allowedTracks[0]?.id || 'ai',
    title: '',
    link: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '20:00',
    endTime: '22:00',
    targetRoles: defaultRoles,
  });

  const canAdd = user.role !== 'member' && !isManagerialCoreAsMember(user);
  const isBoard = user.role === 'high_board';
  const generalSessions = sessions.filter((s) => s.trackId === 'general');
  const trackSessions = sessions.filter((s) => s.trackId !== 'general');

  const selectableRoles =
    isBoard
      ? ROLE_OPTIONS
      : user.role === 'lead' || user.role === 'co_lead'
      ? ROLE_OPTIONS.filter((r) => r.id === 'core_team' || r.id === 'member')
      : ROLE_OPTIONS.filter((r) => r.id === 'member');

  const toggleRole = (roleId) => {
    setForm((prev) => {
      const curr = prev.targetRoles.filter((r) => r !== 'all');
      const next = curr.includes(roleId) ? curr.filter((r) => r !== roleId) : [...curr, roleId];
      return { ...prev, targetRoles: next.length ? next : ['all'] };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSessionErr('');
    const check = validateSessionForm(form, lang);
    if (!check.ok) {
      setSessionErr(check.error);
      return;
    }
    await onAddSession({ ...form, link: check.link });
    setForm((prev) => ({ ...prev, title: '', link: '' }));
    setShowForm(false);
  };

  const handleRateSubmit = async (e, sessionId) => {
    e.preventDefault();
    await onRateSession({ sessionId, ...evalForm });
    setRatingSessionId(null);
    setEvalForm({ contentRating: 5, instructorRating: 5, interactionRating: 5, comment: '' });
  };

  const renderSessionCard = (s, accentColor) => {
    const myEval = sessionFeedback.find((ev) => ev.sessionId === s.id && ev.authorId === user.id);
    const allEvals = sessionFeedback.filter((ev) => ev.sessionId === s.id);
    const isRating = ratingSessionId === s.id;

    return (
      <div key={s.id} className="paper-card-sm p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-1.5 mb-1">
            {s.trackId !== 'general' && (
              <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper)]">
                {TRACK_MAP[s.trackId]?.name || s.trackId}
              </span>
            )}
            {s.targetRoles && !s.targetRoles.includes('all') && (
              <span className="inline-block text-[11px] font-extrabold px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[#FBBC04] text-[#231f2e]">
                {s.targetRoles.join(', ')}
              </span>
            )}
          </div>
          <h4 className="font-extrabold text-base">{s.title}</h4>
          <div className="flex items-center gap-3 text-xs font-bold text-[var(--mute)] mt-1">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {s.date}</span>
            {(s.startTime || s.time) && (
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {s.startTime || s.time}{s.endTime ? ` → ${s.endTime}` : ''}
              </span>
            )}
          </div>
          {s.authorName && (
            <div className="text-[11px] font-bold text-[var(--mute)] mt-1">
              {s.authorName}
              {s.authorRole ? ` · ${s.authorRole}` : ''}
              {s.authorTrack ? ` · ${s.authorTrack}` : ''}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(() => {
            const st = getSessionState(s, nowMs);
            return (
              <>
                {st.status === 'upcoming' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] bg-amber-100 text-[#231f2e]">
                    <Timer className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'يبدأ خلال' : 'Starts in'} {formatCountdown(st.remainingMs)}
                  </span>
                )}
                {st.status === 'starting_soon' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] bg-green-100 text-[#34A853]">
                    <Timer className="w-3.5 h-3.5" />
                    {lang === 'ar' ? 'يبدأ خلال' : 'Starting in'} {formatCountdown(st.remainingMs)}
                  </span>
                )}
                {st.status === 'live' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] bg-[#EA4335] text-white">
                    <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    {lang === 'ar' ? 'مباشر الآن' : 'LIVE NOW'} · {formatCountdown(st.remainingMs)}
                  </span>
                )}
                {st.status === 'ended' && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] bg-[var(--paper)] text-[var(--mute)]">
                    {lang === 'ar' ? 'انتهى السيشن' : 'Session Ended'}
                  </span>
                )}

                {st.linkEnabled ? (
                  <a
                    href={safeHttpUrl(s.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-btn text-white px-3 py-1.5 text-xs inline-flex items-center gap-1.5"
                    style={{ backgroundColor: accentColor }}
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Google Meet
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="paper-btn bg-[var(--paper)] text-[var(--mute)] px-3 py-1.5 text-xs inline-flex items-center gap-1.5 opacity-70"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    {st.status === 'ended'
                      ? lang === 'ar'
                        ? 'الرابط مغلق'
                        : 'Link Closed'
                      : lang === 'ar'
                      ? 'يفتح قبل السيشن بـ 5 دقائق'
                      : 'Opens 5m before session'}
                  </button>
                )}
              </>
            );
          })()}

          {!isBoard && !myEval && (
            <button
              type="button"
              onClick={() => setRatingSessionId(isRating ? null : s.id)}
              className="paper-btn bg-[#FBBC04] text-[#231f2e] px-3 py-1.5 text-xs inline-flex items-center gap-1"
            >
              <Star className="w-3.5 h-3.5" /> {t('rateSession')}
            </button>
          )}

          {myEval && (
            <span className="text-xs font-extrabold text-[#34A853] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> {t('evalSubmitted')}
            </span>
          )}
        </div>

        {isRating && (
          <form onSubmit={(e) => handleRateSubmit(e, s.id)} className="p-3 rounded-xl bg-[var(--paper)] border-2 border-[var(--ink)] space-y-2.5">
            <p className="text-[11px] font-bold text-[#4285F4] leading-snug">{t('evalPrivacyNote')}</p>
            <StarPicker
              label={t('evalContent')}
              value={evalForm.contentRating}
              onChange={(v) => setEvalForm({ ...evalForm, contentRating: v })}
            />
            <StarPicker
              label={t('evalInstructor')}
              value={evalForm.instructorRating}
              onChange={(v) => setEvalForm({ ...evalForm, instructorRating: v })}
            />
            <StarPicker
              label={t('evalInteraction')}
              value={evalForm.interactionRating}
              onChange={(v) => setEvalForm({ ...evalForm, interactionRating: v })}
            />
            <textarea
              placeholder={t('evalComment')}
              value={evalForm.comment}
              onChange={(e) => setEvalForm({ ...evalForm, comment: e.target.value })}
              className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs bg-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setRatingSessionId(null)} className="paper-btn bg-[var(--paper-sm)] px-3 py-1 text-xs">
                {t('cancel')}
              </button>
              <button type="submit" className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs">
                {t('save')}
              </button>
            </div>
          </form>
        )}

        {isBoard && allEvals.length > 0 && (
          <div className="p-3 rounded-xl bg-[var(--paper)] border border-[var(--ink)] space-y-1.5">
            <div className="text-xs font-extrabold text-[#4285F4]">
              {t('sessionEvaluations')} ({allEvals.length})
            </div>
            {allEvals.map((ev) => (
              <div key={ev.id} className="text-xs border-t border-dashed border-[var(--ink)]/20 pt-1.5">
                <div className="font-bold">
                  Content: {ev.contentRating}/5 · Instructor: {ev.instructorRating}/5 · Interaction: {ev.interactionRating}/5
                </div>
                {ev.comment && <p className="text-[var(--mute)] mt-0.5" dir="auto">{ev.comment}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl flex items-center gap-2">
          <Video className="w-6 h-6 text-[#4285F4]" />
          {t('sessionsTab')}
        </h2>
        {canAdd && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="paper-btn bg-[#4285F4] text-white px-4 py-2 text-sm flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            {t('addSession')}
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="paper-card p-5 grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold mb-1">{t('track')}</label>
            <select
              value={form.trackId}
              onChange={(e) => setForm({ ...form, trackId: e.target.value })}
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-bold text-sm"
            >
              {isBoard && <option value="general">General (All Chapter)</option>}
              {allowedTracks.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-extrabold mb-1">{t('title')}</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-semibold text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold mb-1">{t('meetLink')}</label>
            <input
              required
              type="url"
              dir="ltr"
              placeholder="https://meet.google.com/..."
              value={form.link}
              onChange={(e) => setForm({ ...form, link: e.target.value })}
              className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-semibold text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-extrabold mb-1">{t('date')}</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-semibold text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">From</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-semibold text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold mb-1">To</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-white font-semibold text-sm"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-extrabold mb-1.5">{t('targetRoles')}</label>
            <div className="flex flex-wrap gap-2">
              {isBoard && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, targetRoles: ['all'] })}
                  className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[var(--ink)] ${
                    form.targetRoles.includes('all') ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper-sm)]'
                  }`}
                >
                  {t('allRoles')}
                </button>
              )}
              {selectableRoles.map((r) => {
                const active = form.targetRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRole(r.id)}
                    className={`px-3 py-1 rounded-full text-xs font-extrabold border-2 border-[var(--ink)] ${
                      active ? 'bg-[#34A853] text-white' : 'bg-[var(--paper-sm)]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>

          {sessionErr && (
            <p role="alert" className="sm:col-span-2 text-xs font-extrabold text-[#EA4335] bg-red-50 dark:bg-red-950/30 border border-[#EA4335] rounded-lg px-3 py-2">
              {sessionErr}
            </p>
          )}

          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="paper-btn bg-[var(--paper-sm)] px-4 py-1.5 text-sm">
              {t('cancel')}
            </button>
            <button type="submit" className="paper-btn bg-[#34A853] text-white px-4 py-1.5 text-sm">
              {t('save')}
            </button>
          </div>
        </form>
      )}

      <section className="paper-card p-5">
        <h3 className="font-display text-xl mb-3 text-[#4285F4]">{t('generalSessions')}</h3>
        {generalSessions.length === 0 ? (
          <p className="text-sm text-[var(--mute)] font-bold">{t('noSessions')}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {generalSessions.map((s) => renderSessionCard(s, '#34A853'))}
          </div>
        )}
      </section>

      <section className="paper-card p-5">
        <h3 className="font-display text-xl mb-3 text-[#34A853]">{t('trackSessions')}</h3>
        {trackSessions.length === 0 ? (
          <p className="text-sm text-[var(--mute)] font-bold">{t('noSessions')}</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-3">
            {trackSessions.map((s) => renderSessionCard(s, '#4285F4'))}
          </div>
        )}
      </section>
    </div>
  );
}
