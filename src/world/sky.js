import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function skyTexture(top = '#9dbfd8', mid = '#dce9ef', bottom = '#f4efe4') {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512;
  const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bottom);
  x.fillStyle = g; x.fillRect(0, 0, 4, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function makeEnvironment(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  return env;
}

/** Ground + low-poly city blocks around the tower (instanced). */
export function buildContext(opts = {}) {
  const g = new THREE.Group();
  const ground = new THREE.Mesh(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe6e2d6, roughness: 1 }));
  ground.position.y = -0.2; ground.receiveShadow = true; g.add(ground);
  const park = new THREE.Mesh(new THREE.RingGeometry(40, 110, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc9d6b4, roughness: 1 }));
  park.position.y = -0.1; g.add(park);
  const N = opts.count ?? 420;
  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const blocks = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), N);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const m = new THREE.Matrix4(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const a = rnd() * Math.PI * 2, r = 140 + Math.pow(rnd(), 0.7) * 900;
    const w = 14 + rnd() * 26, d = 14 + rnd() * 26, h = 10 + Math.pow(rnd(), 2.2) * 90 * (1 - r / 1200);
    m.compose(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r), new THREE.Quaternion().setFromAxisAngle(up, rnd() * 3), new THREE.Vector3(w, Math.max(h, 8), d));
    blocks.setMatrixAt(i, m);
    blocks.setColorAt(i, col.setHSL(0.1 + rnd() * 0.05, 0.12, 0.82 + rnd() * 0.12));
  }
  blocks.castShadow = true; blocks.receiveShadow = true; g.add(blocks);
  return g;
}
