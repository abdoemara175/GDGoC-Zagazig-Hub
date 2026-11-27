import { describe, it, expect } from 'vitest';
import { translations } from './translations';
import { TRACKS } from '../config/tracks';

describe('translations & track invariants', () => {
  it('has matching keys in en and ar dictionaries', () => {
    const enKeys = Object.keys(translations.en).sort();
    const arKeys = Object.keys(translations.ar).sort();
    expect(arKeys).toEqual(enKeys);
  });

  it('keeps all 17 track names in English', () => {
    expect(TRACKS).toHaveLength(17);
    for (const track of TRACKS) {
      expect(/^[\x20-\x7E]+$/.test(track.name)).toBe(true);
    }
  });
});
