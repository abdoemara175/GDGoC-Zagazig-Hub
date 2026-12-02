import { describe, it, expect, beforeAll } from 'vitest';
import { renderToString } from 'react-dom/server';
import { LanguageProvider } from '../context/LanguageContext';
import HighBoardDashboard from './HighBoardDashboard';

beforeAll(() => {
  globalThis.localStorage = { getItem: () => null, setItem: () => {} };
});

describe('HighBoardDashboard Manage mode render safety', () => {
  it('renders Manage mode cleanly without throwing on Firestore-like user data', () => {
    const user = {
      id: 'u1',
      name: 'Abdelrahman Emara',
      role: 'high_board',
      title: 'Chapter Lead',
      trackIds: ['ai'],
      active: true,
    };
    const data = {
      users: [
        user,
        { id: 'u2', name: 'Lead One', email: 'lead1@example.com', role: 'lead', trackIds: ['ai'], active: false },
        { id: 'u3', name: 'Board Two', email: 'hb@example.com', role: 'high_board', title: 'Technical Lead', trackIds: ['ai'], active: true, online: true, lastSeenAt: { toMillis: () => Date.now() } },
      ],
      tasks: [],
      progress: [],
      sessions: [],
      announcements: [],
      materials: [],
      joinRequests: [{ id: 'jr1', name: 'Guest', email: 'g@example.com', phone: '01012345678', trackId: 'ai', status: 'pending' }],
      auditLogs: [],
    };
    const actions = {
      createTask: async () => {},
      deleteTask: async () => {},
      addAnnouncement: async () => {},
      addMaterial: async () => {},
      deleteMaterial: async () => {},
      toggleUserActive: async () => {},
      batchToggleUserActive: async () => {},
      batchUpdateUserPhones: async () => 0,
      createUser: async () => {},
      reviewJoinRequest: async () => {},
    };
    const html = renderToString(
      <LanguageProvider>
        <HighBoardDashboard user={user} data={data} mode="manage" selectedTrackId="ai" onSelectTrack={() => {}} actions={actions} />
      </LanguageProvider>
    );
    expect(html).toContain('Account Directory');
  });
});
