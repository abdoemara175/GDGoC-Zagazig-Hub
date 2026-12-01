import { describe, expect, it } from 'vitest';
import { TRACKS } from '../config/tracks';
import { getAllowedTracks, isHrCoreTeam, isManagerialCoreAsMember } from './roleAccess';

describe('roleAccess permissions', () => {
  it('scopes Technical Lead/Co-Lead to technical tracks and Managerial Lead to committee tracks', () => {
    const chapter = getAllowedTracks({ role: 'high_board', title: 'Chapter Lead' });
    expect(chapter.length).toBe(TRACKS.length);

    const techLead = getAllowedTracks({ role: 'high_board', title: 'Technical Lead' });
    expect(techLead.length).toBeGreaterThan(0);
    expect(techLead.every((t) => t.category === 'technical')).toBe(true);

    const techCoLead = getAllowedTracks({ role: 'high_board', title: 'Technical Co-Lead' });
    expect(techCoLead.every((t) => t.category === 'technical')).toBe(true);

    const mgrLead = getAllowedTracks({ role: 'high_board', title: 'Managerial Lead' });
    expect(mgrLead.length).toBeGreaterThan(0);
    expect(mgrLead.every((t) => t.category === 'committee')).toBe(true);

    const hrLead = getAllowedTracks({ role: 'high_board', title: 'HR Lead' });
    expect(hrLead.length).toBe(TRACKS.length);
  });

  it('grants HR Core Team access to assigned tracks or all tracks when unscoped', () => {
    const hrAll = { role: 'core_team', trackIds: ['hr'] };
    expect(isHrCoreTeam(hrAll)).toBe(true);
    expect(isManagerialCoreAsMember(hrAll)).toBe(false);
    expect(getAllowedTracks(hrAll).length).toBe(TRACKS.length);

    const hrScoped = { role: 'core_team', trackIds: ['hr', 'ai', 'bd'] };
    expect(isHrCoreTeam(hrScoped)).toBe(true);
    expect(getAllowedTracks(hrScoped).map((t) => t.id)).toEqual(['ai', 'bd', 'hr']);
  });

  it('treats BD and Branding Core Team as members while keeping Technical Core Team distinct', () => {
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['bd'] })).toBe(true);
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['branding'] })).toBe(true);
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['graphic-design'] })).toBe(true);
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['video-editing'] })).toBe(true);
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['marketing'] })).toBe(true);
    expect(isManagerialCoreAsMember({ role: 'core_team', trackIds: ['ai'] })).toBe(false);
    expect(isManagerialCoreAsMember({ role: 'member', trackIds: ['bd'] })).toBe(false);
  });

  it('grants Branding Lead/Co-Lead access to all 5 Branding sub-committees', () => {
    const brandingLead = getAllowedTracks({ role: 'lead', trackIds: ['branding'] }).map((t) => t.id);
    expect(brandingLead).toEqual([
      'branding',
      'content',
      'graphic-design',
      'marketing',
      'photography',
      'video-editing',
    ]);
  });
});
