import { useState } from 'react';
import { Download, Mail, UserPlus, Users, CheckCircle2, ClipboardList } from 'lucide-react';
import { TRACKS } from '../config/tracks';
import { useLanguage } from '../context/LanguageContext';
import { downloadCsv } from '../services/csvExport';
import TrackWorkspace from './TrackWorkspace';
import AdminUsersModal from './AdminUsersModal';
import ApprovalPanel from './ApprovalPanel';
import { sendEmailViaAppsScript } from '../services/api';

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
  const [emailForm, setEmailForm] = useState({ to: '', subject: '', body: '' });
  const [emailStatus, setEmailStatus] = useState('');

  const members = data.users.filter((u) => u.role === 'member');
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
    try {
      await sendEmailViaAppsScript(emailForm);
      setEmailStatus('Sent via hrgdsczag@gmail.com!');
      setEmailForm({ to: '', subject: '', body: '' });
    } catch {
      setEmailStatus('Configure VITE_APPS_SCRIPT_URL to send live emails via hrgdsczag@gmail.com.');
    }
  };

  const activeTrack = TRACKS.find((tr) => tr.id === selectedTrackId) || TRACKS[0];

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
      </div>

      {showEmailModal && (
        <form onSubmit={handleSendEmail} className="paper-card p-5 space-y-3">
          <h3 className="font-display text-lg">{t('sendEmail')}</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              type="email"
              dir="ltr"
              placeholder="recipient@gmail.com"
              value={emailForm.to}
              onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
              className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
            />
            <input
              required
              placeholder="Subject"
              value={emailForm.subject}
              onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
              className="border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold"
            />
          </div>
          <textarea
            required
            placeholder="Message body..."
            value={emailForm.body}
            onChange={(e) => setEmailForm({ ...emailForm, body: e.target.value })}
            className="w-full border-2 border-[#231f2e] rounded-xl px-3 py-2 bg-white text-sm font-semibold min-h-[80px]"
          />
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
        <div className="flex flex-wrap gap-2">
          {TRACKS.map((tr) => {
            const active = tr.id === activeTrack.id;
            return (
              <button
                key={tr.id}
                type="button"
                onClick={() => onSelectTrack(tr.id)}
                className={`paper-btn px-3 py-1.5 text-xs flex items-center gap-2 ${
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

      {showAddUser && (
        <AdminUsersModal
          onClose={() => setShowAddUser(false)}
          onCreateUser={actions.createUser}
        />
      )}
    </div>
  );
}
