import { useState } from 'react';
import { Plus, Trash2, Megaphone, ClipboardList, Info } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import MaterialsCard from './MaterialsCard';
import BestMembersCard from './BestMembersCard';
import TaskCountdownBadge from './TaskCountdownBadge';

export default function CoreTeamDashboard({ user, track, data, actions }) {
  const { t } = useLanguage();
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', links: '', deadline: '' });
  const [annForm, setAnnForm] = useState({ title: '', body: '' });

  const tasks = data.tasks.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const announcements = data.announcements.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const trackMembers = (data.users || []).filter(
    (u) => u.role === 'member' && (u.trackIds || []).includes(track.id)
  );
  const bestInfo = data.bestMembers?.[track.id] || { showBestMembers: false, bestMemberIds: [] };
  const bestCoreInfo = data.bestCoreTeam?.[track.id] || { showBestMembers: false, bestMemberIds: [] };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const links = taskForm.links
      .split(/\s+/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s));
    await actions.createTask({ ...taskForm, links, trackId: track.id });
    setTaskForm({ title: '', description: '', links: '', deadline: '' });
    setShowTaskForm(false);
  };

  const handleCreateAnn = async (e) => {
    e.preventDefault();
    await actions.addAnnouncement({ ...annForm, trackId: track.id });
    setAnnForm({ title: '', body: '' });
    setShowAnnForm(false);
  };

  return (
    <div className="space-y-5">
      <div className="paper-card p-4 bg-[#fff8dc] dark:bg-[#2a2438] border-s-8 border-s-[#FBBC04] flex items-center gap-3">
        <Info className="w-5 h-5 text-[#e8a317] shrink-0" />
        <p className="text-sm font-bold">{t('coreTeamNote')}</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <BestMembersCard
          trackId={track.id}
          bestInfo={bestInfo}
          allBestMap={data.bestMembers || {}}
          members={trackMembers}
          canEdit={true}
          variant="members"
          onSave={actions.saveBestMembers}
        />
        {bestCoreInfo.showBestMembers && (bestCoreInfo.bestMemberIds || []).length > 0 && (
          <BestMembersCard
            trackId={track.id}
            bestInfo={bestCoreInfo}
            allBestMap={data.bestCoreTeam || {}}
            members={(data.users || []).filter((u) => u.role === 'core_team' && (u.trackIds || []).includes(track.id))}
            canEdit={false}
            variant="core"
          />
        )}
      </div>

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <section className="paper-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#231f2e]/20 pb-3">
            <h3 className="font-display text-xl flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#4285F4]" />
              {track.name} · {t('tasks')}
            </h3>
            <button
              type="button"
              onClick={() => setShowTaskForm((v) => !v)}
              className="paper-btn bg-[#4285F4] text-white px-3 py-1.5 text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> {t('addTask')}
            </button>
          </div>

          {showTaskForm && (
            <form onSubmit={handleCreateTask} className="paper-card-sm p-4 space-y-3 bg-[#fffdf0]">
              <input
                required
                placeholder={t('title')}
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
              />
              <textarea
                placeholder={t('description')}
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
              />
              <div className="grid sm:grid-cols-2 gap-3">
                <input
                  type="date"
                  required
                  value={taskForm.deadline}
                  onChange={(e) => setTaskForm({ ...taskForm, deadline: e.target.value })}
                  className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
                />
                <input
                  dir="ltr"
                  placeholder="https://..."
                  value={taskForm.links}
                  onChange={(e) => setTaskForm({ ...taskForm, links: e.target.value })}
                  className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
                />
              </div>
              <button type="submit" className="paper-btn bg-[#34A853] text-white px-4 py-1.5 text-xs">
                {t('save')}
              </button>
            </form>
          )}

          {tasks.length === 0 ? (
            <p className="text-sm font-bold text-[var(--mute)]">{t('noTasks')}</p>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className="paper-card-sm p-4 flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 break-words">
                  <h4 className="font-extrabold text-base" dir="auto">{task.title}</h4>
                  <p className="text-sm text-[var(--mute)]" dir="auto">{task.description}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <span className="text-xs font-bold text-[var(--mute)]">📅 {task.deadline}</span>
                    <TaskCountdownBadge deadline={task.deadline} />
                  </div>
                </div>
                {task.createdBy === user.id && (
                  <button
                    type="button"
                    aria-label={t('delete')}
                    onClick={() => actions.deleteTask(task.id)}
                    className="paper-btn bg-[#EA4335] text-white p-1.5 shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))
          )}
        </section>

        <div className="space-y-5">
          <section className="paper-card p-5 space-y-3">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#231f2e]/20 pb-2.5">
            <h3 className="font-display text-lg flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-[#FBBC04]" />
              {t('announcements')}
            </h3>
            <button
              type="button"
              aria-label={t('addAnnouncement')}
              onClick={() => setShowAnnForm((v) => !v)}
              className="paper-btn bg-[#FBBC04] text-[#231f2e] px-2.5 py-1 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {showAnnForm && (
            <form onSubmit={handleCreateAnn} className="space-y-2 bg-white p-3 rounded-xl border border-[#231f2e]">
              <input
                required
                placeholder={t('title')}
                value={annForm.title}
                onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                className="w-full border border-[#231f2e] rounded-lg px-2.5 py-1.5 text-xs font-bold"
              />
              <textarea
                required
                placeholder={t('description')}
                value={annForm.body}
                onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
                className="w-full border border-[#231f2e] rounded-lg px-2.5 py-1.5 text-xs"
              />
              <button type="submit" className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs">
                {t('save')}
              </button>
            </form>
          )}
          {announcements.length === 0 ? (
            <p className="text-xs font-bold text-[var(--mute)]">{t('noAnnouncements')}</p>
          ) : (
            announcements.map((a) => (
              <div key={a.id} className="paper-card-sm p-3">
                <div className="font-extrabold text-sm" dir="auto">{a.title}</div>
                <p className="text-xs text-[var(--mute)]" dir="auto">{a.body}</p>
                {a.authorName && (
                  <div className="text-[10px] font-bold text-[var(--mute)] mt-1">
                    {a.authorName}
                    {a.authorRole ? ` · ${a.authorRole}` : ''}
                    {a.authorTrack ? ` · ${a.authorTrack}` : ''}
                  </div>
                )}
              </div>
            ))
          )}
          </section>

          <MaterialsCard
            user={user}
            trackId={track.id}
            materials={data.materials || []}
            canEdit={true}
            onAdd={actions.addMaterial}
            onDelete={actions.deleteMaterial}
          />
        </div>
      </div>
    </div>
  );
}
