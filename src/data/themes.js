import { Color } from 'three';
import { M, floorMaterial } from '../flats/materials.js';

/** Finish themes. Colours are hex strings; applied by mutating the shared cached materials. */
export const THEMES = [
  { id: 'ivory', name: 'Ivory & Brass', swatch: '#efe6d8', plaster: '#eee6d8', roomB: '#e9dfce', roomC: '#e4dccd', plasterDark: '#e0d6c4', wood: '#b98f62', walnut: '#6b4a33', fabric: '#e6dfd1', fabricAccent: '#b9a98a', sage: '#9fae96', brass: '#c2a06a',
    floor: { marble: '#ffffff', stone: '#ffffff', oak: '#ffffff', tile: '#ffffff', deck: '#ffffff' }, stone: '#f1ece1', glass: '#ffffff' },
  { id: 'sage', name: 'Walnut & Sage', swatch: '#8fa088', plaster: '#e4e7da', roomB: '#cdd7c2', roomC: '#dfe6d6', plasterDark: '#cfd5c4', wood: '#8a6a4a', walnut: '#4a3224', fabric: '#d6dccb', fabricAccent: '#6f8a6a', sage: '#53705a', brass: '#b8935a',
    floor: { marble: '#f2f4ec', stone: '#eef0e6', oak: '#c9b08c', tile: '#e6ead9', deck: '#c9b08c' }, stone: '#e9e7d9', glass: '#f0fbf4' },
  { id: 'midnight', name: 'Midnight & Gold', swatch: '#2f3640', plaster: '#454b55', roomB: '#2f3a4d', roomC: '#3a3f47', plasterDark: '#2f333b', wood: '#5b4331', walnut: '#1f1a17', fabric: '#8b8f98', fabricAccent: '#2a3446', sage: '#c2a06a', brass: '#d6b068',
    floor: { marble: '#a9aeb6', stone: '#9ea3ab', oak: '#6f5a46', tile: '#8a9098', deck: '#8b7a66' }, stone: '#cfd3d9', glass: '#dbe6f7' },
  { id: 'terracotta', name: 'Terracotta Sand', swatch: '#c4704f', plaster: '#f0dcc8', roomB: '#e7b79a', roomC: '#efd2b6', plasterDark: '#e2c5a9', wood: '#a06b46', walnut: '#6e3f26', fabric: '#ead2b8', fabricAccent: '#b5654a', sage: '#8c9a6a', brass: '#c79a58',
    floor: { marble: '#f5e8d8', stone: '#f0dfca', oak: '#d6a878', tile: '#e9c9a8', deck: '#d6a878' }, stone: '#f0dcc4', glass: '#fff3e6' },
  { id: 'blush', name: 'Blush & Stone', swatch: '#d6a9a3', plaster: '#f3e5e1', roomB: '#ecc9c6', roomC: '#efd9d4', plasterDark: '#e6d1cb', wood: '#b79a86', walnut: '#7a5d52', fabric: '#efdcd8', fabricAccent: '#c79a96', sage: '#a9b4b0', brass: '#c6a47c',
    floor: { marble: '#f6eeec', stone: '#e9e1de', oak: '#d4bba8', tile: '#efe3df', deck: '#d4bba8' }, stone: '#e8dfdc', glass: '#fdeef2' },
  { id: 'ocean', name: 'Ocean Blue', swatch: '#4f7fa3', plaster: '#e6eef2', roomB: '#c3d6e3', roomC: '#d6e5ee', plasterDark: '#c9d8e0', wood: '#a9825a', walnut: '#4a3a2e', fabric: '#d8e3ea', fabricAccent: '#2f5f84', sage: '#5f93b3', brass: '#bda070',
    floor: { marble: '#f1f5f8', stone: '#e8eef2', oak: '#d1b992', tile: '#dde8ef', deck: '#c9b08c' }, stone: '#e6edf0', glass: '#e4f3ff' },
  { id: 'olive', name: 'Olive & Clay', swatch: '#7b7f4a', plaster: '#ece9d6', roomB: '#d9d9ae', roomC: '#e4dfc4', plasterDark: '#d5d0b4', wood: '#94714a', walnut: '#53392a', fabric: '#dcd8bd', fabricAccent: '#7b7f4a', sage: '#6d7a45', brass: '#b5925a',
    floor: { marble: '#f4f1e3', stone: '#ece8d6', oak: '#cdb48a', tile: '#e8e2c8', deck: '#c4aa80' }, stone: '#ebe7d4', glass: '#f3f9e8' },
  { id: 'lavender', name: 'Lavender Mist', swatch: '#a99bc4', plaster: '#eeeaf3', roomB: '#d9d0e8', roomC: '#e4def0', plasterDark: '#d9d2e3', wood: '#a38d7c', walnut: '#5c4a4a', fabric: '#e2dcec', fabricAccent: '#8b7bb0', sage: '#9fb0b8', brass: '#c4a47c',
    floor: { marble: '#f7f5fa', stone: '#ece9f1', oak: '#d6c3b4', tile: '#ebe7f2', deck: '#cdbba9' }, stone: '#ece8f1', glass: '#f1ebff' }
];
/** Whole-house wall colours. Applied to every room: living areas lightest, bedrooms truest, wet rooms softest. */
export const WALL_COLOURS = [
  { id: 'warm-white', name: 'Warm White', hex: '#f1e9dc' }, { id: 'sand', name: 'Sand', hex: '#dcc9a4' }, { id: 'mustard', name: 'Mustard', hex: '#d9b050' },
  { id: 'terracotta', name: 'Terracotta', hex: '#cc7a5a' }, { id: 'coral', name: 'Coral', hex: '#e39a86' }, { id: 'blush', name: 'Blush', hex: '#e6b4b2' },
  { id: 'lavender', name: 'Lavender', hex: '#b3a3d4' }, { id: 'dusty-blue', name: 'Dusty Blue', hex: '#8ea4c0' }, { id: 'ocean', name: 'Ocean', hex: '#6a98bb' },
  { id: 'sky', name: 'Sky', hex: '#a8c8e2' }, { id: 'mint', name: 'Mint', hex: '#b3d6c4' }, { id: 'sage', name: 'Sage', hex: '#a2b895' },
  { id: 'olive', name: 'Olive', hex: '#8a9060' }, { id: 'charcoal', name: 'Charcoal', hex: '#4b5058' }, { id: 'navy', name: 'Navy', hex: '#34476b' }
];
export const wallById = id => WALL_COLOURS.find(w => w.id === id) || null;
export function wallTints(hex) {
  const base = new Color(hex), white = new Color('#ffffff'), dark = new Color(hex).multiplyScalar(0.7);
  return { plaster: base.clone().lerp(white, 0.42), roomB: base.clone(), roomC: base.clone().lerp(white, 0.62), plasterDark: dark, ceiling: white.clone().lerp(base, 0.07) };
}

export const themeById = id => THEMES.find(t => t.id === id) || THEMES[0];

const towerMats = {};
/** Tower glass tints: multiply the curtain-wall texture; `pane` tints balcony glass and the free-standing glass screens. */
export const GLASS_TINTS = [
  { id: 'blue', name: 'Sky Blue', hex: '#7fb4e6', color: '#ffffff', pane: '#cfe4ea' },
  { id: 'aqua', name: 'Aqua', hex: '#58d0e0', color: '#6fdcf0', pane: '#aeeef5' },
  { id: 'emerald', name: 'Emerald', hex: '#3fbf8a', color: '#5fe0a4', pane: '#a6f0cc' },
  { id: 'bronze', name: 'Bronze', hex: '#c8894f', color: '#eea25e', pane: '#f0cfa6' },
  { id: 'gold', name: 'Champagne', hex: '#e2c36b', color: '#f2d070', pane: '#f6e4aa' },
  { id: 'rose', name: 'Rose', hex: '#e08fa6', color: '#f08fae', pane: '#f7c4d2' },
  { id: 'violet', name: 'Violet', hex: '#9a86e0', color: '#a08af2', pane: '#cdbff7' },
  { id: 'graphite', name: 'Graphite', hex: '#5d6875', color: '#7e8996', pane: '#9aa6b2' }
];
export const glassById = id => GLASS_TINTS.find(g => g.id === id) || GLASS_TINTS[0];

/** Tower scene registers its materials so facade colours follow the theme. */
export function registerTowerMaterials(m) { Object.assign(towerMats, m); }

export function applyGlass(id) {
  const g = glassById(id);
  if (towerMats.facade) towerMats.facade.color.set(g.color);
  for (const p of towerMats.panes || []) p.color.set(g.pane);
}

export function applyTheme(id, wallId = null) {
  const t = themeById(id);
  for (const k of ['plaster', 'roomB', 'roomC', 'plasterDark', 'wood', 'walnut', 'fabric', 'fabricAccent', 'sage', 'brass']) M[k]().color.set(t[k]);
  for (const kind of Object.keys(t.floor)) floorMaterial(kind).color.set(t.floor[kind]);
  if (towerMats.stone) towerMats.stone.color.set(t.stone);
  if (towerMats.brass) towerMats.brass.color.set(t.brass);
  const w = wallById(wallId);
  if (w) { const k = wallTints(w.hex); M.plaster().color.copy(k.plaster); M.roomB().color.copy(k.roomB); M.roomC().color.copy(k.roomC); M.plasterDark().color.copy(k.plasterDark); M.ceiling().color.copy(k.ceiling); }
  else M.ceiling().color.set('#fffdf8');
}
