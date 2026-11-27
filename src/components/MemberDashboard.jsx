import { ClipboardList, MessageSquare, Megaphone, ExternalLink } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

const STATUSES = ['To do', 'In progress', 'Done'];

export default function MemberDashboard({ user, track, data, actions }) {
  const { t } = useLanguage();
  const tasks = data.tasks.filter((x) => x.trackId === track.id);
  const announcements = data.announcements.filter((x) => x.trackId === track.id);
  const myFeedback = data.feedback.filter((f) => f.trackId === track.id && f.studentId === user.id);

  const getStatus = (taskId) => {
    const p = data.progress.find((x) => x.taskId === taskId && x.studentId === user.id);
    return p?.status || 'To do';
  };

  return (
    <div className="space-y-5">
      <div className="paper-card p-4 flex items-center gap-3">
        <img
          src={`${import.meta.env.BASE_URL}${track.image}`}
          alt={track.name}
          className="w-12 h-12 rounded-xl object-cover border-2 border-[#231f2e]"
        />
        <div>
          <h2 className="font-display text-2xl" style={{ color: track.color }}>
            {track.name}
          </h2>
          <p className="text-xs font-bold text-[#6b6478]">{t('studentNote')}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <section className="paper-card p-5 lg:col-span-2 space-y-3">
          <h3 className="font-display text-xl flex items-center gap-2 border-b-2 border-dashed border-[#231f2e]/20 pb-2.5">
            <ClipboardList className="w-5 h-5 text-[#4285F4]" />
            {t('tasks')}
          </h3>

          {tasks.length === 0 ? (
            <p className="text-sm font-bold text-[#6b6478]">{t('noTasks')}</p>
          ) : (
            tasks.map((task) => {
              const currentStatus = getStatus(task.id);
              return (
                <div key={task.id} className="paper-card-sm p-4 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-extrabold text-base">{task.title}</h4>
                      <p className="text-sm text-[#6b6478]" dir="auto">{task.description}</p>
                    </div>
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-[#f3ede2] border border-[#231f2e]">
                      📅 {task.deadline}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="inline-flex border-2 border-[#231f2e] rounded-xl overflow-hidden">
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
                            onClick={() =>
                              actions.setProgress({ taskId: task.id, trackId: track.id, status: st })
                            }
                            className={`px-3 py-1 text-xs font-extrabold border-e last:border-e-0 border-[#231f2e] ${
                              active ? 'bg-[#34A853] text-white' : 'bg-white'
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
                          href={u}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="paper-btn bg-white px-2.5 py-1 text-xs inline-flex items-center gap-1"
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
          <section className="paper-card p-5 space-y-3">
            <h3 className="font-display text-lg flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FBBC04]" />
              {t('announcements')}
            </h3>
            {announcements.length === 0 ? (
              <p className="text-xs font-bold text-[#6b6478]">{t('noAnnouncements')}</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="paper-card-sm p-3">
                  <div className="font-extrabold text-sm">{a.title}</div>
                  <p className="text-xs text-[#6b6478]" dir="auto">{a.body}</p>
                </div>
              ))
            )}
          </section>

          <section className="paper-card p-5 space-y-3">
            <h3 className="font-display text-lg flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#34A853]" />
              {t('feedback')}
            </h3>
            {myFeedback.length === 0 ? (
              <p className="text-xs font-bold text-[#6b6478]">{t('noFeedback')}</p>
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
