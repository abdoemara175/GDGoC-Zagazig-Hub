import { describe, it, expect, beforeEach } from 'vitest';
import { DemoBackend, generateDefaultPassword } from './demoBackend';
import { isSafeHttpUrl, safeHttpUrl } from '../utils/urlSafety';

describe('Security Audit & Penetration Test Suite', () => {
  let backend;

  beforeEach(() => {
    backend = new DemoBackend(null);
  });

  it('prevents IDOR: member cannot read other members profiles, feedback, or support tickets', () => {
    const m1Data = backend.getAll('u_mem_ai_1');
    expect(m1Data.users.every((u) => u.id === 'u_mem_ai_1')).toBe(true);
    expect(m1Data.feedback.every((f) => f.studentId === 'u_mem_ai_1')).toBe(true);
    expect(m1Data.supportTickets.every((t) => t.authorId === 'u_mem_ai_1')).toBe(true);
    expect(m1Data.auditLogs).toEqual([]);
    expect(m1Data.sessionFeedback).toEqual([]);
  });

  it('prevents cross-track IDOR: AI Lead cannot access or mutate Frontend track', () => {
    const aiLeadData = backend.getAll('u_ai_lead');
    expect(aiLeadData.tasks.every((t) => t.trackId === 'ai')).toBe(true);
    expect(() =>
      backend.createTask('u_ai_lead', { trackId: 'frontend', title: 'Hijack', deadline: '2026-12-01' })
    ).toThrow('FORBIDDEN');
    expect(() =>
      backend.setBestMembers('u_ai_lead', 'frontend', { showBestMembers: true, bestMemberIds: [] })
    ).toThrow('FORBIDDEN');
  });

  it('prevents RBAC privilege escalation: non-High-Board cannot provision users or resolve tickets', () => {
    for (const actorId of ['u_ai_lead', 'u_core_ai', 'u_mem_ai_1']) {
      expect(() =>
        backend.createUser(actorId, {
          name: 'Attacker',
          email: 'attacker@evil.com',
          phone: '01000000000',
          role: 'high_board',
          trackIds: ['ai'],
        })
      ).toThrow('FORBIDDEN');

      expect(() => backend.resolveTicket(actorId, 'tk1', 'Bypassed')).toThrow('FORBIDDEN');
    }
  });

  it('protects Chapter Lead from deactivation by other High Board admins', () => {
    expect(() => backend.toggleUserActive('u_tech_lead', 'u_chapter_lead', false)).toThrow('FORBIDDEN');
  });

  it('ensures no National ID PII is stored in user records or password generation', () => {
    const created = backend.createUser('u_chapter_lead', {
      name: 'Omar Hassan',
      email: 'omar.sec@gmail.com',
      phone: '01098765432',
      nationalId: '30101011234567',
      role: 'member',
      trackIds: ['cyber_security'],
    });
    expect(created.user.nationalId).toBeUndefined();
    expect(created.user.phone).toBeUndefined();
    expect(created.generatedPassword).toBe(generateDefaultPassword('Omar Hassan', '01098765432'));
  });

  it('blocks XSS payloads in URLs across all protocols', () => {
    const payloads = [
      'javascript:alert(1)',
      '  JaVaScRiPt:fetch("https://evil.com") ',
      'data:text/html,<script>alert(1)</script>',
      'vbscript:msgbox(1)',
      'file:///etc/passwd',
    ];
    for (const p of payloads) {
      expect(isSafeHttpUrl(p)).toBe(false);
      expect(safeHttpUrl(p)).toBe('#');
    }
  });
});
