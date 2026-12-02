import { describe, it, expect } from 'vitest';
import { getSessionState, getTaskCountdown, formatCountdown } from './countdown';

describe('countdown helpers', () => {
  it('locks session link until 5 minutes before start and unlocks during session', () => {
    const sess = { date: '2026-12-10', startTime: '20:00', endTime: '22:00' };
    const start = new Date('2026-12-10T20:00:00').getTime();

    expect(getSessionState(sess, start - 10 * 60_000).linkEnabled).toBe(false);
    expect(getSessionState(sess, start - 10 * 60_000).status).toBe('upcoming');

    expect(getSessionState(sess, start - 4 * 60_000).linkEnabled).toBe(true);
    expect(getSessionState(sess, start - 4 * 60_000).status).toBe('starting_soon');

    expect(getSessionState(sess, start + 30 * 60_000).linkEnabled).toBe(true);
    expect(getSessionState(sess, start + 30 * 60_000).status).toBe('live');

    expect(getSessionState(sess, start + 125 * 60_000).linkEnabled).toBe(false);
    expect(getSessionState(sess, start + 125 * 60_000).status).toBe('ended');
  });

  it('computes task deadline countdown and formats duration', () => {
    const end = new Date('2026-12-10T23:59:59').getTime();
    const res = getTaskCountdown('2026-12-10', end - 3661_000);
    expect(res.hasDeadline).toBe(true);
    expect(res.expired).toBe(false);
    expect(formatCountdown(res.remainingMs)).toBe('01:01:01');
  });
});
