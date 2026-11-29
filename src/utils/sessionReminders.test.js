import { describe, it, expect, beforeEach } from 'vitest';
import { evaluateSessionReminder } from './sessionReminders';

describe('sessionReminders 24h / 2h / 10m schedule', () => {
  const session = {
    id: 's1',
    title: 'Intro to Neural Networks',
    date: '2026-12-01',
    startTime: '20:00',
  };
  const startMs = new Date('2026-12-01T20:00:00').getTime();

  beforeEach(() => {
    // pure function tests
  });

  it('triggers 24h reminder ~24 hours before session', () => {
    const res = evaluateSessionReminder(session, startMs - 24 * 60 * 60 * 1000, 'en');
    expect(res?.stage).toBe('24h');
  });

  it('triggers 2h reminder 2 hours before session', () => {
    const res = evaluateSessionReminder(session, startMs - 120 * 60 * 1000, 'en');
    expect(res?.stage).toBe('2h');
  });

  it('triggers 10m "get ready" reminder 5-10 minutes before session', () => {
    const res = evaluateSessionReminder(session, startMs - 7 * 60 * 1000, 'ar');
    expect(res?.stage).toBe('10m');
    expect(res?.body).toContain('مشروبك');
  });

  it('returns null after session has started', () => {
    expect(evaluateSessionReminder(session, startMs + 60000, 'en')).toBeNull();
  });
});
