import { describe, it, expect, vi } from 'vitest';
import { buildFlat, WALL_H } from '../src/flats/build-flat.js';
import signature from '../src/flats/layouts/signature.json';

describe('buildFlat quiet', () => {
  it('logs no THREE errors or warnings while building', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {}), warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    buildFlat(signature); const n = err.mock.calls.length + warn.mock.calls.length; err.mockRestore(); warn.mockRestore();
    expect(n).toBe(0);
  });
});

describe('buildFlat', () => {
  const f = buildFlat(signature);
  it('returns bounds for every room', () => {
    for (const r of signature.rooms) expect(f.rooms[r.id].bounds.isBox3).toBe(true);
  });
  it('dollhouse cuts walls and hides ceilings; inside restores', () => {
    f.setMode('dollhouse'); expect(f.walls.scale.y).toBeLessThan(0.5); expect(f.ceilings.visible).toBe(false);
    f.setMode('inside'); expect(f.walls.scale.y).toBe(1); expect(f.ceilings.visible).toBe(true);
    expect(WALL_H).toBeGreaterThan(2.4);
  });
  it('builds a route that visits every tour stop', () => {
    expect(f.stops).toHaveLength(signature.tour.length);
    expect(f.route.length).toBeGreaterThan(signature.tour.length);
  });
  it('merges static geometry into a small draw-call budget', () => {
    const count = o => { let n = 0; o.traverse(m => { if (m.isMesh) n++; }); return n; };
    expect(count(f.walls)).toBeLessThan(25); expect(count(f.ceilings)).toBeLessThan(10);
    let total = 0; f.group.traverse(m => { if (m.isMesh) total++; });
    expect(total).toBeLessThan(120);
  });
  it('dresses the rooms for inside mode only', () => {
    const decor = f.group.children.find(c => c.children.length && c !== f.walls && c !== f.ceilings && c.visible !== undefined && c.children.some(k => k.isMesh) && c.userData.decor);
    expect(decor).toBeTruthy(); f.setMode('dollhouse'); expect(decor.visible).toBe(false); f.setMode('inside'); expect(decor.visible).toBe(true);
  });
  it('dispose does not throw', () => expect(() => f.dispose()).not.toThrow());
});
