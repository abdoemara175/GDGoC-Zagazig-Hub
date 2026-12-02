import { useState } from 'react';
import { ClipboardList, MessageSquare, Megaphone, ExternalLink, AlertTriangle, Upload, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { safeHttpUrl } from '../utils/urlSafety';
import MaterialsCard from './MaterialsCard';
import BestMembersCard from './BestMembersCard';
import TaskCountdownBadge from './TaskCountdownBadge';

const STATUSES = ['To do', 'In progress', 'Done'];
const SAFE_EXT_RE = /\.(png|jpe?g|webp|pdf|zip|txt|md)$/i;

function getDeadlineWarning(deadlineStr, status) {
  if (!deadlineStr || status === 'Done') return null;
  const end = new Date(`${deadlineStr}T23:59:59`).getTime();
  const diffHours = (end - Date.now()) / (1000 * 60 * 60);
  if (diffHours <= 0) return { level: 'overdue', label: 'Overdue' };
  if (diffHours <= 3) return { level: 'urgent', label: 'Due in < 3h!' };
  if (diffHours <= 24) return { level: 'soon', label: 'Due within 24h' };
  return null;
}

export default function MemberDashboard({ user, track, data, actions }) {
  const { t } = useLanguage();
  const [subLinks, setSubLinks] = useState({});
  const [subErrors, setSubErrors] = useState({});

  const tasks = data.tasks.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const announcements = data.announcements.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const myFeedback = data.feedback.filter((f) => f.trackId === track.id && f.studentId === user.id);
  const bestInfo = data.bestMembers?.[track.id] || { showBestMembers: false, bestMemberIds: [] };
  const bestCoreInfo = data.bestCoreTeam?.[track.id] || { showBestMembers: false, bestMemberIds: [] };

  const getProgress = (taskId) =>
    data.progress.find((x) => x.taskId === taskId && x.studentId === user.id) || {
      status: 'To do',
      submissionLink: '',
      submissionFileName: '',
    };

  const handleSafeSubmit = async (task, statusOverride) => {
    const curr = getProgress(task.id);
    const link = (subLinks[task.id] ?? curr.submissionLink ?? '').trim();
    if (link && !/^https?:\/\//i.test(link)) {
      setSubErrors((p) => ({ ...p, [task.id]: 'Link must start with http:// or https://' }));
      return;
    }
    setSubErrors((p) => ({ ...p, [task.id]: '' }));
    await actions.setProgress({
      taskId: task.id,
      trackId: track.id,
      status: statusOverride || curr.status,
      submissionLink: link,
      submissionFileName: curr.submissionFileName || '',
    });
  };

  const handleSafeFile = async (task, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!SAFE_EXT_RE.test(file.name) || file.size > 2 * 1024 * 1024) {
      setSubErrors((p) => ({
        ...p,
        [task.id]: 'Shield: Allowed types (PNG, JPG, PDF, ZIP, TXT, MD) up to 2MB only.',
      }));
      return;
    }
    setSubErrors((p) => ({ ...p, [task.id]: '' }));
    const curr = getProgress(task.id);
    await actions.setProgress({
      taskId: task.id,
      trackId: track.id,
      status: curr.status === 'To do' ? 'In progress' : curr.status,
      submissionLink: subLinks[task.id] ?? curr.submissionLink ?? '',
      submissionFileName: file.name,
    });
  };

  return (
    <div className="space-y-5">
      <div className="paper-card p-4 flex items-center gap-3">
        <img
          src={`${import.meta.env.BASE_URL}${track.image}`}
          alt={track.name}
          className="w-12 h-12 rounded-full object-cover border-2 border-[var(--ink)]"
        />
        <div>
          <h2 className="font-display text-2xl" style={{ color: track.color }}>
            {track.name}
          </h2>
          <p className="text-xs font-bold text-[var(--mute)]">{t('studentNote')}</p>
        </div>
      </div>

      {(bestInfo.showBestMembers || bestCoreInfo.showBestMembers || Object.keys(data.bestMembers || {}).length > 0) && (
        <div className="grid lg:grid-cols-2 gap-4">
          {bestInfo.showBestMembers && (
            <BestMembersCard
              trackId={track.id}
              bestInfo={bestInfo}
              allBestMap={data.bestMembers || {}}
              members={[]}
              canEdit={false}
              variant="members"
            />
          )}
          {bestCoreInfo.showBestMembers && (
            <BestMembersCard
              trackId={track.id}
              bestInfo={bestCoreInfo}
              allBestMap={data.bestCoreTeam || {}}
              members={[]}
              canEdit={false}
              variant="core"
            />
          )}
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <section className="paper-card p-5 lg:col-span-2 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 border-b-2 border-dashed border-[var(--ink)]/20 pb-2.5">
            <ClipboardList className="w-5 h-5 text-[#4285F4]" />
            {t('tasks')}
          </h3>

          {tasks.length === 0 ? (
            <p className="text-sm font-bold text-[var(--mute)]">{t('noTasks')}</p>
          ) : (
            tasks.map((task) => {
              const prog = getProgress(task.id);
              const currentStatus = prog.status;
              const warn = getDeadlineWarning(task.deadline, currentStatus);

              return (
                <div key={task.id} className="paper-card-sm p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-base">{task.title}</h4>
                      <p className="text-sm text-[var(--mute)]" dir="auto">{task.description}</p>
                      {task.imageUrl && (
                        <img
                          src={task.imageUrl}
                          alt={task.title}
                          className="mt-2 max-h-48 rounded-xl border-2 border-[var(--ink)] object-contain"
                        />
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[var(--paper)] text-[var(--ink)] border border-[var(--ink)]">
                        📅 {task.deadline}
                      </span>
                      <TaskCountdownBadge deadline={task.deadline} />
                      {warn && (
                        <span
                          className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border border-[var(--ink)] inline-flex items-center gap-1 ${
                            warn.level === 'soon'
                              ? 'bg-[#FBBC04] text-[#231f2e]'
                              : 'bg-[#EA4335] text-white'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" /> {warn.label}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Safe Submission Bar (Link + Shielded File) */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="url"
                      dir="ltr"
                      placeholder={t('submissionLink')}
                      value={subLinks[task.id] ?? prog.submissionLink ?? ''}
                      onChange={(e) => setSubLinks({ ...subLinks, [task.id]: e.target.value })}
                      className="flex-1 min-w-[180px] border border-[var(--ink)] rounded-lg px-2.5 py-1 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => handleSafeSubmit(task)}
                      className="paper-btn bg-[#4285F4] text-white px-2.5 py-1 text-xs"
                    >
                      {t('save')}
                    </button>
                    <label className="paper-btn bg-[var(--paper)] text-[var(--ink)] px-2.5 py-1 text-xs inline-flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{prog.submissionFileName || 'File'}</span>
                      <input type="file" className="hidden" onChange={(e) => handleSafeFile(task, e)} />
                    </label>
                    <ShieldCheck className="w-4 h-4 text-[#34A853]" title="Safe File Shield Active" />
                  </div>
                  {subErrors[task.id] && (
                    <p className="text-xs font-extrabold text-[#EA4335]">{subErrors[task.id]}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="inline-flex border-2 border-[var(--ink)] rounded-xl overflow-hidden">
                      {STATUSES.map((st) => {
                        const active = currentStatus === st;
                        const label =
                          st === 'To do'
                            ? t('statusTodo')
                            : st === 'In progress'
                            ? t('statusDoing')
                            : t('statusDone');
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => handleSafeSubmit(task, st)}
                            className={`px-3 py-1 text-xs font-extrabold border-e last:border-e-0 border-[var(--ink)] ${
                              active ? 'bg-[#34A853] text-white' : 'bg-[var(--paper-sm)] text-[var(--ink)]'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex gap-2">
                      {(task.links || []).map((u) => (
                        <a
                          key={u}
                          href={safeHttpUrl(u)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="paper-btn bg-[var(--paper)] text-[var(--ink)] px-2.5 py-1 text-xs inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" /> Resource
                        </a>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        <div className="space-y-5">
          {announcements.length > 0 && (
            <section className="paper-card p-5 space-y-3">
              <h3 className="font-display text-lg flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#FBBC04]" />
                {t('announcements')}
              </h3>
              {announcements.map((a) => (
                <div key={a.id} className="paper-card-sm p-3">
                  <div className="font-extrabold text-sm">{a.title}</div>
                  <p className="text-xs text-[var(--mute)]" dir="auto">{a.body}</p>
                  {a.authorName && (
                    <div className="text-[10px] font-bold text-[var(--mute)] mt-1">
                      {a.authorName}
                      {a.authorRole ? ` · ${a.authorRole}` : ''}
                      {a.authorTrack ? ` · ${a.authorTrack}` : ''}
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          <MaterialsCard
            user={user}
            trackId={track.id}
            materials={data.materials || []}
            canEdit={false}
          />

          <section className="paper-card p-5 space-y-3">
            <h3 className="font-display text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#34A853]" />
              {t('feedback')}
            </h3>
            {myFeedback.length === 0 ? (
              <p className="text-xs font-bold text-[var(--mute)]">{t('noFeedback')}</p>
            ) : (
              myFeedback.map((f) => (
                <div key={f.id} className="paper-card-sm p-3 border-s-4 border-s-[#34A853]">
                  <div className="text-xs font-extrabold text-[#34A853]">{f.authorName}</div>
                  <p className="text-xs mt-1" dir="auto">{f.text}</p>
                </div>
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
