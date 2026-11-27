import { describe, it, expect, beforeEach } from 'vitest';
import { DemoBackend } from './demoBackend';

describe('Multi-role 11-user workflow simulation (4 Members, 2 Core Team, 3 Leads, 2 High Board + Dual-Role)', () => {
  let backend;

  beforeEach(() => {
    backend = new DemoBackend(null);
    const db = backend.load();

    // Ensure 2 High Board, 3 Leads, 2 Core Team, 4 Members + Dual-Role (Lead in frontend, Member in ui-ux)
    db.users.push(
      {
        id: 'u_lead_cyber',
        name: 'Eyad Eltaher',
        username: 'eyad',
        email: 'eyad@gdg-zagazig.app',
        password: 'p',
        role: 'lead',
        title: 'Cyber Security Lead',
        trackIds: ['cyber-security'],
        active: true,
      },
      {
        id: 'u_dual_hr_fe',
        name: 'Dual Role User',
        username: 'dual',
        email: 'dual@gdg-zagazig.app',
        password: 'p',
        role: 'lead',
        title: 'Frontend HR / UI-UX Member',
        trackIds: ['frontend', 'ui-ux'],
        trackRoles: { frontend: 'lead', 'ui-ux': 'member' },
        active: true,
      },
      {
        id: 'u_core_fe',
        name: 'Core FE',
        username: 'core_fe',
        email: 'core_fe@gdg-zagazig.app',
        password: 'p',
        role: 'core_team',
        title: 'Frontend Core Team',
        trackIds: ['frontend'],
        active: true,
      },
      {
        id: 'u_mem_fe_1',
        name: 'Member FE 1',
        username: 'mem_fe1',
        email: 'm1@gdg-zagazig.app',
        password: 'p',
        role: 'member',
        title: 'Member',
        trackIds: ['frontend'],
        active: true,
      },
      {
        id: 'u_mem_ui_1',
        name: 'Member UI 1',
        username: 'mem_ui1',
        email: 'm2@gdg-zagazig.app',
        password: 'p',
        role: 'member',
        title: 'Member',
        trackIds: ['ui-ux'],
        active: true,
      }
    );
    backend.save(db);
  });

  it('enforces dual-role isolation: lead in frontend, member-only in ui-ux', () => {
    // Can create task & give feedback in frontend
    const feTask = backend.createTask('u_dual_hr_fe', {
      trackId: 'frontend',
      title: 'React Hooks Lab',
      deadline: '2026-12-01',
    });
    expect(feTask.trackId).toBe('frontend');

    expect(() =>
      backend.addFeedback('u_dual_hr_fe', {
        trackId: 'frontend',
        taskId: feTask.id,
        studentId: 'u_mem_fe_1',
        text: 'Great hooks usage!',
      })
    ).not.toThrow();

    // CANNOT create task or give feedback in ui-ux where they are a member
    expect(() =>
      backend.createTask('u_dual_hr_fe', {
        trackId: 'ui-ux',
        title: 'Unauthorized UI Task',
        deadline: '2026-12-01',
      })
    ).toThrow('FORBIDDEN');

    expect(() =>
      backend.addFeedback('u_dual_hr_fe', {
        trackId: 'ui-ux',
        taskId: 't_ui',
        studentId: 'u_mem_ui_1',
        text: 'Unauthorized feedback',
      })
    ).toThrow('FORBIDDEN');
  });

  it('simulates full end-to-end flow across High Board, Leads, Core Team, and Members', () => {
    // 1. High Board creates targeted session for Core Team only
    backend.addSession('u_chapter_lead', {
      trackId: 'ai',
      targetRoles: ['core_team'],
      title: 'Core Team Sync',
      link: 'https://meet.google.com/core-sync',
      date: '2026-12-01',
      startTime: '20:00',
      endTime: '21:00',
    });

    // Core Team sees it; Member does NOT
    expect(backend.getAll('u_core_ai').sessions.some((s) => s.title === 'Core Team Sync')).toBe(true);
    expect(backend.getAll('u_mem_ai_1').sessions.some((s) => s.title === 'Core Team Sync')).toBe(false);

    // 2. Core Team posts task with image; Member completes it
    const t = backend.createTask('u_core_fe', {
      trackId: 'frontend',
      title: 'CSS Grid Poster',
      imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
      deadline: '2026-12-05',
    });
    backend.setProgress('u_mem_fe_1', { taskId: t.id, trackId: 'frontend', status: 'Done' });

    // 3. Lead sets up to 5 Best Members
    expect(() =>
      backend.setBestMembers('u_fe_lead', 'frontend', {
        showBestMembers: true,
        bestMemberIds: ['u_mem_fe_1'],
      })
    ).not.toThrow();

    // 4. Member submits post-session 3-criteria evaluation -> only High Board reads it
    backend.addSessionFeedback('u_mem_fe_1', {
      sessionId: 's1',
      contentRating: 5,
      instructorRating: 4,
      interactionRating: 5,
      comment: 'Very clear explanation!',
    });
    expect(backend.getAll('u_fe_lead').sessionFeedback).toEqual([]);
    expect(backend.getAll('u_tech_lead').sessionFeedback.length).toBe(1);
  });
});
