import * as THREE from 'three';
import { M, isSoft, lampMat } from './materials.js';
import { rbox } from './shapes.js';

const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(rbox(w, h, d, isSoft(mat)), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; return m;
};
const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 16) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y + h / 2, z); m.castShadow = true; return m;
};
const G = (...c) => { const g = new THREE.Group(); g.add(...c); return g; };

function chair(x, z, rot) {
  const g = G(box(0.45, 0.06, 0.45, M.fabric(), 0, 0.44, 0), box(0.45, 0.5, 0.06, M.fabric(), 0, 0.48, -0.2),
    ...[[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].map(([a, b]) => box(0.04, 0.44, 0.04, M.dark(), a, 0, b)));
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}

export const FURN = {
  bed: ({ s: [w, d] = [1.8, 2.1] }) => G(
    box(w + 0.1, 0.28, d, M.wood(), 0, 0, 0), box(w, 0.25, d - 0.15, M.linen(), 0, 0.28, 0.05),
    box(w + 0.1, 1.0, 0.1, M.fabricAccent(), 0, 0, -d / 2 + 0.05),
    box(w * 0.4, 0.12, 0.4, M.fabric(), -w * 0.22, 0.53, -d / 2 + 0.4), box(w * 0.4, 0.12, 0.4, M.fabric(), w * 0.22, 0.53, -d / 2 + 0.4),
    box(w, 0.04, d * 0.4, M.sage(), 0, 0.53, d * 0.28),
    box(0.45, 0.45, 0.4, M.walnut(), -w / 2 - 0.4, 0, -d / 2 + 0.25), box(0.45, 0.45, 0.4, M.walnut(), w / 2 + 0.4, 0, -d / 2 + 0.25)),
  sofa: ({ s: [w, d] = [2.4, 0.95] }) => G(
    box(w, 0.4, d, M.fabric(), 0, 0.05, 0), box(w, 0.5, 0.25, M.fabric(), 0, 0.3, -d / 2 + 0.12),
    box(0.22, 0.28, d, M.fabric(), -w / 2 + 0.11, 0.3, 0), box(0.22, 0.28, d, M.fabric(), w / 2 - 0.11, 0.3, 0),
    box(0.5, 0.4, 0.14, M.sage(), -w * 0.28, 0.42, -d / 2 + 0.35), box(0.5, 0.4, 0.14, M.fabricAccent(), w * 0.28, 0.42, -d / 2 + 0.35)),
  armchair: () => G(box(0.9, 0.4, 0.9, M.fabricAccent(), 0, 0.05, 0), box(0.9, 0.5, 0.2, M.fabricAccent(), 0, 0.3, -0.35), box(0.15, 0.3, 0.9, M.fabricAccent(), -0.38, 0.3, 0), box(0.15, 0.3, 0.9, M.fabricAccent(), 0.38, 0.3, 0)),
  table: ({ s: [w, d] = [2, 0.95], chairs = 6 }) => {
    const g = G(box(w, 0.06, d, M.wood(), 0, 0.72, 0), box(0.12, 0.72, d * 0.7, M.walnut(), -w * 0.35, 0, 0), box(0.12, 0.72, d * 0.7, M.walnut(), w * 0.35, 0, 0));
    const per = Math.ceil(chairs / 2);
    for (let i = 0; i < per; i++) {
      const x = -w / 2 + (w / per) * (i + 0.5);
      g.add(chair(x, -d / 2 - 0.25, 0), chair(x, d / 2 + 0.25, Math.PI));
    }
    return g;
  },
  coffee: ({ s: [w, d] = [1.1, 0.7] }) => G(box(w, 0.04, d, M.stone(), 0, 0.38, 0), cyl(0.05, 0.05, 0.38, M.brass(), -w * 0.35, 0, 0), cyl(0.05, 0.05, 0.38, M.brass(), w * 0.35, 0, 0)),
  rug: ({ s: [w, d] = [2.5, 2] }) => { const r = box(w, 0.015, d, M.fabricAccent(), 0, 0, 0); r.castShadow = false; return G(r); },
  tv: ({ s: [w, d] = [1.6, 0.2] }) => G(box(w + 0.8, 0.5, d + 0.2, M.walnut(), 0, 0.3, 0), box(w, 0.9, 0.05, M.dark(), 0, 0.9, 0)),
  console: ({ s: [w, d] = [1.2, 0.4] }) => G(box(w, 0.06, d, M.wood(), 0, 0.8, 0), box(w, 0.6, 0.02, M.walnut(), 0, 0.2, -d / 2 + 0.02), box(0.05, 0.8, d, M.dark(), -w / 2 + 0.03, 0, 0), box(0.05, 0.8, d, M.dark(), w / 2 - 0.03, 0, 0)),
  wardrobe: ({ s: [w, d] = [2, 0.55] }) => {
    // panelled walnut carcass, fielded timber doors, glowing reveals and brass pulls, with a plinth and cornice
    const n = Math.max(2, Math.round(w / 0.62)), dw = w / n, g = G(box(w, 2.5, d, M.walnut(), 0, 0, 0), box(w + 0.04, 0.08, d + 0.04, M.dark(), 0, 0, 0), box(w + 0.04, 0.06, d + 0.04, M.walnut(), 0, 2.5, 0));
    for (let k = 0; k < n; k++) {
      const x = -w / 2 + (k + 0.5) * dw;
      g.add(box(dw - 0.03, 2.28, 0.025, M.wood(), x, 0.1, d / 2 + 0.012), box(dw - 0.17, 2.1, 0.012, M.walnut(), x, 0.19, d / 2 + 0.03), box(0.012, 0.42, 0.03, M.brass(), x + (k % 2 ? -1 : 1) * (dw / 2 - 0.07), 1.0, d / 2 + 0.05));
      if (k) g.add(box(0.012, 2.3, 0.02, lampMat, x - dw / 2, 0.1, d / 2 + 0.02));
    }
    return g;
  },
  island: ({ s: [w, d] = [1.8, 0.8] }) => G(box(w, 0.86, d, M.walnut(), 0, 0, 0), box(w + 0.08, 0.04, d + 0.08, M.stone(), 0, 0.86, 0), box(w - 0.1, 0.035, 0.01, M.brass(), 0, 0.62, d / 2 + 0.006), box(w - 0.1, 0.035, 0.01, M.brass(), 0, 0.36, d / 2 + 0.006), box(w, 0.07, d, M.dark(), 0, 0, 0)),
  mirror: ({ s: [w, d] = [0.9, 0.04] }) => G(box(w + 0.08, 2.1, 0.05, M.brass(), 0, 0.05, 0), box(w, 2.02, 0.06, M.mirror(), 0, 0.09, 0.005)),
  ottoman: ({ s: [w, d] = [1.1, 0.5] }) => G(box(w, 0.42, d, M.fabricAccent(), 0, 0.03, 0), box(w, 0.03, d, M.brass(), 0, 0, 0)),
  vanity: ({ s: [w, d] = [1.4, 0.55] }) => G(box(w, 0.8, d, M.walnut(), 0, 0, 0), box(w, 0.05, d + 0.04, M.stone(), 0, 0.8, 0), box(w * 0.5, 0.9, 0.04, new THREE.MeshStandardMaterial({ color: 0xdfe7ea, roughness: 0.05, metalness: 1 }), 0, 1.15, -d / 2 + 0.02)),
  toilet: () => G(box(0.4, 0.4, 0.55, M.stone(), 0, 0, 0.05), box(0.4, 0.5, 0.18, M.stone(), 0, 0.4, -0.22)),
  shower: ({ s: [w, d] = [1.2, 1.2] }) => {
    const g = G(box(w, 0.05, d, M.stone(), 0, 0, 0));
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(w, 2.1, 0.02), M.glass()); p1.position.set(0, 1.05, d / 2);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 2.1, d), M.glass()); p2.position.set(-w / 2, 1.05, 0);
    g.add(p1, p2);
    return g;
  },
  tub: ({ s: [w, d] = [1.8, 0.85] }) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(d / 2 - 0.02, w - d, 6, 16), M.stone()); m.rotation.z = Math.PI / 2; m.scale.set(1, 1, 1); m.position.y = 0.3; m.castShadow = true; return G(m); },
  island: ({ s: [w, d] = [2.4, 1] }) => G(box(w, 0.9, d, M.walnut(), 0, 0, 0), box(w + 0.1, 0.05, d + 0.1, M.stone(), 0, 0.9, 0),
    ...[-0.7, 0, 0.7].map(x => cyl(0.18, 0.18, 0.55, M.fabricAccent(), x * (w / 2.2), 0, d / 2 + 0.45))),
  counter: ({ s: [w, d] = [3, 0.65] }) => G(box(w, 0.9, d, M.walnut(), 0, 0, 0), box(w, 0.05, d + 0.03, M.stone(), 0, 0.9, 0), box(w, 0.9, 0.35, M.walnut(), 0, 1.5, -d / 2 + 0.17)),
  fridge: () => G(box(0.9, 2.0, 0.7, M.steel(), 0, 0, 0)),
  plant: () => G(cyl(0.2, 0.15, 0.4, M.stone(), 0, 0, 0), (() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), M.leaf()); m.position.y = 0.95; m.castShadow = true; return m; })(), cyl(0.03, 0.04, 0.5, M.walnut(), 0, 0.4, 0)),
  desk: ({ s: [w, d] = [1.6, 0.7] }) => G(box(w, 0.05, d, M.walnut(), 0, 0.73, 0), box(0.05, 0.73, d, M.dark(), -w / 2 + 0.05, 0, 0), box(0.05, 0.73, d, M.dark(), w / 2 - 0.05, 0, 0), chair(0, d / 2 + 0.3, Math.PI)),
  shelf: ({ s: [w, d] = [2, 0.35] }) => G(box(w, 2.3, d, M.walnut(), 0, 0, 0), ...[0.4, 0.9, 1.4, 1.9].map(y => box(w - 0.1, 0.03, d - 0.05, M.wood(), 0, y, 0.03))),
  lounger: ({ s: [w, d] = [0.7, 1.9] }) => G(box(w, 0.3, d, M.linen(), 0, 0.15, 0), box(w, 0.5, 0.15, M.linen(), 0, 0.3, -d / 2 + 0.2)),
  pool: ({ s: [w, d] = [8, 3] }) => { const m = box(w, 0.02, d, M.water(), 0, -0.04, 0); m.castShadow = false; return G(box(w + 0.4, 0.1, d + 0.4, M.stone(), 0, -0.12, 0), m); },
  bench: ({ s: [w, d] = [1.8, 0.5] }) => G(box(w, 0.08, d, M.wood(), 0, 0.42, 0), box(0.06, 0.42, d, M.dark(), -w / 2 + 0.1, 0, 0), box(0.06, 0.42, d, M.dark(), w / 2 - 0.1, 0, 0)),
  desk_reception: ({ s: [w, d] = [4, 1] }) => G(box(w, 1.1, d, M.stone(), 0, 0, 0), box(w + 0.1, 0.06, d + 0.1, M.brass(), 0, 1.1, 0)),
  lift: ({ s: [w, d] = [1.8, 0.2] }) => G(box(w, 2.4, d, M.steel(), 0, 0, 0), box(0.02, 2.2, d + 0.02, M.dark(), 0, 0.1, 0)),
  stair: ({ s: [w, d] = [1.2, 3] }) => { const g = new THREE.Group(); for (let i = 0; i < 12; i++) g.add(box(w, 0.18, d / 12, M.stone(), 0, i * 0.18, -d / 2 + (i + 0.5) * (d / 12))); return g; },
  column: () => G(cyl(0.3, 0.3, 2.9, M.stone(), 0, 0, 0, 24)),
  art: ({ s: [w, d] = [1.4, 0.05] }) => G(box(w, 1.0, d, M.fabricAccent(), 0, 1.2, 0))
};

export function makeFurniture(spec) {
  const fn = FURN[spec.t];
  if (!fn) return null;
  const g = fn(spec);
  g.position.set(spec.at[0], spec.y || 0, spec.at[1]);
  g.rotation.y = ((spec.r || 0) * Math.PI) / 180;
  return g;
}
