import { describe, it, expect } from 'vitest';
import { floorToZone, floorForZone, clampFloor, floorLabel } from '../src/data/floors.js';
import { parseHash, buildHash } from '../src/ui/router.js';

describe('floors', () => {
  it('maps floors to zones at every boundary', () => {
    const cases = [[0, 'lobby'], [1, 'signature'], [30, 'signature'], [31, 'grand'], [40, 'grand'], [41, 'sky'], [60, 'sky'], [61, 'crown'], [71, 'crown']];
    for (const [f, z] of cases) expect(floorToZone(f)).toBe(z);
  });
  it('clamps junk', () => { expect(clampFloor(999)).toBe(71); expect(clampFloor(-4)).toBe(0); expect(clampFloor('abc')).toBe(0); expect(clampFloor(12.6)).toBe(13); });
  it('keeps floor when inside the zone, else default', () => { expect(floorForZone('sky', 55)).toBe(55); expect(floorForZone('sky', 12)).toBe(50); });
  it('labels', () => { expect(floorLabel(0)).toBe('Ground'); expect(floorLabel(7)).toBe('Floor 07'); });
});
describe('router floor links', () => {
  it('parses floor and derives zone', () => expect(parseHash('#floor=45&room=gallery')).toEqual({ floor: 45, zone: 'sky', room: 'gallery' }));
  it('ignores a bad floor', () => expect(parseHash('#floor=abc')).toEqual({}));
  it('round-trips', () => { const s = { floor: 38, zone: 'grand', room: 'living' }; expect(parseHash(buildHash(s))).toEqual(s); });
});

import { floorY, floorAt } from '../src/world/tower-geometry.js';
describe('floorAt', () => {
  it('inverts floorY for every floor, mid-slab and just below the next', () => {
    for (let n = 0; n <= 71; n++) { expect(floorAt(floorY(n) + 0.5)).toBe(n); expect(floorAt(floorY(n) + 3.3)).toBe(n); }
  });
  it('clamps below ground and above roof', () => { expect(floorAt(-5)).toBe(0); expect(floorAt(9999)).toBe(71); });
});
