import * as THREE from 'three';

const cache = new Map();
const hasDoc = () => typeof document !== 'undefined';

function canvasTex(name, size, draw) {
  if (!hasDoc()) return null;
  if (cache.has(name)) return cache.get(name);
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  cache.set(name, t); return t;
}

let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const grain = (x, s, amt) => { const img = x.getImageData(0, 0, s, s), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(img, 0, 0); };

/** Polished marble: soft blurred under-veins, sharp hairline veins, subtle cloud, tile joint. */
const marbleTex = () => canvasTex('marble', 1024, (x, s) => {
  x.fillStyle = '#f2eee6'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(rnd() * s, rnd() * s, 0, rnd() * s, rnd() * s, 80 + rnd() * 200); g.addColorStop(0, `rgba(${200 + rnd() * 30},${195 + rnd() * 30},${185 + rnd() * 30},.10)`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
  const vein = (blur, w, a, n) => {
    x.filter = `blur(${blur}px)`;
    for (let i = 0; i < n; i++) {
      x.strokeStyle = `rgba(${120 + rnd() * 40},${115 + rnd() * 40},${112 + rnd() * 40},${a * (0.4 + rnd() * 0.6)})`; x.lineWidth = w * (0.5 + rnd());
      x.beginPath(); let px = rnd() * s, py = rnd() * s, dir = rnd() * 6.28; x.moveTo(px, py);
      for (let k = 0; k < 26; k++) { dir += (rnd() - 0.5) * 0.9; px += Math.cos(dir) * 38; py += Math.sin(dir) * 38; x.lineTo(px, py); }
      x.stroke();
    }
    x.filter = 'none';
  };
  vein(6, 9, 0.12, 9); vein(1.4, 2.6, 0.24, 14); vein(0.4, 1, 0.34, 22);
  grain(x, s, 5);
  x.strokeStyle = 'rgba(80,72,60,.18)'; x.lineWidth = 3; x.strokeRect(0, 0, s, s); // tile joint
});
/** Engineered oak: staggered boards, per-board tone, wavy grain, pores, occasional knots, bevelled gaps. */
const oakTex = () => canvasTex('oak', 1024, (x, s) => {
  const boards = 8, w = s / boards;
  for (let i = 0; i < boards; i++) {
    const off = rnd() * s, len = s * (0.5 + rnd() * 0.5); // two boards stacked end to end per column
    for (const [y0, y1] of [[0, (off % s)], [(off % s), s]]) {
      if (y1 - y0 < 4) continue;
      const hue = 29 + rnd() * 6, sat = 34 + rnd() * 12, lig = 58 + rnd() * 10;
      x.fillStyle = `hsl(${hue},${sat}%,${lig}%)`; x.fillRect(i * w, y0, w, y1 - y0);
      for (let g = 0; g < 46; g++) { const gx = i * w + rnd() * w; x.strokeStyle = `rgba(${90 + rnd() * 40},${55 + rnd() * 30},${20 + rnd() * 20},${0.04 + rnd() * 0.12})`; x.lineWidth = 0.6 + rnd() * 1.8; x.beginPath(); x.moveTo(gx, y0); for (let yy = y0; yy <= y1; yy += 24) x.lineTo(gx + Math.sin(yy * 0.021 + g) * 3 + (rnd() - 0.5) * 1.2, yy); x.stroke(); }
      for (let p = 0; p < 90; p++) { x.fillStyle = `rgba(70,40,15,${0.08 + rnd() * 0.14})`; x.fillRect(i * w + rnd() * w, y0 + rnd() * (y1 - y0), 0.8, 2 + rnd() * 5); }
      if (rnd() < 0.18) { const kx = i * w + w * (0.3 + rnd() * 0.4), ky = y0 + (y1 - y0) * rnd(), g = x.createRadialGradient(kx, ky, 0, kx, ky, 14); g.addColorStop(0, 'rgba(70,40,15,.55)'); g.addColorStop(1, 'rgba(70,40,15,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(kx, ky, 9, 16, 0, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(50,28,8,.5)'; x.fillRect(i * w, y0, w, 1.5); // butt joint
    }
    x.fillStyle = 'rgba(40,22,6,.55)'; x.fillRect(i * w, 0, 2, s); x.fillStyle = 'rgba(255,240,215,.22)'; x.fillRect(i * w + 2, 0, 1.5, s); // gap + bevel highlight
  }
  grain(x, s, 6);
});
/** Fine plaster / render grain, used as a bump map. */
const noiseTex = () => canvasTex('noise', 256, (x, s) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, s, s);
  const img = x.getImageData(0, 0, s, s), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const v = 128 + (rnd() - 0.5) * 70; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  x.putImageData(img, 0, 0);
});
const tileTex = () => canvasTex('tile', 512, (x, s) => {
  x.fillStyle = '#e6e2d9'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < 18; i++) { const g = x.createRadialGradient(rnd() * s, rnd() * s, 0, rnd() * s, rnd() * s, 120); g.addColorStop(0, `rgba(${200 + rnd() * 25},${196 + rnd() * 25},${186 + rnd() * 25},.12)`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); }
  grain(x, s, 7);
  x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(5, 5, s - 10, 3); x.fillRect(5, 5, 3, s - 10);
  x.strokeStyle = 'rgba(110,100,86,.5)'; x.lineWidth = 4; x.strokeRect(0, 0, s, s); // grout
});
const deckTex = () => canvasTex('deck', 512, (x, s) => {
  for (let i = 0; i < 8; i++) { x.fillStyle = `hsl(${26 + rnd() * 4},${14 + rnd() * 8}%,${58 + rnd() * 10}%)`; x.fillRect(0, (i * s) / 8, s, s / 8 - 4); for (let g = 0; g < 26; g++) { x.fillStyle = `rgba(60,40,20,${rnd() * 0.1})`; x.fillRect(rnd() * s, (i * s) / 8, 8 + rnd() * 60, 1); } x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, (i * s) / 8 + s / 8 - 4, s, 4); }
  grain(x, s, 8);
});
/** Light grain for furniture timber: near-white so the theme colour tints it. Also used as its own bump map. */
const timberTex = () => canvasTex('timber', 512, (x, s) => {
  x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, s, s);
  for (let g = 0; g < 160; g++) { const gy = rnd() * s; x.strokeStyle = `rgba(${90 + rnd() * 50},${90 + rnd() * 50},${90 + rnd() * 50},${0.06 + rnd() * 0.2})`; x.lineWidth = 0.6 + rnd() * 2.2; x.beginPath(); x.moveTo(0, gy); for (let xx = 0; xx <= s; xx += 32) x.lineTo(xx, gy + Math.sin(xx * 0.018 + g) * 4 + (rnd() - 0.5) * 1.5); x.stroke(); }
  for (let p = 0; p < 500; p++) { x.fillStyle = `rgba(60,60,60,${0.08 + rnd() * 0.14})`; x.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 6, 0.8); }
  grain(x, s, 5);
});
/** Woven fabric micro-structure (bump only). */
const weaveTex = () => canvasTex('weave', 128, (x, s) => {
  x.fillStyle = '#808080'; x.fillRect(0, 0, s, s);
  for (let i = 0; i < s; i += 3) { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(i, 0, 1, s); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(0, i, s, 1); }
  grain(x, s, 22);
});

/** metres each texture tile covers */
const FLOOR = {
  marble: { tex: marbleTex, m: 1.6, rough: 0.1, metal: 0.04, coat: 0.7 },
  oak: { tex: oakTex, m: 2.4, rough: 0.42, metal: 0, coat: 0.2, bump: 0.5 },
  tile: { tex: tileTex, m: 0.9, rough: 0.2, metal: 0, coat: 0.5 },
  deck: { tex: deckTex, m: 1.4, rough: 0.8, metal: 0, bump: 0.4 },
  stone: { tex: marbleTex, m: 2.4, rough: 0.3, metal: 0, coat: 0.3 }
};

export function floorMaterial(kind) {
  const f = FLOOR[kind] || FLOOR.marble;
  const k = 'fm-' + kind;
  if (!cache.has(k)) { const map = f.tex(); cache.set(k, new THREE.MeshPhysicalMaterial({ map, roughness: f.rough, metalness: f.metal, envMapIntensity: 0.9, clearcoat: f.coat || 0, clearcoatRoughness: 0.12, bumpMap: f.bump ? map : null, bumpScale: f.bump || 0 })); }
  return cache.get(k);
}
export const tileMetres = kind => (FLOOR[kind] || FLOOR.marble).m;

const std = (name, props) => { if (!cache.has(name)) cache.set(name, new THREE.MeshPhysicalMaterial(props)); return cache.get(name); };
const soft = new Set();
/** Upholstery materials get big bevels (see shapes.js). */
export const isSoft = m => soft.has(m.uuid);
const timber = (name, props) => { const t = timberTex(); return std(name, { ...props, map: t, bumpMap: t, bumpScale: 0.55 }); };
const cloth = (name, props) => { const w = weaveTex(); const m = std(name, { ...props, bumpMap: w, bumpScale: 0.6, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(0xffffff) }); soft.add(m.uuid); return m; };
export const M = {
  plaster: () => { const k = !cache.has('plaster'); const m = std('plaster', { color: 0xe2d9c8, roughness: 0.9, sheen: 0.25, sheenRoughness: 0.9 }); if (k && noiseTex()) { const n = noiseTex().clone(); n.repeat.set(5, 5); n.needsUpdate = true; m.bumpMap = n; m.bumpScale = 0.2; } return m; },
  roomB: () => std('roomB', { color: 0xe8e0d2, roughness: 0.94 }),
  roomC: () => std('roomC', { color: 0xe3dccf, roughness: 0.9 }),
  plasterDark: () => std('plasterDark', { color: 0xe4ddd0, roughness: 0.92 }),
  ceiling: () => { const k = !cache.has('ceiling'); const m = std('ceiling', { color: 0xfffdf8, roughness: 0.95, sheen: 0.2, sheenRoughness: 1 }); if (k && noiseTex()) { const n = noiseTex().clone(); n.repeat.set(7, 7); n.needsUpdate = true; m.bumpMap = n; m.bumpScale = 0.12; } return m; },
  glass: () => std('glass', { color: 0xcfe3ea, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, envMapIntensity: 1.2, depthWrite: false }),
  mirror: () => std('mirror', { color: 0xdfe7ea, roughness: 0.04, metalness: 1, envMapIntensity: 1.2 }),
  trim: () => std('trim', { color: 0xf6f1e8, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.3 }),
  frame: () => std('frame', { color: 0x3a3631, roughness: 0.4, metalness: 0.6 }),
  wood: () => timber('wood', { color: 0xb98f62, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35 }),
  walnut: () => timber('walnut', { color: 0x6b4a33, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
  fabric: () => cloth('fabric', { color: 0xe6dfd1, roughness: 1 }),
  fabricAccent: () => cloth('fabricAccent', { color: 0xb9a98a, roughness: 1 }),
  sage: () => cloth('sage', { color: 0x9fae96, roughness: 1 }),
  linen: () => cloth('linen', { color: 0xf8f4ec, roughness: 1 }),
  stone: () => std('stone2', { color: 0xf3efe6, map: marbleTex(), roughness: 0.18, metalness: 0.02, clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: 1 }),
  brass: () => std('brass', { color: 0xc2a06a, roughness: 0.28, metalness: 1, envMapIntensity: 1.3 }),
  dark: () => std('dark', { color: 0x2b2926, roughness: 0.6 }),
  leaf: () => std('leaf', { color: 0x6f8a5c, roughness: 0.9 }),
  water: () => std('water', { color: 0x8ec9d8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 }),
  steel: () => std('steel', { color: 0xc9cdd0, roughness: 0.3, metalness: 0.8 })
};

/** Shared glowing light-panel material; brightness follows time of day. */
export const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff3d6, toneMapped: false, side: THREE.DoubleSide });
export const setLampLevel = (k, tint = [1, 0.95, 0.84], on = 1) => lampMat.color.setRGB(tint[0], tint[1], tint[2]).multiplyScalar(on * (0.8 + 0.5 * k) + (1 - on) * 0.18);
