import { describe, it, expect, beforeEach } from 'vitest';
import { DemoBackend } from './demoBackend';
import { buildCsvContent } from './csvExport';
import { getAllowedTracks, isHrCoreTeam, isManagerialCoreAsMember } from '../utils/roleAccess';

describe('Extreme Integration & Security Audit', () => {
  let backend;

  beforeEach(() => {
    backend = new DemoBackend(null);
  });

  it('neutralizes CSV formula injection payloads (=, +, -, @)', () => {
    const csv = buildCsvContent(
      ['Name', 'Username'],
      [
        ['=CMD|calc', '+1+1'],
        ['-2+3', '@SUM(A1:A2)'],
      ]
    );
    expect(csv).toContain("'=CMD|calc");
    expect(csv).toContain("'+1+1");
    expect(csv).toContain("'-2+3");
    expect(csv).toContain("'@SUM(A1:A2)");
  });

  it('simulates Lead, Co-Lead, Technical Core Team, and Member material & spotlight permissions', () => {
    // Lead adds a material and sets Best Core Team + Best Members (up to 5)
    backend.addMaterial('u_ai_lead', {
      trackId: 'ai',
      title: 'Intro to Neural Nets',
      category: 'youtube',
      url: 'https://youtube.com/watch?v=abc',
      targetRoles: ['all'],
    });
    backend.setBestMembers('u_ai_lead', 'ai', {
      showBestMembers: true,
      bestMemberIds: ['u_mem_ai_1', 'u_mem_ai_2'],
      bestMemberNames: ['Member 1', 'Member 2'],
    });
    backend.setBestCoreTeam('u_ai_lead', 'ai', {
      showBestMembers: true,
      bestMemberIds: ['u_core_ai'],
      bestMemberNames: ['Core AI'],
    });

    // Technical Core Team can add material in their track, but cannot delete Lead's material
    backend.addMaterial('u_core_ai', {
      trackId: 'ai',
      title: 'Colab Notebook',
      category: 'document',
      url: 'https://colab.research.google.com/drive/123',
      targetRoles: ['member'],
    });
    const coreData = backend.getAll('u_core_ai');
    expect(coreData.materials.length).toBe(2);
    const leadMat = coreData.materials.find((m) => m.title === 'Intro to Neural Nets');
    expect(() => backend.deleteMaterial('u_core_ai', leadMat.id)).toThrow('FORBIDDEN');

    // Member cannot add or delete materials, and cannot edit Best Members or Best Core Team
    expect(() =>
      backend.addMaterial('u_mem_ai_1', {
        trackId: 'ai',
        title: 'Hack',
        category: 'other',
        url: 'https://example.com',
      })
    ).toThrow('FORBIDDEN');
    expect(() =>
      backend.setBestMembers('u_mem_ai_1', 'ai', { showBestMembers: true, bestMemberIds: [] })
    ).toThrow('FORBIDDEN');
    expect(() =>
      backend.setBestCoreTeam('u_mem_ai_1', 'ai', { showBestMembers: true, bestMemberIds: [] })
    ).toThrow('FORBIDDEN');
  });

  it('enforces HR Core Team vs Managerial BD/Branding Core Team boundaries', () => {
    const hrCore = { role: 'core_team', trackIds: ['hr', 'ai'] };
    const bdCore = { role: 'core_team', trackIds: ['bd'] };
    const brandingCore = { role: 'core_team', trackIds: ['graphic-design'] };

    expect(isHrCoreTeam(hrCore)).toBe(true);
    expect(getAllowedTracks(hrCore).map((t) => t.id)).toEqual(['ai', 'hr']);

    expect(isManagerialCoreAsMember(bdCore)).toBe(true);
    expect(isManagerialCoreAsMember(brandingCore)).toBe(true);
    expect(isHrCoreTeam(bdCore)).toBe(false);
  });
});
