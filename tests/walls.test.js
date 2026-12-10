import { describe, it, expect } from 'vitest';
import { WALL_COLOURS, wallTints, wallById, applyTheme } from '../src/data/themes.js';
import { M } from '../src/flats/materials.js';

describe('whole-home wall colours', () => {
  it('has unique ids and valid hex values', () => {
    expect(new Set(WALL_COLOURS.map(w => w.id)).size).toBe(WALL_COLOURS.length);
    for (const w of WALL_COLOURS) expect(w.hex).toMatch(/^#[0-9a-f]{6}$/i);
  });
  it('wet rooms are lighter than bedrooms, living areas in between', () => {
    const k = wallTints('#6a98bb'), l = c => c.getHSL({}).l;
    expect(l(k.roomC)).toBeGreaterThan(l(k.plaster)); expect(l(k.plaster)).toBeGreaterThan(l(k.roomB));
  });
  it('applies to every wall material and resets with the theme', () => {
    applyTheme('ivory', 'terracotta');
    const t = wallTints(wallById('terracotta').hex);
    expect(M.roomB().color.getHex()).toBe(t.roomB.getHex()); expect(M.plaster().color.getHex()).toBe(t.plaster.getHex());
    applyTheme('ivory', null); expect(M.plaster().color.getHexString()).toBe('eee6d8');
  });
});
