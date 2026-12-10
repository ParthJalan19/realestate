import { describe, it, expect } from 'vitest';
import { buildTower, floorY, ZONE_DEFS } from '../src/world/tower-geometry.js';
describe('tower geometry', () => {
  it('floors ascend', () => { expect(floorY(71)).toBeGreaterThan(floorY(1)); expect(floorY(1)).toBeGreaterThan(floorY(0)); });
  it('zones are contiguous and ordered', () => {
    const { zones } = buildTower();
    for (let i = 1; i < ZONE_DEFS.length; i++) expect(zones[ZONE_DEFS[i].id].yMin).toBeCloseTo(zones[ZONE_DEFS[i - 1].id].yMax);
    expect(zones.lobby.yMin).toBe(0);
  });
  it('stays under triangle budget', () => {
    const { group } = buildTower(); let tris = 0;
    group.traverse(o => {
      if (!o.geometry) return;
      const per = o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
      tris += per * (o.isInstancedMesh ? o.count : 1);
    });
    expect(tris).toBeLessThan(150000);
  });
});
