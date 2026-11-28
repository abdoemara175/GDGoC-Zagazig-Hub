import { describe, it, expect, beforeEach } from 'vitest';
import { DemoBackend, generateDefaultPassword } from './demoBackend';

describe('DemoBackend role & permission boundaries', () => {
  let backend;

  beforeEach(() => {
    backend = new DemoBackend(null);
  });

  it('generates lowercase password with mixed 3 phone digits', () => {
    expect(generateDefaultPassword('Ahmed Samir', '01012345678')).toBe('ahmed857');
  });

  it('prevents core_team from reading feedback or bestMembers', () => {
    const data = backend.getAll('u_core_ai');
    expect(data.feedback).toEqual([]);
    expect(data.bestMembers).toEqual({});
    expect(() =>
      backend.addFeedback('u_core_ai', {
        trackId: 'ai',
        taskId: 't1',
        studentId: 'u_mem_ai_1',
        text: 'Nice',
      })
    ).toThrow('FORBIDDEN');
  });

  it('prevents core_team from deleting tasks authored by a Lead', () => {
    expect(() => backend.deleteTask('u_core_ai', 't1')).toThrow('FORBIDDEN');
  });

  it('allows member to read only their own feedback and hides bestMembers', () => {
    const data = backend.getAll('u_mem_ai_1');
    expect(data.feedback.length).toBe(1);
    expect(data.feedback[0].studentId).toBe('u_mem_ai_1');
    expect(data.bestMembers).toEqual({});
  });

  it('allows track lead to read/update bestMembers (max 2) for their track only', () => {
    const data = backend.getAll('u_ai_lead');
    expect(data.bestMembers.ai.bestMemberIds).toEqual(['u_mem_ai_1', 'u_mem_ai_2']);
    expect(() =>
      backend.setBestMembers('u_ai_lead', 'frontend', { showBestMembers: true, bestMemberIds: [] })
    ).toThrow('FORBIDDEN');
  });

  it('locks support tickets after first resolution and restricts sessionFeedback to high_board', () => {
    backend.resolveTicket('u_chapter_lead', 'tk1', 'Access granted');
    expect(() => backend.resolveTicket('u_tech_lead', 'tk1', 'Duplicate')).toThrow('ALREADY_RESOLVED');

    backend.addSessionFeedback('u_mem_ai_1', {
      sessionId: 's2',
      contentRating: 5,
      instructorRating: 5,
      interactionRating: 4,
      comment: 'Great session',
    });
    expect(backend.getAll('u_ai_lead').sessionFeedback).toEqual([]);
    expect(backend.getAll('u_chapter_lead').sessionFeedback.length).toBe(1);
  });

  it('keeps test1..test5 credentials and Chapter Lead 123456 login active', () => {
    expect(backend.login('abdoemara.175@gmail.com', '123456').role).toBe('high_board');
    expect(backend.login('abdo', '123456').id).toBe('u_chapter_lead');
    expect(backend.login('test1', 'test').role).toBe('high_board');
    expect(backend.login('test2', 'test').role).toBe('lead');
    expect(backend.login('test3', 'test').role).toBe('co_lead');
    expect(backend.login('test4', 'test').role).toBe('core_team');
    expect(backend.login('test5', 'test').role).toBe('member');
    expect(() => backend.login('test5', 'wrong')).toThrow('INVALID_CREDENTIALS');
  });

  it('provisions new users without National ID using 3-digit phone password rule', () => {
    const res = backend.createUser('u_chapter_lead', {
      name: 'Mariam Ali',
      email: 'mariam.test@gmail.com',
      phone: '01284174848',
      role: 'member',
      trackIds: ['robotics'],
    });
    expect(res.generatedPassword).toBe('mariam844');
    expect(backend.login('mariam.test@gmail.com', 'mariam844').trackIds).toEqual(['robotics']);
  });

  it('enforces task creation and progress submission boundaries', () => {
    expect(() =>
      backend.createTask('u_mem_ai_1', { trackId: 'ai', title: 'Unauthorized', deadline: '2026-12-01' })
    ).toThrow('FORBIDDEN');

    backend.setProgress('u_mem_ai_1', {
      taskId: 't1',
      trackId: 'ai',
      status: 'submitted',
      submissionLink: 'https://github.com/example/solution',
    });

    const data = backend.getAll('u_mem_ai_1');
    const updated = data.progress.find((p) => p.taskId === 't1' && p.studentId === 'u_mem_ai_1');
    expect(updated.status).toBe('submitted');
    expect(updated.submissionLink).toBe('https://github.com/example/solution');
  });

  it('allows guest joinRequests while restricting read/review to High Board and Track Leads', () => {
    const req = backend.submitJoinRequest({
      name: 'Guest Applicant',
      email: 'guest.applicant@gmail.com',
      phone: '01011223344',
      university: 'Zagazig University',
      faculty: 'Computer and Information',
      major: 'CS',
      academicYear: '2nd Year',
      trackId: 'ai',
    });
    expect(req.status).toBe('pending');
    expect(backend.getAll('u_mem_ai_1').joinRequests).toEqual([]);
    expect(backend.getAll('u_chapter_lead').joinRequests.length).toBe(1);

    expect(() => backend.reviewJoinRequest('u_mem_ai_1', req.id, 'approved')).toThrow('FORBIDDEN');
    backend.reviewJoinRequest('u_chapter_lead', req.id, 'approved');
    expect(backend.getAll('u_chapter_lead').joinRequests[0].status).toBe('approved');
  });

  it('restricts global event banner creation to Chapter Lead, HR Lead, and Branding Lead', () => {
    expect(() =>
      backend.createEvent('u_ai_lead', {
        title: 'Unauthorized Event',
        brief: 'Test',
        registrationMethod: 'Form',
        registrationUrl: 'https://forms.gle/test',
      })
    ).toThrow('FORBIDDEN');

    const ev = backend.createEvent('u_chapter_lead', {
      title: 'GDG DevFest Zagazig',
      brief: 'Annual tech conference',
      registrationMethod: 'Register via form',
      registrationUrl: 'https://forms.gle/devfest',
    });
    expect(backend.getPublicEvents().length).toBe(1);
    expect(backend.getPublicEvents()[0].title).toBe('GDG DevFest Zagazig');
    backend.deleteEvent('u_chapter_lead', ev.id);
    expect(backend.getPublicEvents().length).toBe(0);
  });
});
