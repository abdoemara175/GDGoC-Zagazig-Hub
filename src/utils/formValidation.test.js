import { describe, expect, it } from 'vitest';
import { validateJoinRequest, validateSessionForm } from './formValidation';

describe('formValidation', () => {
  it('validates Guest join request email and 11-digit Egyptian phone', () => {
    expect(validateJoinRequest({ name: 'Ab', email: 'a@b.com', phone: '01012345678' }).ok).toBe(false);
    expect(validateJoinRequest({ name: 'Ahmed Ali', email: 'not-an-email', phone: '01012345678' }).ok).toBe(false);
    expect(validateJoinRequest({ name: 'Ahmed Ali', email: 'a@b.com', phone: '010123' }).ok).toBe(false);
    const valid = validateJoinRequest({ name: 'Ahmed Ali', email: 'ahmed@gmail.com', phone: '٠١٠١٢٣٤٥٦٧٨' });
    expect(valid.ok).toBe(true);
    expect(valid.normalizedPhone).toBe('01012345678');
  });

  it('validates Session title, meeting URL, date, and time range', () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(validateSessionForm({ title: '', link: 'https://meet.google.com/abc', date: today }).ok).toBe(false);
    expect(validateSessionForm({ title: 'AI 101', link: 'just random text', date: today }).ok).toBe(false);
    expect(validateSessionForm({ title: 'AI 101', link: 'https://discord.gg/abc', date: '2020-01-01' }).ok).toBe(false);
    expect(
      validateSessionForm({
        title: 'AI 101',
        link: 'https://t.me/gdgzag',
        date: today,
        startTime: '20:00',
        endTime: '19:00',
      }).ok
    ).toBe(false);
    expect(
      validateSessionForm({
        title: 'AI 101',
        link: 'https://meet.google.com/abc-defg-hij',
        date: today,
        startTime: '20:00',
        endTime: '22:00',
      }).ok
    ).toBe(true);
  });
});
