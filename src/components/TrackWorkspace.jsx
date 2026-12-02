import { useState } from 'react';
import { Plus, Trash2, Megaphone, MessageSquare, ClipboardList, ExternalLink, Users } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { TRACKS } from '../config/tracks';
import { BRANDING_SUBTRACKS } from '../utils/roleAccess';
import BestMembersCard from './BestMembersCard';
import ApprovalPanel from './ApprovalPanel';
import MaterialsCard from './MaterialsCard';
import TaskCountdownBadge from './TaskCountdownBadge';
import { safeHttpUrl } from '../utils/urlSafety';

export default function TrackWorkspace({ user, track, data, actions }) {
  const { t } = useLanguage();
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showAnnForm, setShowAnnForm] = useState(false);
  const [showFbForm, setShowFbForm] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState(null);

  const [taskForm, setTaskForm] = useState({ title: '', description: '', links: '', deadline: '', imageUrl: '' });
  const [annForm, setAnnForm] = useState({ title: '', body: '', kind: 'update' });
  const [fbForm, setFbForm] = useState({ taskId: '', studentId: '', text: '' });

  const tasks = data.tasks.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const announcements = data.announcements.filter(
    (x) => x.trackId === track.id || x.trackId === 'general' || (x.targetTrackIds || []).includes(track.id)
  );
  const feedback = data.feedback.filter((x) => x.trackId === track.id);
  const isManagerialTrack = track.category === 'committee';
  const umbrellaIds = track.id === 'branding' ? ['branding', ...BRANDING_SUBTRACKS] : [track.id];
  const trackCoreTeam = data.users.filter(
    (u) => u.role === 'core_team' && (u.trackIds || []).some((tid) => umbrellaIds.includes(tid))
  );
  const trackLeads = data.users.filter(
    (u) => (u.role === 'lead' || u.role === 'co_lead') && (u.trackIds || []).some((tid) => umbrellaIds.includes(tid))
  );
  const trackMembers = isManagerialTrack
    ? trackCoreTeam
    : data.users.filter((u) => u.role === 'member' && (u.trackIds || []).includes(track.id));
  const bestInfo = data.bestMembers?.[track.id] || { showBestMembers: false, bestMemberIds: [] };
  const bestCoreInfo = data.bestCoreTeam?.[track.id] || { showBestMembers: false, bestMemberIds: [] };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const links = taskForm.links
      .split(/\s+/)
      .map((s) => s.trim())
      .filter((s) => /^https?:\/\//i.test(s));
    await actions.createTask({ ...taskForm, links, trackId: track.id });
    setTaskForm({ title: '', description: '', links: '', deadline: '', imageUrl: '' });
    setShowTaskForm(false);
  };

  const handleTaskImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setTaskForm((prev) => ({ ...prev, imageUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleCreateAnn = async (e) => {
    e.preventDefault();
    await actions.addAnnouncement({ ...annForm, trackId: track.id });
    setAnnForm({ title: '', body: '', kind: 'update' });
    setShowAnnForm(false);
  };

  const handleCreateFb = async (e) => {
    e.preventDefault();
    await actions.addFeedback({
      trackId: track.id,
      taskId: fbForm.taskId || tasks[0]?.id || '',
      studentId: fbForm.studentId || trackMembers[0]?.id || '',
      text: fbForm.text,
    });
    setFbForm({ taskId: '', studentId: '', text: '' });
    setShowFbForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Track Header */}
      <div className="paper-card p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            key={track.id}
            src={`${import.meta.env.BASE_URL}${track.image}`}
            alt={track.name}
            className="w-14 h-14 rounded-2xl object-cover border-2 border-[#231f2e]"
          />
          <div>
            <h2 className="font-display text-2xl" style={{ color: track.color }}>
              {track.name}
            </h2>
            <p className="text-xs font-bold text-[#6b6478]">
              {trackMembers.length}{' '}
              {isManagerialTrack ? t('role_core_team') : trackMembers.length === 1 ? t('role_member') : 'Members'} ·{' '}
              {tasks.length} {t('tasks')}
            </p>
          </div>
        </div>
      </div>

      {/* Best Members & Best Core Team (Top 5 Ranked) */}
      <div className={`grid gap-4 ${isManagerialTrack ? '' : 'lg:grid-cols-2'}`}>
        {!isManagerialTrack && (
          <BestMembersCard
            trackId={track.id}
            bestInfo={bestInfo}
            allBestMap={data.bestMembers || {}}
            members={trackMembers}
            canEdit={true}
            variant="members"
            onSave={actions.saveBestMembers}
          />
        )}
        <BestMembersCard
          trackId={track.id}
          bestInfo={bestCoreInfo}
          allBestMap={data.bestCoreTeam || {}}
          members={trackCoreTeam}
          canEdit={true}
          variant="core"
          onSave={actions.saveBestCoreTeam}
        />
      </div>

      {user.role === 'lead' && (
        <ApprovalPanel
          currentUser={user}
          users={data.users.filter((u) => (u.trackIds || []).some((tid) => umbrellaIds.includes(tid)))}
          onToggleActive={actions.toggleUserActive}
        />
      )}

      {track.id === 'branding' && trackLeads.length > 0 && (
        <section className="paper-card p-4 space-y-2 border-s-8 border-s-[#EA4335]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-base flex items-center gap-2">
              <Users className="w-4 h-4 text-[#EA4335]" />
              Branding Umbrella — Sub-Committee Leads &amp; Co-Leads ({trackLeads.length})
            </h3>
            <span className="text-[11px] font-bold text-[var(--mute)]">
              Content · Graphic Design · Marketing · Photography · Video Editing
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {trackLeads.map((l) => (
              <span
                key={l.id}
                className="px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] bg-[var(--paper-sm)]"
              >
                {l.name} · <span className="text-[#EA4335]">{l.title || l.role}</span> ({(l.trackIds || []).join(', ')})
              </span>
            ))}
          </div>
        </section>
      )}

      {track.id === 'hr' && ['high_board', 'lead', 'co_lead'].includes(user.role) && actions.updateUserTracks && (
        <section className="paper-card p-5 space-y-3 border-s-8 border-s-[#4285F4]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg flex items-center gap-2">
              <Users className="w-5 h-5 text-[#4285F4]" />
              HR Core Team Track Assignments
            </h3>
            <span className="text-xs font-bold text-[var(--mute)]">
              Assign technical / managerial tracks per HR Core Team member
            </span>
          </div>
          <div className="space-y-3">
            {data.users
              .filter((u) => u.role === 'core_team' && (u.trackIds || []).includes('hr'))
              .map((hrMember) => {
                const current = hrMember.trackIds || ['hr'];
                return (
                  <div key={hrMember.id} className="paper-card-sm p-3 space-y-2">
                    <div className="font-extrabold text-sm">{hrMember.name}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {TRACKS.filter((tr) => tr.id !== 'hr').map((tr) => {
                        const active = current.includes(tr.id);
                        return (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? current.filter((id) => id !== tr.id)
                                : [...current, tr.id];
                              actions.updateUserTracks(hrMember.id, next.includes('hr') ? next : ['hr', ...next]);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-[var(--ink)] transition ${
                              active ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper)] text-[var(--ink)] opacity-75 hover:opacity-100'
                            }`}
                          >
                            {tr.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      <div className="grid lg:grid-cols-3 gap-5 items-start">
        {/* Tasks Column */}
        <section className="paper-card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b-2 border-dashed border-[#231f2e]/20 pb-3">
            <h3 className="font-display text-xl flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-[#4285F4]" />
              {t('tasks')}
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
              <div>
                <label className="block text-xs font-extrabold mb-1">Attach Image (optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleTaskImageFile}
                  className="w-full text-xs font-bold"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowTaskForm(false)} className="paper-btn bg-white px-3 py-1 text-xs">
                  {t('cancel')}
                </button>
                <button type="submit" className="paper-btn bg-[#34A853] text-white px-4 py-1 text-xs">
                  {t('save')}
                </button>
              </div>
            </form>
          )}

          {tasks.length === 0 ? (
            <p className="text-sm font-bold text-[#6b6478]">{t('noTasks')}</p>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => {
                const doneCount = data.progress.filter(
                  (p) => p.taskId === task.id && p.status === 'Done'
                ).length;
                return (
                  <div key={task.id} className="paper-card-sm p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-base">{task.title}</h4>
                        <p className="text-sm text-[#6b6478]" dir="auto">
                          {task.description}
                        </p>
                        {task.imageUrl && (
                          <img
                            src={task.imageUrl}
                            alt={task.title}
                            className="mt-2 max-h-48 rounded-xl border-2 border-[var(--ink)] object-contain"
                          />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => actions.deleteTask(task.id)}
                        className="paper-btn bg-[#EA4335] text-white p-1.5"
                        title={t('delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#6b6478]">
                      <span>📅 {task.deadline}</span>
                      <TaskCountdownBadge deadline={task.deadline} />
                      <span>· ✅ {doneCount}/{trackMembers.length} {t('statusDone')}</span>
                      <button
                        type="button"
                        onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                        className="paper-btn bg-[var(--paper)] text-[var(--ink)] px-2.5 py-0.5 text-[11px]"
                      >
                        {expandedTaskId === task.id ? 'Hide Submissions' : 'Review Submissions'}
                      </button>
                      {(task.links || []).map((u) => (
                        <a
                          key={u}
                          href={safeHttpUrl(u)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#4285F4] underline"
                        >
                          <ExternalLink className="w-3 h-3" /> Link
                        </a>
                      ))}
                    </div>

                    {expandedTaskId === task.id && (
                      <div className="mt-2 p-3 rounded-xl bg-[var(--paper)] border border-[var(--ink)] space-y-1.5">
                        {trackMembers.length === 0 ? (
                          <p className="text-xs text-[var(--mute)]">No members in this track yet.</p>
                        ) : (
                          trackMembers.map((m) => {
                            const prog = data.progress.find(
                              (p) => p.taskId === task.id && p.studentId === m.id
                            );
                            const st = prog?.status || 'To do';
                            return (
                              <div
                                key={m.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs border-b last:border-b-0 border-[var(--ink)]/10 pb-1.5 last:pb-0"
                              >
                                <span className="font-extrabold">{m.name}</span>
                                <div className="flex items-center gap-2">
                                  {prog?.submissionLink && (
                                    <a
                                      href={safeHttpUrl(prog.submissionLink)}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#4285F4] underline font-bold"
                                    >
                                      Link &#8599;
                                    </a>
                                  )}
                                  {prog?.submissionFileName && (
                                    <span className="text-[11px] font-bold text-[var(--mute)]">
                                      📎 {prog.submissionFileName}
                                    </span>
                                  )}
                                  <span
                                    className={`px-2 py-0.5 rounded-full font-extrabold border border-[var(--ink)] ${
                                      st === 'Done'
                                        ? 'bg-[#34A853] text-white'
                                        : st === 'In progress'
                                        ? 'bg-[#FBBC04] text-[#231f2e]'
                                        : 'bg-[var(--paper-sm)] text-[var(--ink)]'
                                    }`}
                                  >
                                    {st}
                                  </span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column: Announcements & Feedback */}
        <div className="space-y-5">
          <section className="paper-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#231f2e]/20 pb-2.5">
              <h3 className="font-display text-lg flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-[#FBBC04]" />
                {t('announcements')}
              </h3>
              <button
                type="button"
                onClick={() => setShowAnnForm((v) => !v)}
                className="paper-btn bg-[#FBBC04] px-2.5 py-1 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {showAnnForm && (
              <form onSubmit={handleCreateAnn} className="space-y-2 bg-white p-3 rounded-xl border border-[#231f2e]">
                <select
                  value={annForm.kind}
                  onChange={(e) => setAnnForm({ ...annForm, kind: e.target.value })}
                  className="w-full border border-[#231f2e] rounded-lg px-2.5 py-1.5 text-xs font-bold"
                >
                  <option value="update">Update / News</option>
                  <option value="session_notice">Upcoming Session Notice</option>
                </select>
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
              <p className="text-xs font-bold text-[#6b6478]">{t('noAnnouncements')}</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="paper-card-sm p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-extrabold text-sm">{a.title}</div>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-[var(--ink)] bg-[var(--paper)]">
                      {a.kind === 'session_notice' ? 'Session' : 'Update'}
                    </span>
                  </div>
                  <p className="text-xs text-[#6b6478] mt-0.5" dir="auto">{a.body}</p>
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

          <section className="paper-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-dashed border-[#231f2e]/20 pb-2.5">
              <h3 className="font-display text-lg flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#34A853]" />
                {t('feedback')}
              </h3>
              <button
                type="button"
                onClick={() => setShowFbForm((v) => !v)}
                className="paper-btn bg-[#34A853] text-white px-2.5 py-1 text-xs"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {showFbForm && (
              <form onSubmit={handleCreateFb} className="space-y-2.5 bg-[var(--paper-sm)] p-3 rounded-xl border-2 border-[var(--ink)]">
                <div>
                  <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
                    {t('role_member')}
                  </label>
                  <select
                    required
                    value={fbForm.studentId || trackMembers[0]?.id || ''}
                    onChange={(e) => setFbForm({ ...fbForm, studentId: e.target.value })}
                    className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
                  >
                    {trackMembers.length === 0 ? (
                      <option value="">-- No members in this track yet --</option>
                    ) : (
                      trackMembers.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-extrabold mb-1 text-[var(--mute)]">
                    {t('tasks')}
                  </label>
                  <select
                    value={fbForm.taskId || tasks[0]?.id || ''}
                    onChange={(e) => setFbForm({ ...fbForm, taskId: e.target.value })}
                    className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs font-bold bg-[var(--paper)] text-[var(--ink)]"
                  >
                    {tasks.length === 0 ? (
                      <option value="">-- General Feedback (No Task) --</option>
                    ) : (
                      <>
                        <option value="">-- General Feedback --</option>
                        {tasks.map((tk) => (
                          <option key={tk.id} value={tk.id}>{tk.title}</option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
                <textarea
                  required
                  placeholder={t('feedbackText')}
                  value={fbForm.text}
                  onChange={(e) => setFbForm({ ...fbForm, text: e.target.value })}
                  className="w-full border border-[var(--ink)] rounded-lg px-2.5 py-1.5 text-xs bg-[var(--paper)] text-[var(--ink)]"
                />
                <button
                  type="submit"
                  disabled={trackMembers.length === 0}
                  className="paper-btn bg-[#34A853] text-white px-3 py-1 text-xs disabled:opacity-50"
                >
                  {t('save')}
                </button>
              </form>
            )}
            {feedback.length === 0 ? (
              <p className="text-xs font-bold text-[#6b6478]">{t('noFeedback')}</p>
            ) : (
              feedback.map((f) => {
                const student = trackMembers.find((m) => m.id === f.studentId);
                return (
                  <div key={f.id} className="paper-card-sm p-3 border-s-4 border-s-[#34A853]">
                    <div className="text-xs font-extrabold text-[#34A853]">
                      {student?.name || f.studentId}
                    </div>
                    <p className="text-xs mt-1" dir="auto">{f.text}</p>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
