import { describe, it, expect, beforeEach } from 'vitest';
import { DemoBackend, generateDefaultPassword } from './demoBackend';

describe('DemoBackend role & permission boundaries', () => {
  let backend;

  beforeEach(() => {
    backend = new DemoBackend(null);
  });

  it('generates lowercase password with interleaved 2 phone + 2 national ID digits', () => {
    expect(generateDefaultPassword('Ahmed Samir', '01012345678', '30101011234567')).toBe('ahmed8677');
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
});
