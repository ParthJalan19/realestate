import { describe, it, expect } from 'vitest';
import { validateLayout, atomicWalls, pathBetween } from '../src/flats/schema.js';
import signature from '../src/flats/layouts/signature.json';
import { assetUrl } from '../src/assets.js';

const base = () => ({
  entry: 'a',
  rooms: [{ id: 'a', rect: [0, 0, 4, 4] }, { id: 'b', rect: [4, 0, 4, 4] }],
  openings: [{ type: 'door', at: [4, 2], w: 1, rooms: ['a', 'b'] }]
});

describe('validateLayout', () => {
  it('accepts a valid layout', () => expect(validateLayout(base())).toEqual([]));
  it('flags overlapping rooms', () => {
    const l = base(); l.rooms[1].rect = [3, 0, 4, 4];
    expect(validateLayout(l).join()).toMatch(/overlap/);
  });
  it('flags a door to an unknown room', () => {
    const l = base(); l.openings[0].rooms = ['a', 'zzz'];
    expect(validateLayout(l).join()).toMatch(/unknown room zzz/);
  });
  it('flags an unreachable room', () => {
    const l = base(); l.openings = [];
    expect(validateLayout(l).join()).toMatch(/unreachable/);
  });
});

describe('atomicWalls', () => {
  it('shared wall appears once with both rooms', () => {
    const w = atomicWalls(base().rooms).filter(w => w.axis === 'z' && w.c === 4);
    expect(w).toHaveLength(1); expect(w[0].rooms.sort()).toEqual(['a', 'b']);
  });
});

describe('pathBetween', () => {
  it('routes through the door', () => {
    const p = pathBetween(base(), 'a', 'b');
    expect(p.some(([x, z]) => x === 4 && z === 2)).toBe(true);
  });
});

describe('signature layout', () => {
  it('is valid', () => expect(validateLayout(signature)).toEqual([]));
  it('has the plan rooms', () => {
    const ids = signature.rooms.map(r => r.id);
    for (const id of ['master', 'ensuite', 'living', 'kitchen', 'bedroom2', 'bath2', 'balcony']) expect(ids).toContain(id);
  });
  it('is 13.9 m wide like the plan', () => {
    const max = Math.max(...signature.rooms.map(r => r.rect[0] + r.rect[2]));
    expect(max).toBeCloseTo(13.9, 1);
  });
  it('photo keys resolve or are skipped without error', () => {
    for (const r of signature.rooms) for (const k of r.photos || []) expect(typeof (assetUrl(k) ?? '')).toBe('string');
    const missing = signature.rooms.flatMap(r => r.photos || []).filter(k => !assetUrl(k));
    expect(missing).toEqual([]);
  });
});
