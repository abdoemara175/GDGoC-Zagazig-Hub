import { useState } from 'react';
import { Download, Mail, UserPlus, Users, CheckCircle2, ClipboardList, Megaphone } from 'lucide-react';
import { TRACKS } from '../config/tracks';
import { getAllowedTracks } from '../utils/roleAccess';
import { useLanguage } from '../context/LanguageContext';
import { downloadCsv } from '../services/csvExport';
import TrackWorkspace from './TrackWorkspace';
import AdminUsersModal from './AdminUsersModal';
import ApprovalPanel from './ApprovalPanel';
import { sendEmailViaAppsScript } from '../services/api';
import { safeHttpUrl } from '../utils/urlSafety';

export default function HighBoardDashboard({
  user,
  data,
  selectedTrackId,
  onSelectTrack,
  actions,
}) {
  const { t } = useLanguage();
  const [showAddUser, setShowAddUser] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({
    title: '',
    body: '',
    kind: 'update',
    trackId: 'general',
    targetTrackIds: [],
    targetRoles: ['all'],
  });
  const [emailForm, setEmailForm] = useState({
    template: 'warning',
    to: '',
    memberName: '',
    trackName: 'AI',
    position: 'member',
    reason: '',
    subject: '',
    body: '',
  });
  const [emailStatus, setEmailStatus] = useState('');

  const members = data.users.filter((u) => u.role === 'member');
  const activeLeads = data.users.filter((u) => u.active && u.role === 'lead').length;
  const activeCoLeads = data.users.filter((u) => u.active && u.role === 'co_lead').length;
  const activeCore = data.users.filter((u) => u.active && u.role === 'core_team').length;
  const activeMembers = data.users.filter((u) => u.active && u.role === 'member').length;

  const isChapterOrHrLead =
    user.title === 'Chapter Lead' ||
    (user.title || '').toLowerCase().includes('hr') ||
    user.id === 'u_chapter_lead';

  const nowDate = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);
  const liveSessions = (data.sessions || []).filter((s) => {
    if (s.date !== nowDate) return false;
    const start = s.startTime || s.time || '00:00';
    const end = s.endTime || '23:59';
    return nowTime >= start && nowTime <= end;
  });

  const doneCount = data.progress.filter((p) => p.status === 'Done').length;
  const totalProgress = data.progress.length || 1;
  const completionPct = Math.round((doneCount / totalProgress) * 100);

  const handleExportCsv = () => {
    const headers = ['Name', 'Username', 'Email', 'Role', 'Tracks', 'Tasks Done'];
    const rows = data.users.map((u) => {
      const done = data.progress.filter((p) => p.studentId === u.id && p.status === 'Done').length;
      return [u.name, u.username, u.email, u.role, (u.trackIds || []).join(' | '), done];
    });
    downloadCsv('gdgoc-zagazig-report.csv', headers, rows);
  };

  const handleSendEmail = async (e) => {
    e.preventDefault();
    setEmailStatus('');
    let subject = emailForm.subject;
    let body = emailForm.body;
    const name = emailForm.memberName || emailForm.to;

    if (emailForm.template === 'warning') {
      subject = `Warning Notice · ${emailForm.trackName} — GDG On Campus Zagazig`;
      body = `Hello ${name},\n\nThis is an official warning from the ${emailForm.trackName} team at GDG On Campus Zagazig.\nReason: ${emailForm.reason}\n\nPlease reach out to your Track Lead or HR if you have any questions.\n\nBest regards,\nGDG On Campus Zagazig High Board`;
    } else if (emailForm.template === 'firing') {
      subject = `Membership Termination Notice · ${emailForm.trackName} — GDG On Campus Zagazig`;
      body = `Hello ${name},\n\nWe regret to inform you that your membership in ${emailForm.trackName} at GDG On Campus Zagazig has been terminated.\nReason: ${emailForm.reason}\n\nThank you for your time with us.\n\nBest regards,\nGDG On Campus Zagazig High Board`;
    } else if (emailForm.template === 'new_position') {
      subject = `Welcome / New Position (${emailForm.position}) — GDG On Campus Zagazig`;
      body = `Hello ${name},\n\nCongratulations! Your position on GDG On Campus Zagazig Hub has been set to: ${emailForm.position} (${emailForm.trackName}).\nPortal: https://abdoemara175.github.io/GDGoC-Zagazig-Hub/\nEmail: ${emailForm.to}\n\nBest regards,\nGDG On Campus Zagazig High Board`;
    }

    try {
      await sendEmailViaAppsScript({ to: emailForm.to, subject, body });
      setEmailStatus('Sent via hrgdsczag@gmail.com!');
      setEmailForm((prev) => ({ ...prev, reason: '', subject: '', body: '' }));
    } catch {
      setEmailStatus('Configure VITE_APPS_SCRIPT_URL to send live emails via hrgdsczag@gmail.com.');
    }
  };

  const scopedTracks = getAllowedTracks(user);
  const activeTrack = scopedTracks.find((tr) => tr.id === selectedTrackId) || scopedTracks[0] || TRACKS[0];

  return (
    <div className="space-y-6">
      {/* Top KPIs & Actions */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="paper-card p-4 border-s-8 border-s-[#4285F4]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#6b6478]">{t('totalMembers')}</span>
            <Users className="w-5 h-5 text-[#4285F4]" />
          </div>
          <div className="font-display text-3xl mt-1">{members.length}</div>
        </div>
        <div className="paper-card p-4 border-s-8 border-s-[#EA4335]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#6b6478]">{t('totalTasks')}</span>
            <ClipboardList className="w-5 h-5 text-[#EA4335]" />
          </div>
          <div className="font-display text-3xl mt-1">{data.tasks.length}</div>
        </div>
        <div className="paper-card p-4 border-s-8 border-s-[#34A853]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#6b6478]">{t('completionRate')}</span>
            <CheckCircle2 className="w-5 h-5 text-[#34A853]" />
          </div>
          <div className="font-display text-3xl mt-1">{completionPct}%</div>
        </div>
      </div>

      {/* Chapter Lead & HR Lead Exclusive Live Counts + Live Sessions */}
      {isChapterOrHrLead && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="paper-card-sm p-3.5 border-s-4 border-s-[#4285F4]">
              <div className="text-xs font-extrabold text-[var(--mute)]">Active Leads</div>
              <div className="font-display text-2xl">{activeLeads}</div>
            </div>
            <div className="paper-card-sm p-3.5 border-s-4 border-s-[#34A853]">
              <div className="text-xs font-extrabold text-[var(--mute)]">Active Co-Leads</div>
              <div className="font-display text-2xl">{activeCoLeads}</div>
            </div>
            <div className="paper-card-sm p-3.5 border-s-4 border-s-[#FBBC04]">
              <div className="text-xs font-extrabold text-[var(--mute)]">Active Core Team</div>
              <div className="font-display text-2xl">{activeCore}</div>
            </div>
            <div className="paper-card-sm p-3.5 border-s-4 border-s-[#EA4335]">
              <div className="text-xs font-extrabold text-[var(--mute)]">Active Members</div>
              <div className="font-display text-2xl">{activeMembers}</div>
            </div>
          </div>

          <div className="paper-card p-4 border-s-8 border-s-[#EA4335]">
            <div className="font-display text-base mb-1 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EA4335] animate-pulse" />
              Live Sessions Now ({liveSessions.length})
            </div>
            {liveSessions.length === 0 ? (
              <p className="text-xs font-bold text-[var(--mute)]">No sessions running right now.</p>
            ) : (
              <div className="flex flex-wrap gap-2 mt-2">
                {liveSessions.map((s) => (
                  <a
                    key={s.id}
                    href={safeHttpUrl(s.link)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="paper-card-sm px-3 py-1.5 text-xs font-extrabold flex items-center gap-2"
                  >
                    <span>{s.title}</span>
                    <span className="text-[var(--mute)]">({s.startTime || s.time} - {s.endTime || '—'})</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* High Board Controls */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setShowAddUser(true)}
          className="paper-btn bg-[#4285F4] text-white px-4 py-2 text-sm flex items-center gap-2"
        >
          <UserPlus className="w-4 h-4" />
          {t('addUser')}
        </button>
        <button
          type="button"
          onClick={handleExportCsv}
          className="paper-btn bg-[#34A853] text-white px-4 py-2 text-sm flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          {t('exportCsv')}
        </button>
        <button
          type="button"
          onClick={() => setShowEmailModal((v) => !v)}
          className="paper-btn bg-[#FBBC04] px-4 py-2 text-sm flex items-center gap-2"
        >
          <Mail className="w-4 h-4" />
          {t('sendEmail')}
        </button>
        <button
          type="button"
          onClick={() => setShowAnnModal((v) => !v)}
          className="paper-btn bg-[#EA4335] text-white px-4 py-2 text-sm flex items-center gap-2"
        >
          <Megaphone className="w-4 h-4" />
          {t('addAnnouncement')}
        </button>
      </div>

      {showAnnModal && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await actions.addAnnouncement({
              trackId: annForm.targetTrackIds.length === 1 ? annForm.targetTrackIds[0] : 'general',
              targetTrackIds: annForm.targetTrackIds.length > 1 ? annForm.targetTrackIds : undefined,
              targetRoles: annForm.targetRoles,
              kind: annForm.kind,
              title: annForm.title,
              body: annForm.body,
            });
            setAnnForm({ title: '', body: '', kind: 'update', trackId: 'general', targetTrackIds: [], targetRoles: ['all'] });
            setShowAnnModal(false);
          }}
          className="paper-card p-5 space-y-3"
        >
          <h3 className="font-display text-lg flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#EA4335]" />
            {t('addAnnouncement')} (Chapter-Wide / Targeted)
          </h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              placeholder={t('title')}
              value={annForm.title}
              onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
              className="border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
            />
            <select
              value={annForm.kind}
              onChange={(e) => setAnnForm({ ...annForm, kind: e.target.value })}
              className="border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-bold"
            >
              <option value="update">Update / News</option>
              <option value="session_notice">Upcoming Session Notice</option>
            </select>
          </div>
          <textarea
            required
            placeholder={t('description')}
            value={annForm.body}
            onChange={(e) => setAnnForm({ ...annForm, body: e.target.value })}
            className="w-full border-2 border-[var(--ink)] rounded-xl px-3 py-2 bg-[var(--paper-sm)] text-sm font-semibold"
          />
          <div>
            <div className="text-xs font-extrabold text-[var(--mute)] mb-1">Target Roles</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { id: 'all', label: 'All Roles' },
                { id: 'lead', label: 'Leads' },
                { id: 'co_lead', label: 'Co-Leads' },
                { id: 'core_team', label: 'Core Team' },
                { id: 'member', label: 'Members' },
              ].map((r) => {
                const active = annForm.targetRoles.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      if (r.id === 'all') {
                        setAnnForm({ ...annForm, targetRoles: ['all'] });
                      } else {
                        const curr = annForm.targetRoles.filter((x) => x !== 'all');
                        const next = curr.includes(r.id) ? curr.filter((x) => x !== r.id) : [...curr, r.id];
                        setAnnForm({ ...annForm, targetRoles: next.length ? next : ['all'] });
                      }
                    }}
                    className={`px-2.5 py-1 rounded-full text-xs font-extrabold border border-[var(--ink)] ${
                      active ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper-sm)] text-[var(--ink)]'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div className="text-xs font-extrabold text-[var(--mute)] mb-1">Target Tracks (leave empty for All Tracks)</div>
            <div className="flex flex-wrap gap-1.5">
              {scopedTracks.map((tr) => {
                const active = annForm.targetTrackIds.includes(tr.id);
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => {
                      const next = active
                        ? annForm.targetTrackIds.filter((id) => id !== tr.id)
                        : [...annForm.targetTrackIds, tr.id];
                      setAnnForm({ ...annForm, targetTrackIds: next });
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border border-[var(--ink)] ${
                      active ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper-sm)] text-[var(--ink)]'
                    }`}
                  >
                    {tr.name}
                  </button>
                );
              })}
            </div>
          </div>
          <button type="submit" className="paper-btn bg-[#34A853] text-white px-4 py-1.5 text-xs">
            {t('save')}
          </button>
        </form>
      )}

      {showEmailModal && (
        <form onSubmit={handleSendEmail} className="paper-card p-5 space-y-3">
          <h3 className="font-display text-lg">{t('sendEmail')}</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            <select
              value={emailForm.template}
              onChange={(e) => setEmailForm({ ...emailForm, template: e.target.value })}
              className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
            >
              <option value="warning">Warning Template</option>
              <option value="firing">Firing Template</option>
              <option value="new_position">New Member / Position</option>
              <option value="custom">Custom Email</option>
            </select>
            <input
              required
              type="email"
              dir="ltr"
              placeholder="recipient@gmail.com"
              value={emailForm.to}
              onChange={(e) => {
                const found = data.users.find((u) => u.email.toLowerCase() === e.target.value.trim().toLowerCase());
                setEmailForm({
                  ...emailForm,
                  to: e.target.value,
                  memberName: found?.name || emailForm.memberName,
                });
              }}
              className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
            />
            <select
              value={emailForm.trackName}
              onChange={(e) => setEmailForm({ ...emailForm, trackName: e.target.value })}
              className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
            >
              {scopedTracks.map((tr) => (
                <option key={tr.id} value={tr.name}>{tr.name}</option>
              ))}
            </select>
          </div>

          {emailForm.template === 'new_position' && (
            <select
              value={emailForm.position}
              onChange={(e) => setEmailForm({ ...emailForm, position: e.target.value })}
              className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-bold"
            >
              <option value="Lead">Lead</option>
              <option value="Co-Lead">Co-Lead</option>
              <option value="Core Team">Core Team</option>
              <option value="Member">Member</option>
            </select>
          )}

          {(emailForm.template === 'warning' || emailForm.template === 'firing') && (
            <textarea
              required
              placeholder="Reason (e.g. repeated absence, missed deadlines)..."
              value={emailForm.reason}
              onChange={(e) => setEmailForm({ ...emailForm, reason: e.target.value })}
              className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold min-h-[70px]"
            />
          )}

          {emailForm.template === 'custom' && (
            <>
              <input
                required
                placeholder="Subject"
                value={emailForm.subject}
                onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
              />
              <textarea
                required
                placeholder="Message body..."
                value={emailForm.body}
                onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
                className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold min-h-[80px]"
              />
            </>
          )}

          {emailStatus && <p className="text-xs font-extrabold text-[#4285F4]">{emailStatus}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowEmailModal(false)} className="paper-btn bg-white px-3 py-1.5 text-xs">
              {t('cancel')}
            </button>
            <button type="submit" className="paper-btn bg-[#4285F4] text-white px-4 py-1.5 text-xs">
              Send
            </button>
          </div>
        </form>
      )}

      <ApprovalPanel
        currentUser={user}
        users={data.users}
        onToggleActive={actions.toggleUserActive}
      />

      {/* All 17 Tracks & Committees Switcher */}
      <section className="paper-card p-4">
        <h2 className="font-display text-lg mb-3">{t('allTracks')}</h2>
        <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-2 pb-1">
          {scopedTracks.map((tr) => {
            const active = tr.id === activeTrack.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => onSelectTrack(tr.id)}
                className={`paper-btn shrink-0 px-3 py-1.5 text-xs flex items-center gap-2 ${
                  active ? 'text-white' : 'bg-white'
                }`}
                style={active ? { backgroundColor: tr.color } : undefined}
              >
                <img
                  src={`${import.meta.env.BASE_URL}${tr.image}`}
                  alt={tr.name}
                  className="w-5 h-5 rounded-full object-cover border border-[#231f2e]"
                />
                <span>{tr.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      <TrackWorkspace
        user={user}
        track={activeTrack}
        data={data}
        actions={actions}
      />

      {(data.joinRequests || []).length > 0 && (
        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-lg">Guest Join Requests ({data.joinRequests.length})</h3>
          <div className="space-y-2">
            {data.joinRequests.map((jr) => (
              <div key={jr.id} className="paper-card-sm p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <div className="font-extrabold text-sm">{jr.name} · <span className="text-[#4285F4] uppercase">{jr.trackId}</span></div>
                  <div className="text-[var(--mute)] font-semibold" dir="ltr">{jr.email} · {jr.phone}</div>
                  {(jr.university || jr.faculty || jr.major || jr.academicYear) && (
                    <div className="text-[var(--mute)]">{[jr.university, jr.faculty, jr.major, jr.academicYear].filter(Boolean).join(' · ')}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full font-extrabold border border-[var(--ink)] bg-[var(--paper)] capitalize">{jr.status}</span>
                  {jr.status === 'pending' && actions.reviewJoinRequest && (
                    <>
                      <button
                        type="button"
                        onClick={() => actions.reviewJoinRequest(jr.id, 'approved')}
                        className="paper-btn bg-[#34A853] text-white px-2.5 py-1 text-xs"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => actions.reviewJoinRequest(jr.id, 'rejected')}
                        className="paper-btn bg-[#EA4335] text-white px-2.5 py-1 text-xs"
                      >
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {isChapterOrHrLead && (data.auditLogs || []).length > 0 && (
        <section className="paper-card p-5 space-y-3">
          <h3 className="font-display text-lg">End-of-Day Credential Audit Log</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start">
              <thead>
                <tr className="border-b-2 border-[var(--ink)]/20">
                  <th className="py-1.5 px-2 text-start">User</th>
                  <th className="py-1.5 px-2 text-start">Role</th>
                  <th className="py-1.5 px-2 text-start">Changed</th>
                  <th className="py-1.5 px-2 text-start">Time</th>
                </tr>
              </thead>
              <tbody>
                {data.auditLogs.map((log) => (
                  <tr key={log.id} className="border-b border-[var(--ink)]/10">
                    <td className="py-1.5 px-2 font-bold">{log.userName}</td>
                    <td className="py-1.5 px-2">{log.role}</td>
                    <td className="py-1.5 px-2 font-extrabold text-[#4285F4]">{log.changes}</td>
                    <td className="py-1.5 px-2 text-[var(--mute)]">{log.timestamp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {showAddUser && (
        <AdminUsersModal
          onClose={() => setShowAddUser(false)}
          onCreateUser={actions.createUser}
        />
      )}
    </div>
  );
}
