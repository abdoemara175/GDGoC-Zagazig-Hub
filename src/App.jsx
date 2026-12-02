import { Component, Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { TRACKS } from './config/tracks';
import { getAllowedTracks, isHrCoreTeam, isManagerialCoreAsMember } from './utils/roleAccess';
import { IS_LIVE } from './config/firebase';
import {
  fetchPortalData,
  createTask,
  deleteTask,
  setTaskProgress,
  addAnnouncement,
  addSession,
  addMaterial,
  deleteMaterial,
  addFeedback,
  saveBestMembers,
  saveBestCoreTeam,
  provisionUser,
  toggleUserActive,
  batchToggleUserActive,
  batchUpdateUserPhones,
  updateUserTracks,
  createSupportTicket,
  resolveSupportTicket,
  addSessionFeedback,
  updateOwnCredentials,
  reviewJoinRequest,
  fetchPublicEvents,
  subscribePublicEvents,
  createEvent,
  deleteEvent,
  updateUserPresence,
} from './services/api';
import LoginPage from './pages/LoginPage';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import EventBanner from './components/EventBanner';
import { collectDueSessionReminders } from './utils/sessionReminders';
import FloatingHelpWidget from './components/FloatingHelpWidget';

const GuestPage = lazy(() => import('./pages/GuestPage'));
const HighBoardDashboard = lazy(() => import('./components/HighBoardDashboard'));
const TrackWorkspace = lazy(() => import('./components/TrackWorkspace'));
const CoreTeamDashboard = lazy(() => import('./components/CoreTeamDashboard'));
const MemberDashboard = lazy(() => import('./components/MemberDashboard'));
const SessionsTab = lazy(() => import('./components/SessionsTab'));

function PortalShell() {
  const { user, signOut } = useAuth();
  const { lang, t } = useLanguage();
  const [guestMode, setGuestMode] = useState(false);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('sessions'); // 'sessions' | 'workspace'
  const [selectedTrackId, setSelectedTrackId] = useState('ai');
  const [toastMsg, setToastMsg] = useState('');
  const [publicEvents, setPublicEvents] = useState([]);

  useEffect(() => {
    return subscribePublicEvents(setPublicEvents);
  }, []);

  useEffect(() => {
    if (!user?.id || !user?.active) return;
    updateUserPresence(user.id, true);
    const id = setInterval(() => {
      updateUserPresence(user.id, true);
    }, 60_000);
    const handleUnload = () => updateUserPresence(user.id, false);
    window.addEventListener('beforeunload', handleUnload);
    return () => {
      clearInterval(id);
      window.removeEventListener('beforeunload', handleUnload);
      updateUserPresence(user.id, false);
    };
  }, [user?.id]);

  const notify = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  };

  const refresh = useCallback(async () => {
    if (!user || !user.active) return;
    try {
      const res = await fetchPortalData(user);
      setData(res);
      try {
        localStorage.setItem(`gdg_portal_cache_${user.id}`, JSON.stringify(res));
      } catch {}
    } catch {
      // Keep cached data if already hydrated; otherwise unblock UI with empty shell
      setData((prev) =>
        prev || {
          users: [user],
          tasks: [],
          progress: [],
          feedback: [],
          announcements: [],
          sessions: [],
          materials: [],
          bestMembers: {},
          bestCoreTeam: {},
          supportTickets: [],
          sessionFeedback: [],
          joinRequests: [],
          auditLogs: [],
        }
      );
    }
  }, [user]);

  useEffect(() => {
    if (!user || !data?.sessions?.length) return undefined;
    const check = () => {
      const due = collectDueSessionReminders(data.sessions, Date.now(), lang);
      for (const r of due) {
        notify(`${r.title} — ${r.body}`);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification(r.title, { body: r.body });
        }
      }
    };
    check();
    const timer = setInterval(check, 30000);
    return () => clearInterval(timer);
  }, [user, data?.sessions, lang]);

  useEffect(() => {
    if (user) {
      setGuestMode(false);
      setSelectedTrackId(user.trackIds?.[0] || 'ai');
      if (user.active) {
        try {
          const cached = localStorage.getItem(`gdg_portal_cache_${user.id}`);
          if (cached) setData(JSON.parse(cached));
        } catch {}
        refresh();
      } else {
        setData(null);
      }
    } else {
      setData(null);
    }
  }, [user, refresh]);

  if (user && !user.active) {
    const isFired = Boolean(user.fired);
    return (
      <div className="min-h-screen flex flex-col overflow-x-hidden">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className={`paper-card max-w-md w-full p-6 text-center space-y-4 border-s-8 ${isFired ? 'border-s-[#EA4335]' : 'border-s-[#FBBC04]'}`}>
            <div className="font-display text-2xl">
              {isFired
                ? lang === 'ar'
                  ? 'تم إنهاء عضويتك (Fired)'
                  : 'Membership Terminated (Fired)'
                : lang === 'ar'
                ? 'حسابك غير مُفعّل حالياً'
                : 'Account Inactive / Pending'}
            </div>
            <p className="text-sm font-bold text-[var(--mute)] leading-relaxed">
              {isFired
                ? lang === 'ar'
                  ? `مرحباً ${user.name}، تم إنهاء صلاحية وصولك لبوابة GDG On Campus Zagazig. للمراجعة تواصل مع الـ HR أو Chapter Lead.`
                  : `Hello ${user.name}, your access to GDG On Campus Zagazig Hub has been terminated. Please contact HR or the Chapter Lead if you have questions.`
                : lang === 'ar'
                ? `مرحباً ${user.name}، حسابك حالياً بانتظار التفعيل من قِبل الإدارة. بمجرد التفعيل هيوصلك إيميل الدخول.`
                : `Hello ${user.name}, your account is currently inactive or awaiting approval. You will receive an email once activated.`}
            </p>
            <button
              type="button"
              onClick={signOut}
              className="paper-btn bg-[#231f2e] text-white px-5 py-2 text-sm"
            >
              {t('signOut')}
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col overflow-x-hidden">
        <EventBanner user={null} events={publicEvents} />
        <div className="flex-1 flex flex-col">
          {guestMode ? (
            <Suspense fallback={<div className="flex-1 flex items-center justify-center font-display text-xl">Loading...</div>}>
              <GuestPage onBackToLogin={() => setGuestMode(false)} />
            </Suspense>
          ) : (
            <LoginPage onEnterGuest={() => setGuestMode(true)} />
          )}
        </div>
        {guestMode && <Footer />}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center font-display text-2xl">
        Loading GDGoC Zagazig Hub...
      </div>
    );
  }

  const allowedTracks = getAllowedTracks(user);

  const activeTrack =
    allowedTracks.find((tr) => tr.id === selectedTrackId) || allowedTracks[0] || TRACKS[0];

  const actions = {
    createTask: async (p) => { await createTask(user, p); await refresh(); notify('Task saved'); },
    deleteTask: async (id) => { await deleteTask(user, id); await refresh(); notify('Task deleted'); },
    setProgress: async (p) => { await setTaskProgress(user, p); await refresh(); notify('Progress updated'); },
    addAnnouncement: async (p) => { await addAnnouncement(user, p); await refresh(); notify('Announcement posted'); },
    addSession: async (p) => { await addSession(user, p); await refresh(); notify('Session scheduled'); },
    addMaterial: async (p) => { await addMaterial(user, p); await refresh(); notify('Material saved'); },
    deleteMaterial: async (id) => { await deleteMaterial(user, id); await refresh(); notify('Material deleted'); },
    addFeedback: async (p) => { await addFeedback(user, p); await refresh(); notify('Feedback saved'); },
    saveBestMembers: async (tid, p) => { await saveBestMembers(user, tid, p); await refresh(); notify('Best Members updated'); },
    saveBestCoreTeam: async (tid, p) => { await saveBestCoreTeam(user, tid, p); await refresh(); notify('Best Core Team updated'); },
    createUser: async (p) => { const r = await provisionUser(user, p); await refresh(); notify('User provisioned'); return r; },
    toggleUserActive: async (id, active, fired = false, emailSent = undefined) => {
      await toggleUserActive(user, id, active, fired, emailSent);
      await refresh();
      notify('Account status updated');
    },
    batchToggleUserActive: async (ids, active, fired = false, emailSent = undefined) => {
      await batchToggleUserActive(user, ids, active, fired, emailSent);
      await refresh();
      notify(active ? 'Accounts activated!' : 'Accounts deactivated');
    },
    batchUpdateUserPhones: async (updates) => {
      const count = await batchUpdateUserPhones(user, updates);
      await refresh();
      notify(`Synced phones for ${count} account(s)`);
      return count;
    },
    updateUserTracks: async (id, trackIds) => { await updateUserTracks(user, id, trackIds); await refresh(); notify('Tracks updated'); },
    createTicket: async (p) => { await createSupportTicket(user, p); await refresh(); notify('Ticket sent to High Board & HR'); },
    resolveTicket: async (id, reply) => { await resolveSupportTicket(user, id, reply); await refresh(); notify('Ticket marked Done'); },
    rateSession: async (p) => { await addSessionFeedback(user, p); await refresh(); notify('Evaluation submitted'); },
    reviewJoinRequest: async (id, status) => { await reviewJoinRequest(user, id, status); await refresh(); notify(`Join request ${status}`); },
    createEvent: async (p) => { await createEvent(user, p); const evs = await fetchPublicEvents(); setPublicEvents(evs); await refresh(); notify('Event published'); },
    deleteEvent: async (id) => { await deleteEvent(user, id); const evs = await fetchPublicEvents(); setPublicEvents(evs); await refresh(); notify('Event removed'); },
  };

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <EventBanner
        user={user}
        events={data.events || publicEvents}
        onCreateEvent={actions.createEvent}
        onDeleteEvent={actions.deleteEvent}
      />
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 sm:p-6 pb-20 sm:pb-10">
        <Navbar
          onUpdateCredentials={async (creds) => {
            await updateOwnCredentials(user, creds);
            await refresh();
            notify('Credentials updated');
          }}
        />

      {/* Top Navigation Tabs: Sessions first, then Manage (High Board) + Tracks/Overview */}
      <div className="flex flex-wrap gap-2.5 mb-6">
        <button
          type="button"
          onClick={() => setTab('sessions')}
          className={`paper-btn px-4 py-2 text-sm ${
            tab === 'sessions' ? 'bg-[#FBBC04] text-[#231f2e]' : 'bg-[var(--paper-sm)]'
          }`}
        >
          {t('sessionsTab')}
        </button>

        {user.role === 'high_board' ? (
          <>
            <button
              type="button"
              onClick={() => setTab('manage')}
              className={`paper-btn px-4 py-2 text-sm ${
                tab === 'manage' ? 'bg-[#EA4335] text-white' : 'bg-[var(--paper-sm)]'
              }`}
            >
              {lang === 'ar' ? 'الإدارة والاعتمادات (Manage)' : 'Manage'}
            </button>
            <button
              type="button"
              onClick={() => setTab('workspace')}
              className={`paper-btn px-4 py-2 text-sm ${
                tab === 'workspace' ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper-sm)]'
              }`}
            >
              {lang === 'ar' ? 'التراكات واللجان' : 'Tracks & Committees'}
            </button>
          </>
        ) : allowedTracks.length <= 1 ? (
          <button
            type="button"
            onClick={() => setTab('workspace')}
            className={`paper-btn px-4 py-2 text-sm ${
              tab === 'workspace' ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper-sm)]'
            }`}
          >
            {activeTrack.name}
          </button>
        ) : (
          allowedTracks.map((tr) => (
            <button
              key={tr.id}
              type="button"
              onClick={() => {
                setSelectedTrackId(tr.id);
                setTab('workspace');
              }}
              className={`paper-btn px-3.5 py-2 text-sm ${
                tab === 'workspace' && activeTrack.id === tr.id ? 'bg-[#4285F4] text-white' : 'bg-[var(--paper-sm)]'
              }`}
            >
              {tr.name}
            </button>
          ))
        )}
      </div>

      <Suspense fallback={<div className="py-10 text-center font-display text-lg">Loading...</div>}>
        {tab === 'sessions' ? (
          <>
            <SessionsTab
              user={user}
              sessions={data.sessions}
              sessionFeedback={data.sessionFeedback || []}
              allowedTracks={allowedTracks}
              onAddSession={actions.addSession}
              onRateSession={actions.rateSession}
            />
            {user.role === 'high_board' && (
              <HighBoardDashboard
                user={user}
                data={data}
                mode="sessions_extras"
                selectedTrackId={activeTrack.id}
                onSelectTrack={setSelectedTrackId}
                actions={actions}
              />
            )}
          </>
        ) : user.role === 'high_board' ? (
          <HighBoardDashboard
            user={user}
            data={data}
            mode={tab === 'manage' ? 'manage' : 'tracks'}
            selectedTrackId={activeTrack.id}
            onSelectTrack={setSelectedTrackId}
            actions={actions}
          />
        ) : user.role === 'lead' || user.role === 'co_lead' || isHrCoreTeam(user) ? (
          <TrackWorkspace user={user} track={activeTrack} data={data} actions={actions} />
        ) : isManagerialCoreAsMember(user) ? (
          <MemberDashboard user={user} track={activeTrack} data={data} actions={actions} />
        ) : user.role === 'core_team' ? (
          <CoreTeamDashboard user={user} track={activeTrack} data={data} actions={actions} />
        ) : (
          <MemberDashboard user={user} track={activeTrack} data={data} actions={actions} />
        )}
      </Suspense>

      <FloatingHelpWidget
        user={user}
        tickets={data.supportTickets || []}
        onCreateTicket={actions.createTicket}
        onResolveTicket={actions.resolveTicket}
      />

      {toastMsg && (
        <div
          role="status"
          style={{ backgroundColor: '#34A853', color: '#ffffff' }}
          className="paper-card-sm fixed bottom-5 start-5 z-50 px-4 py-2 text-xs font-extrabold"
        >
          {toastMsg}
        </div>
      )}
      </main>
      <Footer extraBottomPad />
    </div>
  );
}

class PortalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="paper-card max-w-md w-full p-5 space-y-3 border-s-8 border-s-[#EA4335]">
            <h2 className="font-display text-xl text-[#EA4335]">Something went wrong</h2>
            <p className="text-xs font-bold text-[var(--mute)] break-words">
              {this.state.error?.message || 'Unexpected UI error'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="paper-btn bg-[#4285F4] text-white px-4 py-2 text-xs"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <PortalErrorBoundary>
      <LanguageProvider>
        <AuthProvider>
          <PortalShell />
        </AuthProvider>
      </LanguageProvider>
    </PortalErrorBoundary>
  );
}
