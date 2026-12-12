import * as THREE from 'three';
import { M, isSoft, lampMat } from './materials.js';
import { rbox } from './shapes.js';
const CER = new THREE.MeshPhysicalMaterial({ color: 0xf8f9f9, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xe4e8ec, metalness: 1, roughness: 0.14 });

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
  const g = G(box(0.46, 0.07, 0.44, M.fabric(), 0, 0.43, 0), box(0.42, 0.04, 0.4, M.fabricAccent(), 0, 0.5, 0.01),
    box(0.44, 0.42, 0.05, M.fabric(), 0, 0.5, -0.2), box(0.46, 0.04, 0.06, M.wood(), 0, 0.92, -0.2),
    ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([a, b]) => cyl(0.018, 0.014, 0.43, M.walnut(), a, 0, b, 8)));
  g.position.set(x, 0, z); g.rotation.y = rot; return g;
}

export const FURN = {
  bed: ({ s: [w, d] = [1.8, 2.1] }) => G(
    box(w + 0.16, 0.16, d + 0.06, M.walnut(), 0, 0.06, 0), box(w + 0.06, 0.12, d, M.dark(), 0, 0, 0),
    box(w, 0.24, d - 0.08, M.linen(), 0, 0.22, 0.03), box(w + 0.02, 0.05, d * 0.62, M.fabric(), 0, 0.46, d * 0.17),
    box(w + 0.02, 0.03, d * 0.3, M.sage(), 0, 0.51, d * 0.34),
    box(w + 0.3, 1.15, 0.1, M.fabricAccent(), 0, 0, -d / 2 - 0.02), box(w + 0.34, 0.05, 0.14, M.brass(), 0, 1.15, -d / 2 - 0.02),
    ...[-1, 1].map(k => box(w * 0.42, 0.14, 0.42, M.linen(), k * w * 0.23, 0.46, -d / 2 + 0.34)),
    ...[-1, 1].map(k => box(w * 0.3, 0.12, 0.3, M.fabricAccent(), k * w * 0.2, 0.6, -d / 2 + 0.52)),
    ...[-1, 1].map(k => G(box(0.5, 0.5, 0.42, M.walnut(), k * (w / 2 + 0.38), 0, -d / 2 + 0.25), box(0.46, 0.02, 0.01, M.brass(), k * (w / 2 + 0.38), 0.3, -d / 2 + 0.47), cyl(0.07, 0.09, 0.2, M.stone(), k * (w / 2 + 0.38), 0.5, -d / 2 + 0.25, 14), cyl(0.15, 0.1, 0.18, lampMat, k * (w / 2 + 0.38), 0.7, -d / 2 + 0.25, 14)))),
  sofa: ({ s: [w, d] = [2.4, 0.95] }) => {
    const n = Math.max(2, Math.round((w - 0.5) / 0.75)), cw = (w - 0.5) / n, g = G(
      box(w, 0.16, d, M.dark(), 0, 0.1, 0), box(w, 0.34, d - 0.04, M.fabric(), 0, 0.14, 0), box(w, 0.5, 0.24, M.fabric(), 0, 0.3, -d / 2 + 0.12),
      box(0.25, 0.3, d, M.fabric(), -w / 2 + 0.125, 0.3, 0), box(0.25, 0.3, d, M.fabric(), w / 2 - 0.125, 0.3, 0),
      ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(0.025, 0.02, 0.1, M.brass(), a * (w / 2 - 0.08), 0, b * (d / 2 - 0.08), 8)));
    for (let i = 0; i < n; i++) { const x = -w / 2 + 0.25 + cw * (i + 0.5); g.add(box(cw - 0.02, 0.14, d - 0.28, M.fabric(), x, 0.48, 0.1), box(cw - 0.03, 0.42, 0.16, M.fabric(), x, 0.48, -d / 2 + 0.34)); }
    g.add(box(0.46, 0.4, 0.13, M.sage(), -w * 0.3, 0.52, -d / 2 + 0.5), box(0.4, 0.38, 0.12, M.fabricAccent(), w * 0.3, 0.52, -d / 2 + 0.5), box(0.5, 0.04, 0.3, M.fabricAccent(), 0, 0.62, 0.15));
    return g;
  },
  armchair: () => G(box(0.9, 0.16, 0.9, M.dark(), 0, 0.1, 0), box(0.86, 0.3, 0.86, M.fabricAccent(), 0, 0.14, 0), box(0.62, 0.14, 0.62, M.fabric(), 0.0, 0.44, 0.08), box(0.9, 0.55, 0.2, M.fabricAccent(), 0, 0.3, -0.35), box(0.15, 0.3, 0.86, M.fabricAccent(), -0.38, 0.3, 0), box(0.15, 0.3, 0.86, M.fabricAccent(), 0.38, 0.3, 0),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => cyl(0.02, 0.015, 0.1, M.brass(), a * 0.36, 0, b * 0.36, 8))),
  table: ({ s: [w, d] = [2, 0.95], chairs = 6 }) => {
    const g = G(box(w, 0.06, d, M.wood(), 0, 0.72, 0), box(0.12, 0.72, d * 0.7, M.walnut(), -w * 0.35, 0, 0), box(0.12, 0.72, d * 0.7, M.walnut(), w * 0.35, 0, 0));
    const per = Math.ceil(chairs / 2);
    for (let i = 0; i < per; i++) {
      const x = -w / 2 + (w / per) * (i + 0.5);
      g.add(chair(x, -d / 2 - 0.25, 0), chair(x, d / 2 + 0.25, Math.PI));
    }
    return g;
  },
  coffee: ({ s: [w, d] = [1.1, 0.7] }) => G(box(w, 0.04, d, M.stone(), 0, 0.38, 0), box(w - 0.1, 0.03, d - 0.1, M.walnut(), 0, 0.17, 0), cyl(0.025, 0.025, 0.38, M.brass(), -w * 0.4, 0, -d * 0.35, 8), cyl(0.025, 0.025, 0.38, M.brass(), w * 0.4, 0, -d * 0.35, 8), cyl(0.025, 0.025, 0.38, M.brass(), -w * 0.4, 0, d * 0.35, 8), cyl(0.025, 0.025, 0.38, M.brass(), w * 0.4, 0, d * 0.35, 8),
    cyl(0.12, 0.09, 0.14, M.stone(), -w * 0.18, 0.42, 0, 16), box(0.3, 0.03, 0.22, M.fabricAccent(), w * 0.15, 0.42, 0.05), box(0.28, 0.025, 0.2, M.linen(), w * 0.15, 0.45, 0.05)),
  rug: ({ s: [w, d] = [2.5, 2] }) => { const r = box(w, 0.015, d, M.fabricAccent(), 0, 0, 0); r.castShadow = false; const b = box(w - 0.3, 0.018, d - 0.3, M.linen(), 0, 0, 0); b.castShadow = false; const c = box(w - 0.36, 0.02, d - 0.36, M.fabricAccent(), 0, 0, 0); c.castShadow = false; return G(r, b, c); },
  tv: ({ s: [w, d] = [1.6, 0.2] }) => G(box(w + 0.8, 0.5, d + 0.2, M.walnut(), 0, 0.3, 0), box(w + 0.8, 0.03, d + 0.22, M.dark(), 0, 0.28, 0), box(w, 0.9, 0.04, M.dark(), 0, 0.95, 0), box(w - 0.04, 0.86, 0.01, M.mirror(), 0, 0.97, 0.02), box(0.5, 0.02, 0.12, M.dark(), 0, 0.8, 0.0)),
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
  dressingIsland: ({ s: [w, d] = [1.8, 0.8] }) => G(box(w, 0.86, d, M.walnut(), 0, 0, 0), box(w + 0.08, 0.04, d + 0.08, M.stone(), 0, 0.86, 0), box(w - 0.1, 0.035, 0.01, M.brass(), 0, 0.62, d / 2 + 0.006), box(w - 0.1, 0.035, 0.01, M.brass(), 0, 0.36, d / 2 + 0.006), box(w, 0.07, d, M.dark(), 0, 0, 0)),
  mirror: ({ s: [w, d] = [0.9, 0.04] }) => G(box(w + 0.08, 2.1, 0.05, M.brass(), 0, 0.05, 0), box(w, 2.02, 0.06, M.mirror(), 0, 0.09, 0.005)),
  ottoman: ({ s: [w, d] = [1.1, 0.5] }) => G(box(w, 0.42, d, M.fabricAccent(), 0, 0.03, 0), box(w, 0.03, d, M.brass(), 0, 0, 0)),
  vanity: ({ s: [w, d] = [1.4, 0.55] }) => {
    // floating walnut cabinet, marble top, vessel basin(s) with chrome taps, and a backlit mirror
    const n = w > 1.9 ? 2 : 1, g = G(box(w, 0.5, d, M.walnut(), 0, 0.22, 0), box(w - 0.1, 0.2, d - 0.1, M.dark(), 0, 0, 0), box(w + 0.04, 0.04, d + 0.02, M.stone(), 0, 0.72, 0),
      box(w - 0.16, 0.012, 0.012, M.brass(), 0, 0.5, d / 2 + 0.006), box(w - 0.16, 0.012, 0.012, M.brass(), 0, 0.34, d / 2 + 0.006));
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? 0 : (k ? 1 : -1) * w * 0.25;
      g.add(cyl(0.2, 0.15, 0.13, CER, x, 0.76, 0.03, 24), cyl(0.014, 0.014, 0.22, CHROME, x, 0.76, -d / 2 + 0.09, 10), box(0.02, 0.02, 0.13, CHROME, x - 0.01, 0.96, -d / 2 + 0.1));
    }
    const mw = n === 1 ? w * 0.78 : w * 0.42;
    for (let k = 0; k < n; k++) { const x = n === 1 ? 0 : (k ? 1 : -1) * w * 0.25; g.add(box(mw + 0.05, 1.0, 0.012, lampMat, x, 1.0, -d / 2 + 0.012), box(mw, 0.94, 0.03, M.mirror(), x, 1.03, -d / 2 + 0.03)); }
    return g;
  },
  toilet: () => G(box(0.34, 0.2, 0.44, CER, 0, 0, 0.05), box(0.4, 0.22, 0.54, CER, 0, 0.2, 0.03), box(0.4, 0.025, 0.5, CER, 0, 0.42, 0.04), box(0.36, 0.02, 0.44, CER, 0, 0.445, 0.04),
    box(0.4, 0.42, 0.17, CER, 0, 0.42, -0.2), box(0.42, 0.03, 0.19, CER, 0, 0.84, -0.2), box(0.13, 0.018, 0.07, CHROME, 0, 0.87, -0.2), box(0.2, 0.012, 0.3, M.linen(), 0, 0.0, 0.02)),
  shower: ({ s: [w, d] = [1.2, 1.2] }) => {
    // tiled tray, marble back wall, frameless glass door and sides, rain head, hand shower, thermostat and a bench
    const g = G(box(w, 0.04, d, M.stone(), 0, 0, 0), box(w - 0.02, 2.3, 0.025, M.stone(), 0, 0.04, -d / 2 + 0.012), cyl(0.05, 0.05, 0.012, CHROME, 0, 0.04, 0.05, 16));
    const gl = (bw, bh, bd, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), M.glass()); m.position.set(x, y, z); return m; };
    g.add(gl(w, 2.05, 0.012, 0, 1.07, d / 2), gl(0.012, 2.05, d, -w / 2, 1.07, 0), gl(0.012, 2.05, d, w / 2, 1.07, 0));
    g.add(box(w, 0.02, 0.025, CHROME, 0, 2.09, d / 2), box(0.025, 0.02, d, CHROME, -w / 2, 2.09, 0), box(0.025, 0.02, d, CHROME, w / 2, 2.09, 0), box(0.018, 0.42, 0.03, CHROME, w * 0.3, 0.8, d / 2 + 0.03));
    g.add(cyl(0.16, 0.16, 0.015, CHROME, 0, 2.1, -d / 2 + 0.34, 20), box(0.02, 0.02, 0.32, CHROME, 0, 2.12, -d / 2 + 0.17), box(0.02, 0.9, 0.02, CHROME, -w * 0.28, 0.9, -d / 2 + 0.05), cyl(0.05, 0.05, 0.04, CHROME, w * 0.2, 1.1, -d / 2 + 0.05, 14).rotateX(Math.PI / 2),
      box(w * 0.34, 0.3, 0.018, M.dark(), w * 0.27, 1.25, -d / 2 + 0.02), box(w - 0.1, 0.05, 0.3, M.stone(), 0, 0.42, -d / 2 + 0.17));
    return g;
  },
  tub: ({ s: [w, d] = [1.8, 0.85] }) => {
    // freestanding oval bath: glossy shell, recessed water-line basin, floor-mounted tap
    const shell = new THREE.Mesh(new THREE.CapsuleGeometry(d / 2 - 0.02, w - d, 8, 28), CER); shell.rotation.z = Math.PI / 2; shell.position.y = 0.3; shell.scale.set(1, 1, 1); shell.castShadow = true;
    const inner = new THREE.Mesh(new THREE.CapsuleGeometry(d / 2 - 0.1, w - d - 0.1, 8, 28), new THREE.MeshStandardMaterial({ color: 0xe6edf0, roughness: 0.05 })); inner.rotation.z = Math.PI / 2; inner.position.y = 0.43; inner.scale.set(1, 0.6, 1);
    return G(shell, inner, cyl(0.018, 0.018, 0.75, CHROME, -w / 2 - 0.14, 0, 0, 10), box(0.2, 0.02, 0.02, CHROME, -w / 2 - 0.05, 0.75, 0), box(0.5, 0.012, 0.3, M.linen(), -w / 2 - 0.5, 0, 0.15));
  },
  towelrail: ({ s: [w] = [0.5] }) => { const g = G(cyl(0.012, 0.012, 1.1, CHROME, -w / 2, 0.45, 0.03, 8), cyl(0.012, 0.012, 1.1, CHROME, w / 2, 0.45, 0.03, 8)); for (let k = 0; k < 7; k++) g.add(box(w, 0.016, 0.016, CHROME, 0, 0.6 + k * 0.14, 0.03)); g.add(box(w * 0.8, 0.5, 0.05, M.linen(), 0, 0.9, 0.07), box(w * 0.8, 0.3, 0.05, M.fabricAccent(), 0, 1.35, 0.07)); return g; },
  island: ({ s: [w, d] = [2.4, 1] }) => G(box(w, 0.9, d, M.walnut(), 0, 0, 0), box(w - 0.1, 0.8, 0.02, M.wood(), 0, 0.06, d / 2 + 0.005), box(w + 0.1, 0.05, d + 0.1, M.stone(), 0, 0.9, 0), box(w, 0.04, 0.14, M.stone(), 0, 0.9, d / 2 + 0.1).translateY(-0.2),
    ...[-0.7, 0, 0.7].map(x => G(cyl(0.18, 0.18, 0.06, M.fabricAccent(), x * (w / 2.2), 0.62, d / 2 + 0.45, 18), cyl(0.02, 0.02, 0.6, M.brass(), x * (w / 2.2), 0, d / 2 + 0.45, 8), cyl(0.15, 0.15, 0.02, M.brass(), x * (w / 2.2), 0, d / 2 + 0.45, 18))),
    ...[-0.35, 0.35].map(x => G(cyl(0.035, 0.035, 0.5, M.brass(), x * w, 1.75, 0, 8), cyl(0.12, 0.2, 0.2, lampMat, x * w, 1.55, 0, 18)))),
  counter: ({ s: [w, d] = [3, 0.65] }) => G(box(w, 0.9, d, M.walnut(), 0, 0, 0), box(w, 0.05, d + 0.03, M.stone(), 0, 0.9, 0), box(w, 0.9, 0.35, M.walnut(), 0, 1.5, -d / 2 + 0.17)),
  fridge: () => G(box(0.9, 2.0, 0.7, M.steel(), 0, 0, 0)),
  plant: () => { const g = G(cyl(0.2, 0.15, 0.42, M.stone(), 0, 0, 0, 20), cyl(0.18, 0.18, 0.02, M.walnut(), 0, 0.41, 0, 16), cyl(0.025, 0.035, 0.55, M.walnut(), 0, 0.42, 0, 8));
    [[0, 0.95, 0, 0.42], [0.2, 1.15, 0.08, 0.3], [-0.18, 1.1, -0.1, 0.32], [0.05, 1.38, -0.05, 0.26], [-0.08, 0.85, 0.2, 0.26]].forEach(([x, y, z, r]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M.leaf()); m.position.set(x, y, z); m.scale.y = 1.15; m.castShadow = true; g.add(m); });
    return g; },
  desk: ({ s: [w, d] = [1.6, 0.7] }) => G(box(w, 0.05, d, M.walnut(), 0, 0.73, 0), box(0.05, 0.73, d - 0.1, M.dark(), -w / 2 + 0.05, 0, 0), box(0.05, 0.73, d - 0.1, M.dark(), w / 2 - 0.05, 0, 0), box(w - 0.1, 0.1, 0.02, M.dark(), 0, 0.6, -d / 2 + 0.05), box(0.4, 0.26, 0.02, M.dark(), 0, 0.78, -0.1), box(0.38, 0.22, 0.012, M.mirror(), 0, 0.8, -0.085), chair(0, d / 2 + 0.3, Math.PI)),
  shelf: ({ s: [w, d] = [2, 0.35] }) => G(box(w, 2.3, d, M.walnut(), 0, 0, 0), ...[0.4, 0.9, 1.4, 1.9].map(y => box(w - 0.1, 0.03, d - 0.05, M.wood(), 0, y, 0.03))),
  lounger: ({ s: [w, d] = [0.7, 1.9] }) => G(box(w, 0.12, d, M.walnut(), 0, 0.22, 0), box(w - 0.06, 0.1, d - 0.5, M.linen(), 0, 0.34, 0.2), box(w - 0.06, 0.1, 0.6, M.linen(), 0, 0.4, -d / 2 + 0.3).rotateX(-0.5),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => box(0.05, 0.22, 0.05, M.dark(), a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05)))),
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
