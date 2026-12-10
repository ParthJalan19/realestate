import { describe, it, expect } from 'vitest';
import { Director } from '../src/engine/director.js';
import { getQuality } from '../src/engine/quality.js';
const mk = () => ({ m: 0, u: 0, x: 0, mount() { this.m++; }, update() { this.u++; }, unmount() { this.x++; } });
describe('Director', () => {
  it('mounts only the active act and unmounts the previous', () => {
    const a = mk(), b = mk(), d = new Director({});
    d.register({ id: 'a', start: 0, end: 100, scene: a });
    d.register({ id: 'b', start: 100, end: 200, scene: b });
    d.update(30); expect(a.m).toBe(1); expect(b.m).toBe(0);
    d.update(150); expect(a.x).toBe(1); expect(b.m).toBe(1);
  });
  it('jumping far mounts the target once', () => {
    const a = mk(), b = mk(), c = mk(), d = new Director({});
    d.register({ id: 'a', start: 0, end: 100, scene: a });
    d.register({ id: 'b', start: 100, end: 200, scene: b });
    d.register({ id: 'c', start: 200, end: 300, scene: c });
    d.update(10); d.update(280); d.update(290);
    expect(b.m).toBe(0); expect(c.m).toBe(1);
  });
  it('shared scene stays mounted across acts', () => {
    const a = mk(), d = new Director({});
    d.register({ id: 'a1', start: 0, end: 100, scene: a });
    d.register({ id: 'a2', start: 100, end: 200, scene: a });
    d.update(10); d.update(150);
    expect(a.m).toBe(1); expect(a.x).toBe(0);
  });
});
describe('getQuality', () => {
  it('caps mobile', () => { const q = getQuality({ mobile: true, dpr: 3 }); expect(q.pixelRatio).toBeLessThanOrEqual(1.5); expect(q.shadows).toBe(false); });
  it('desktop full', () => { const q = getQuality({ dpr: 2 }); expect(q.pixelRatio).toBe(2); expect(q.shadows).toBe(true); });
});
