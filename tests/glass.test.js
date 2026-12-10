import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { GLASS_TINTS, glassById, applyGlass, registerTowerMaterials } from '../src/data/themes.js';

describe('tower glass tints', () => {
  it('has unique ids and falls back to the default for unknown ids', () => {
    expect(new Set(GLASS_TINTS.map(g => g.id)).size).toBe(GLASS_TINTS.length);
    expect(glassById('nope').id).toBe(GLASS_TINTS[0].id);
  });
  it('recolours the facade and every registered glass pane', () => {
    const facade = new THREE.MeshStandardMaterial(), pane = new THREE.MeshStandardMaterial();
    registerTowerMaterials({ facade, panes: [pane] });
    applyGlass('emerald');
    const g = glassById('emerald');
    expect(facade.color.getHexString()).toBe(new THREE.Color(g.color).getHexString());
    expect(pane.color.getHexString()).toBe(new THREE.Color(g.pane).getHexString());
  });
});
