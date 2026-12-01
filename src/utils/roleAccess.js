import { TRACKS, TRACK_MAP } from '../config/tracks';

/**
 * True when the user is a Core Team member belonging to the HR committee.
 */
export function isHrCoreTeam(user) {
  return user?.role === 'core_team' && (user.trackIds || []).includes('hr');
}

/**
 * True when the user is a Core Team member in a non-HR managerial/committee track
 * (e.g., BD, Branding, Marketing, Graphic Design, Content, Photography, Video Editing, Network).
 * Per chapter policy, these members have standard Member-level access.
 */
export function isManagerialCoreAsMember(user) {
  if (!user || user.role !== 'core_team') return false;
  const ids = user.trackIds || [];
  if (ids.includes('hr') || ids.length === 0) return false;
  return ids.every((tid) => TRACK_MAP[tid]?.category === 'committee');
}

/**
 * Returns the list of tracks a user can access in the portal.
 * HR Core Team sees their assigned technical/managerial tracks, or all tracks if only 'hr' is set.
 */
export const BRANDING_SUBTRACKS = TRACKS.filter((t) => t.parent === 'branding').map((t) => t.id);

export function getAllowedTracks(user) {
  if (!user) return [];
  if (user.role === 'high_board') {
    const title = String(user.title || '').toLowerCase();
    if (title.includes('technical')) {
      return TRACKS.filter((tr) => tr.category === 'technical');
    }
    if (title.includes('managerial')) {
      return TRACKS.filter((tr) => tr.category === 'committee');
    }
    return TRACKS;
  }
  if (isHrCoreTeam(user)) {
    const assigned = (user.trackIds || []).filter((tid) => tid !== 'hr');
    if (assigned.length === 0) return TRACKS;
    return TRACKS.filter((tr) => (user.trackIds || []).includes(tr.id));
  }
  const ids = new Set(user.trackIds || []);
  if (ids.has('branding') && (user.role === 'lead' || user.role === 'co_lead')) {
    for (const sub of BRANDING_SUBTRACKS) ids.add(sub);
  }
  return TRACKS.filter((tr) => ids.has(tr.id));
}
