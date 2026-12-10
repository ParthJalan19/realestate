import * as THREE from 'three';
import { M, lampMat, isSoft } from './materials.js';
import { rbox } from './shapes.js';

const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(rbox(w, h, d, isSoft(mat)), mat); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; return m; };
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 14) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.position.set(x, y + h / 2, z); m.castShadow = true; return m; };
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };

export function roomKind(room) {
  const s = `${room.id} ${room.name || ''}`.toLowerCase();
  if (/bath|ensuite|spa|toilet|powder|wc|shower/.test(s)) return 'bath';
  if (/wardrobe|dressing|closet/.test(s)) return 'wardrobe';
  if (/bed|master|guest|suite|nursery/.test(s)) return 'bed';
  if (/living|lounge|family|sitting/.test(s)) return 'living';
  if (/dining/.test(s)) return 'dining';
  if (/kitchen|pantry|scullery/.test(s)) return 'kitchen';
  if (/study|library|office|den/.test(s)) return 'study';
  if (/foyer|entrance|entry|gallery|lobby|corridor|hall|reception|lift|elevator/.test(s)) return 'hall';
  return 'other';
}

const TALL = new Set(['wardrobe', 'shelf', 'counter', 'fridge', 'lift', 'column', 'stair', 'tv', 'desk_reception']);
const nearTall = (furniture, x, z, r) => (furniture || []).some(f => TALL.has(f.t) && Math.hypot(f.at[0] - x, f.at[1] - z) < Math.max(r, (f.s ? Math.max(f.s[0], f.s[1]) / 2 : 0.8) + 0.5));
const nearAny = (furniture, x, z, r) => (furniture || []).some(f => f.t !== 'rug' && f.t !== 'art' && Math.hypot(f.at[0] - x, f.at[1] - z) < r + (f.s ? Math.max(f.s[0], f.s[1]) / 2 : 0.4));

/** Place an object on a wall: axis 'x' wall runs along x at z=c; sign = which side the room is on. */
function onWall(o, axis, c, along, sign, off, y = 0) {
  if (axis === 'x') o.position.set(along, y, c + sign * off); else { o.position.set(c + sign * off, y, along); o.rotation.y = Math.PI / 2; }
  return o;
}

function framedArt(w, h, accent, accent2) {
  return G(box(w, h, 0.04, M.dark(), 0, 0, 0), box(w - 0.1, h - 0.1, 0.05, accent, 0, 0.05, 0.002),
    box((w - 0.1) * 0.55, (h - 0.1) * 0.5, 0.056, accent2, -(w - 0.1) * 0.12, 0.05 + (h - 0.1) * 0.28, 0.004), cyl(0.12, 0.12, 0.058, M.brass(), (w - 0.1) * 0.22, 0.05 + (h - 0.1) * 0.62, 0.004, 20).rotateX(Math.PI / 2));
}

/** Framed art on a solid wall piece [a,b]. Returns [] when the wall is too short or something tall is in front. */
export function wallArt(room, kind, axis, c, a, b, sign, t, furniture, idx = 0) {
  if (!['living', 'dining', 'bed', 'hall', 'study'].includes(kind)) return [];
  const L = b - a; if (L < 1.5) return [];
  const mid = (a + b) / 2, px = axis === 'x' ? mid : c, pz = axis === 'x' ? c : mid;
  if (nearTall(furniture, px, pz, 1.0)) return [];
  const w = Math.min(1.3, L - 0.6), h = kind === 'hall' ? 1.2 : 0.95, pal = [[M.fabricAccent(), M.sage()], [M.sage(), M.brass()], [M.brass(), M.fabricAccent()]][idx % 3];
  const o = framedArt(w, h, pal[0], pal[1]);
  return [onWall(o, axis, c, mid, sign, t / 2 + 0.025, kind === 'bed' ? 1.25 : 1.15)];
}

/** Floor-to-ceiling curtains gathered at both ends of a window/glass opening (indoor rooms only). */
export function curtains(room, axis, c, a, b, sign, t, wallH) {
  if (room.outdoor) return [];
  const out = [], w = Math.min(0.55, (b - a) * 0.22);
  for (const [s, e] of [[a - 0.02, a - 0.02 + w], [b + 0.02 - w, b + 0.02]]) {
    const o = G(box(e - s, wallH - 0.08, 0.1, M.fabric(), 0, 0, 0), box(e - s, 0.04, 0.12, M.brass(), 0, wallH - 0.1, 0));
    out.push(onWall(o, axis, c, (s + e) / 2, sign, t / 2 + 0.07, 0));
  }
  const rod = box(b - a + 0.1, 0.03, 0.04, M.brass(), 0, wallH - 0.1, 0); out.push(onWall(rod, axis, c, (a + b) / 2, sign, t / 2 + 0.07, 0));
  return out;
}

const shade = (r, h, y, x = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, h, 18, 1, true), lampMat); m.material = lampMat; m.position.set(x, y + h / 2, z); return m; };
const lampBase = (x, y, z, h = 0.3) => cyl(0.05, 0.07, h, M.brass(), x, y, z, 12);

/** Small props attached to a furniture spec, in the furniture's local space. */
export function extrasFor(spec, wallH) {
  const [w, d] = spec.s || [1, 1], g = new THREE.Group();
  switch (spec.t) {
    case 'table': {
      const n = Math.max(2, Math.round(w / 0.85));
      for (let i = 0; i < n; i++) { const x = -w / 2 + (w / n) * (i + 0.5); g.add(cyl(0.006, 0.006, wallH - 1.75, M.dark(), x, 1.75, 0, 4), shade(0.17, 0.22, 1.55, x, 0), cyl(0.012, 0.012, 0.1, M.brass(), x, 1.75, 0, 6)); }
      g.add(cyl(0.07, 0.05, 0.22, M.stone(), 0, 0.75, 0, 12), box(0.16, 0.16, 0.16, M.leaf(), 0, 0.97, 0));
      break;
    }
    case 'island': {
      for (const x of [-w * 0.25, w * 0.25]) g.add(cyl(0.006, 0.006, wallH - 1.8, M.dark(), x, 1.8, 0, 4), shade(0.15, 0.2, 1.6, x, 0));
      g.add(box(0.3, 0.05, 0.22, M.wood(), -w * 0.3, 0.95, 0.05), cyl(0.05, 0.05, 0.1, M.leaf(), w * 0.3, 0.95, 0, 10));
      break;
    }
    case 'bed': {
      for (const sx of [-1, 1]) g.add(lampBase(sx * (w / 2 + 0.4), 0.45, -d / 2 + 0.25), shade(0.12, 0.18, 0.75, sx * (w / 2 + 0.4), -d / 2 + 0.25));
      g.add(box(w, 0.1, 0.5, M.fabricAccent(), 0, 0.53, d / 2 - 0.25)); // bed runner
      break;
    }
    case 'sofa': {
      g.add(cyl(0.012, 0.012, 1.45, M.brass(), w / 2 + 0.4, 0, -d / 2 + 0.2, 6), cyl(0.12, 0.12, 0.02, M.dark(), w / 2 + 0.4, 0, -d / 2 + 0.2, 14), shade(0.2, 0.28, 1.4, w / 2 + 0.4, -d / 2 + 0.2));
      g.add(box(0.45, 0.4, 0.45, M.sage(), w / 2 + 0.4 - 0.6, 0, d / 2 + 0.2)); // pouf
      break;
    }
    case 'coffee': {
      g.add(box(0.28, 0.04, 0.2, M.fabricAccent(), -w * 0.2, 0.42, 0), box(0.24, 0.03, 0.17, M.sage(), -w * 0.2, 0.46, 0), cyl(0.06, 0.05, 0.2, M.brass(), w * 0.22, 0.42, 0.04, 12), box(0.1, 0.12, 0.1, M.leaf(), w * 0.22, 0.62, 0.04));
      break;
    }
    case 'console': {
      g.add(box(0.7, 0.9, 0.03, M.mirror(), 0, 1.15, -d / 2 + 0.04), box(0.76, 0.96, 0.02, M.brass(), 0, 1.12, -d / 2 + 0.025));
      g.add(cyl(0.06, 0.05, 0.24, M.stone(), -w * 0.3, 0.83, 0, 12), box(0.3, 0.05, 0.2, M.walnut(), w * 0.28, 0.83, 0));
      break;
    }
    case 'desk': {
      g.add(box(0.34, 0.02, 0.24, M.dark(), 0, 0.78, -0.05), lampBase(w / 2 - 0.2, 0.78, -d / 2 + 0.2, 0.28), shade(0.1, 0.14, 1.06, w / 2 - 0.2, -d / 2 + 0.2));
      break;
    }
    case 'vanity': {
      g.add(box(0.28, 0.12, 0.16, M.linen(), -w * 0.3, 0.85, 0), cyl(0.035, 0.035, 0.18, M.brass(), w * 0.3, 0.85, 0.02, 10));
      break;
    }
    case 'tub': { g.add(box(0.5, 0.03, 0.3, M.linen(), 0, 0.72, d / 2 + 0.12)); break; }
    default: return null;
  }
  return g;
}

/** One corner plant per eligible room (two in living rooms) where nothing else stands. */
export function cornerPlants(room, kind, furniture, makePlant) {
  if (!['living', 'bed', 'hall', 'dining', 'study'].includes(kind) || room.outdoor || room.solid) return [];
  const [x, z, w, d] = room.rect; if (w * d < 7) return [];
  const m = 0.55, corners = [[x + m, z + m], [x + w - m, z + m], [x + m, z + d - m], [x + w - m, z + d - m]], out = [];
  for (const [cx, cz] of corners) {
    if (out.length >= (kind === 'living' ? 2 : 1)) break;
    if (nearAny(furniture, cx, cz, 0.9)) continue;
    const p = makePlant(); p.position.set(cx, 0, cz); p.rotation.y = (cx * 7 + cz * 3) % 6; p.scale.setScalar(0.85 + ((cx + cz) % 0.3)); out.push(p);
  }
  return out;
}

/** Fluted timber feature wall with a glowing top cove and a brass inlay, as in the reference interiors. Living and bedroom walls only. */
export function slatWall(room, kind, axis, c, a, b, sign, t, furniture) {
  if (kind !== 'living' && kind !== 'bed') return [];
  const L = b - a; if (L < 2.4) return [];
  const mid = (a + b) / 2, px = axis === 'x' ? mid : c, pz = axis === 'x' ? c : mid;
  if (nearTall(furniture, px, pz, 1.2)) return [];
  const w = Math.min(L - 0.4, 3.2), H = 2.55, n = Math.floor(w / 0.075), g = new THREE.Group();
  g.add(box(w, H, 0.02, M.walnut(), 0, 0, 0));
  for (let i = 0; i < n; i++) g.add(box(0.045, H - 0.12, 0.035, M.wood(), -w / 2 + (i + 0.5) * (w / n), 0.06, 0.02));
  g.add(box(w, 0.025, 0.05, lampMat, 0, H - 0.04, 0.03));
  g.add(box(w, 0.012, 0.05, M.brass(), 0, 0.02, 0.03)); g.add(box(0.012, H, 0.05, M.brass(), -w / 2, 0, 0.03)); g.add(box(0.012, H, 0.05, M.brass(), w / 2, 0, 0.03));
  return [onWall(g, axis, c, mid, sign, t / 2 + 0.012, 0)];
}

/** Brass globe pendant cluster at three heights (living and dining rooms). */
export function pendants(x, z, wallH) {
  const g = new THREE.Group(), gold = M.brass();
  [[-0.35, 0.1, 1.15], [0.1, -0.15, 0.85], [0.4, 0.2, 1.4]].forEach(([dx, dz, drop]) => {
    g.add(cyl(0.006, 0.006, drop, gold, dx, wallH - drop, dz, 6));
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), gold); s.position.set(dx, wallH - drop - 0.1, dz); g.add(s);
    const gl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), lampMat); gl.position.set(dx, wallH - drop - 0.2, dz); g.add(gl);
  });
  g.position.set(x, 0, z); return g;
}
