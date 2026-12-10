import { describe, it, expect } from 'vitest';
import { validateLayout } from '../src/flats/schema.js';
import { buildFlat } from '../src/flats/build-flat.js';
import { assetUrl } from '../src/assets.js';
import grand from '../src/flats/layouts/grand.json';
import sky from '../src/flats/layouts/sky.json';
import crown from '../src/flats/layouts/crown.json';
import lobby from '../src/flats/layouts/lobby.json';

const all = { grand, sky, crown, lobby };
describe.each(Object.entries(all))('%s layout', (name, l) => {
  it('is valid', () => expect(validateLayout(l)).toEqual([]));
  it('photo keys all resolve', () => {
    const missing = l.rooms.flatMap(r => r.photos || []).filter(k => !assetUrl(k));
    expect(missing).toEqual([]);
  });
  it('builds without error and tour is walkable', () => {
    const f = buildFlat(l);
    expect(f.tour.length).toBeGreaterThan(5);
    expect(f.route.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))).toBe(true);
    f.dispose();
  });
});
describe('required rooms', () => {
  it('sky has the plan rooms', () => {
    const ids = sky.rooms.map(r => r.id);
    for (const id of ['grand-living', 'chefs-kitchen', 'master-bedroom', 'master-spa', 'guest-suite-1', 'guest-suite-2', 'study-library']) expect(ids).toContain(id);
  });
});
