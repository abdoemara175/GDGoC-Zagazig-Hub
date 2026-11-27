import { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { TRACKS } from './config/tracks';
import {
  fetchPortalData,
  createTask,
  deleteTask,
  setTaskProgress,
  addAnnouncement,
  addSession,
  addFeedback,
  saveBestMembers,
  provisionUser,
  toggleUserActive,
  createSupportTicket,
  resolveSupportTicket,
  addSessionFeedback,
} from './services/api';
import LoginPage from './pages/LoginPage';
import GuestPage from './pages/GuestPage';
import Navbar from './components/Navbar';
import HighBoardDashboard from './components/HighBoardDashboard';
import TrackWorkspace from './components/TrackWorkspace';
import CoreTeamDashboard from './components/CoreTeamDashboard';
import MemberDashboard from './components/MemberDashboard';
import SessionsTab from './components/SessionsTab';
import FloatingHelpWidget from './components/FloatingHelpWidget';

function PortalShell() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [guestMode, setGuestMode] = useState(false);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('workspace'); // 'workspace' | 'sessions'
  const [selectedTrackId, setSelectedTrackId] = useState('ai');

  const refresh = useCallback(async () => {
    if (!user) return;
    const res = await fetchPortalData(user);
    setData(res);
  }, [user]);

  useEffect(() => {
    if (user) {
      setGuestMode(false);
      setSelectedTrackId(user.trackIds?.[0] || 'ai');
      refresh();
    } else {
      setData(null);
    }
  }, [user, refresh]);

  if (!user) {
    return guestMode ? (
      <GuestPage onBackToLogin={() => setGuestMode(false)} />
    ) : (
      <LoginPage onEnterGuest={() => setGuestMode(true)} />
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center font-display text-2xl">
        Loading GDGoC Zagazig Hub...
      </div>
    );
  }

  const allowedTracks =
    user.role === 'high_board'
      ? TRACKS
      : TRACKS.filter((tr) => (user.trackIds || []).includes(tr.id));

  const activeTrack =
    allowedTracks.find((tr) => tr.id === selectedTrackId) || allowedTracks[0] || TRACKS[0];

  const actions = {
    createTask: async (p) => { await createTask(user, p); await refresh(); },
    deleteTask: async (id) => { await deleteTask(user, id); await refresh(); },
    setProgress: async (p) => { await setTaskProgress(user, p); await refresh(); },
    addAnnouncement: async (p) => { await addAnnouncement(user, p); await refresh(); },
    addSession: async (p) => { await addSession(user, p); await refresh(); },
    addFeedback: async (p) => { await addFeedback(user, p); await refresh(); },
    saveBestMembers: async (tid, p) => { await saveBestMembers(user, tid, p); await refresh(); },
    createUser: async (p) => { const r = await provisionUser(user, p); await refresh(); return r; },
    toggleUserActive: async (id, active) => { await toggleUserActive(user, id, active); await refresh(); },
    createTicket: async (p) => { await createSupportTicket(user, p); await refresh(); },
    resolveTicket: async (id, reply) => { await resolveSupportTicket(user, id, reply); await refresh(); },
    rateSession: async (p) => { await addSessionFeedback(user, p); await refresh(); },
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-7xl mx-auto pb-24">
      <Navbar />

      {/* Top Navigation Tabs */}
      <div className="flex flex-wrap gap-2.5 mb-6">
        <button
          type="button"
          onClick={() => setTab('workspace')}
          className={`paper-btn px-4 py-2 text-sm ${
            tab === 'workspace' ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper-sm)]'
          }`}
        >
          {user.role === 'high_board' ? t('overview') : activeTrack.name}
        </button>

        {user.role !== 'high_board' &&
          allowedTracks.length > 1 &&
          allowedTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => {
                setSelectedTrackId(tr.id);
                setTab('workspace');
              }}
              className={`paper-btn px-3 py-2 text-sm ${
                tab === 'workspace' && activeTrack.id === tr.id ? 'bg-[#34A853] text-white' : 'bg-[var(--paper-sm)]'
              }`}
            >
              {tr.name}
            </button>
          ))}

        <button
          type="button"
          onClick={() => setTab('sessions')}
          className={`paper-btn px-4 py-2 text-sm ${
            tab === 'sessions' ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper-sm)]'
          }`}
        >
          {t('sessionsTab')}
        </button>
      </div>

      {tab === 'sessions' ? (
        <SessionsTab
          user={user}
          sessions={data.sessions}
          sessionFeedback={data.sessionFeedback || []}
          allowedTracks={allowedTracks}
          onAddSession={actions.addSession}
          onRateSession={actions.rateSession}
        />
      ) : user.role === 'high_board' ? (
        <HighBoardDashboard
          user={user}
          data={data}
          selectedTrackId={activeTrack.id}
          onSelectTrack={setSelectedTrackId}
          actions={actions}
        />
      ) : user.role === 'lead' || user.role === 'co_lead' ? (
        <TrackWorkspace user={user} track={activeTrack} data={data} actions={actions} />
      ) : user.role === 'core_team' ? (
        <CoreTeamDashboard user={user} track={activeTrack} data={data} actions={actions} />
      ) : (
        <MemberDashboard user={user} track={activeTrack} data={data} actions={actions} />
      )}

      <FloatingHelpWidget
        user={user}
        tickets={data.supportTickets || []}
        onCreateTicket={actions.createTicket}
        onResolveTicket={actions.resolveTicket}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <PortalShell />
      </AuthProvider>
    </LanguageProvider>
  );
}
