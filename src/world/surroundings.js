import * as THREE from 'three';
import { litWindowsTexture, buildingTile, roofTexture, cloudTexture, concreteTexture, leafTexture, leafCrownGeometry, groundDetailTexture, lcg as rngLcg } from './textures.js';

const lcg = rngLcg;
const cellHash = (i, j) => { let h = (i * 73856093) ^ (j * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return (((h ^ (h >>> 16)) >>> 0) % 10000) / 10000; };

const SIZE = 3200, TEX = 2048, BLOCK = 96, ROAD = 22, PITCH = BLOCK + ROAD;
const RIVER = { r0: 900, r1: 1010, a0: -0.82 * Math.PI, a1: -0.18 * Math.PI }; // theta measured with z negated (see ring below)
const inRiver = (x, z, pad = 0) => { const rho = Math.hypot(x, z), th = Math.atan2(-z, x); return rho > RIVER.r0 - pad && rho < RIVER.r1 + pad && th > RIVER.a0 && th < RIVER.a1; };

function groundTexture(mobile) {
  const TEX = mobile ? 2048 : 4096, c = document.createElement('canvas'); c.width = c.height = TEX; const x = c.getContext('2d');
  const k = TEX / SIZE, px = v => (v + SIZE / 2) * k, rr = rngLcg(17);
  x.fillStyle = '#4f5256'; x.fillRect(0, 0, TEX, TEX); // asphalt
  const N = Math.floor(SIZE / 2 / PITCH);
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = i * PITCH, cz = j * PITCH, h = cellHash(i, j), near = Math.max(Math.abs(i), Math.abs(j));
    if (inRiver(cx, cz, 40)) { x.fillStyle = '#a9a69c'; x.fillRect(px(cx - BLOCK / 2 - 4), px(cz - BLOCK / 2 - 4), (BLOCK + 8) * k, (BLOCK + 8) * k); continue; }
    x.fillStyle = '#aaa79f'; x.fillRect(px(cx - BLOCK / 2 - 4), px(cz - BLOCK / 2 - 4), (BLOCK + 8) * k, (BLOCK + 8) * k); // sidewalk
    x.fillStyle = '#c4c1b8'; x.fillRect(px(cx - BLOCK / 2 - 4), px(cz - BLOCK / 2 - 4), (BLOCK + 8) * k, 0.35 * k); x.fillRect(px(cx - BLOCK / 2 - 4), px(cz + BLOCK / 2 + 3.65), (BLOCK + 8) * k, 0.35 * k); // kerb highlight
    const park = near <= 1 ? true : h < (near <= 2 ? 0.34 : 0.14);
    x.fillStyle = park ? '#5e7f48' : (h > 0.6 ? '#8d8b84' : '#7d7c76');
    x.fillRect(px(cx - BLOCK / 2), px(cz - BLOCK / 2), BLOCK * k, BLOCK * k);
    if (park) { for (let t = 0; t < 14; t++) { x.fillStyle = `rgba(${40 + rr() * 30},${80 + rr() * 40},${30 + rr() * 20},.28)`; x.beginPath(); x.arc(px(cx + (rr() - 0.5) * BLOCK), px(cz + (rr() - 0.5) * BLOCK), (4 + rr() * 12) * k, 0, 7); x.fill(); } }
    else for (let t = 0; t < 5; t++) { x.fillStyle = `rgba(0,0,0,${0.05 + rr() * 0.08})`; x.fillRect(px(cx - BLOCK / 2 + rr() * BLOCK * 0.6), px(cz - BLOCK / 2 + rr() * BLOCK * 0.6), (10 + rr() * 30) * k, (10 + rr() * 30) * k); } // plant rooms / parking scars
    if (park && near) { x.fillStyle = '#c7c2b4'; x.fillRect(px(cx - 1.5), px(cz - BLOCK / 2), 3 * k, BLOCK * k); x.fillRect(px(cx - BLOCK / 2), px(cz - 1.5), BLOCK * k, 3 * k); }
  }
  // river
  x.strokeStyle = '#46687d'; x.lineWidth = (RIVER.r1 - RIVER.r0) * k; x.beginPath();
  x.arc(px(0), px(0), ((RIVER.r0 + RIVER.r1) / 2) * k, -RIVER.a1, -RIVER.a0); x.stroke();
  // lane markings + zebra crossings
  x.strokeStyle = 'rgba(240,240,236,.75)'; x.lineWidth = Math.max(1, 0.25 * k); x.setLineDash([4 * k, 6 * k]);
  for (let i = -N; i <= N; i++) { const p = px(i * PITCH + PITCH / 2); x.beginPath(); x.moveTo(p, 0); x.lineTo(p, TEX); x.stroke(); x.beginPath(); x.moveTo(0, p); x.lineTo(TEX, p); x.stroke(); }
  x.setLineDash([]); x.fillStyle = 'rgba(245,245,240,.82)';
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const ix = i * PITCH + PITCH / 2, iz = j * PITCH + PITCH / 2, h = ROAD / 2 - 1.5;
    if (inRiver(ix, iz, 20)) continue;
    for (let b = -h; b <= h; b += 1.6) { x.fillRect(px(ix + b - 0.35), px(iz - ROAD / 2 - 5), 0.7 * k, 3.4 * k); x.fillRect(px(ix + b - 0.35), px(iz + ROAD / 2 + 1.6), 0.7 * k, 3.4 * k); x.fillRect(px(ix - ROAD / 2 - 5), px(iz + b - 0.35), 3.4 * k, 0.7 * k); x.fillRect(px(ix + ROAD / 2 + 1.6), px(iz + b - 0.35), 3.4 * k, 0.7 * k); }
  }
  // road wear: dark tyre tracks, solid edge lines, patched repairs and hairline cracks
  for (let i = -N; i <= N; i++) {
    const c0 = i * PITCH + PITCH / 2;
    for (const off of [-4.2, -2.6, 2.6, 4.2]) { x.fillStyle = 'rgba(20,20,22,.14)'; x.fillRect(px(c0 + off - 0.55), 0, 1.1 * k, TEX); x.fillRect(0, px(c0 + off - 0.55), TEX, 1.1 * k); }
    x.fillStyle = 'rgba(236,236,230,.7)';
    for (const off of [-ROAD / 2 + 0.7, ROAD / 2 - 0.9]) { x.fillRect(px(c0 + off), 0, 0.16 * k, TEX); x.fillRect(0, px(c0 + off), TEX, 0.16 * k); }
  }
  for (let t = 0; t < 170; t++) { const i = Math.floor(rr() * (2 * N + 1)) - N, ax = rr() < 0.5, along = (rr() - 0.5) * SIZE * 0.9, lane = i * PITCH + PITCH / 2 + (rr() - 0.5) * 14; x.fillStyle = `rgba(${28 + rr() * 22},${28 + rr() * 22},${30 + rr() * 22},${0.18 + rr() * 0.2})`; const w2 = (1.5 + rr() * 5) * k, h2 = (1 + rr() * 3) * k; if (ax) x.fillRect(px(along), px(lane), w2, h2); else x.fillRect(px(lane), px(along), h2, w2); }
  x.strokeStyle = 'rgba(15,15,16,.3)'; x.lineWidth = Math.max(0.6, 0.05 * k);
  for (let t = 0; t < 420; t++) { const i = Math.floor(rr() * (2 * N + 1)) - N, lane = i * PITCH + PITCH / 2 + (rr() - 0.5) * 16, a0 = (rr() - 0.5) * SIZE * 0.9; x.beginPath(); let cx2 = px(lane), cz2 = px(a0); x.moveTo(cx2, cz2); for (let q = 0; q < 5; q++) { cx2 += (rr() - 0.5) * 3 * k; cz2 += (rr() - 0.3) * 5 * k; x.lineTo(cx2, cz2); } x.stroke(); }
  const img = x.getImageData(0, 0, TEX, TEX), d = img.data; // asphalt / concrete grain
  for (let q = 0; q < d.length; q += 4) { const n = (rr() - 0.5) * 16; d[q] += n; d[q + 1] += n; d[q + 2] += n; }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t;
}

function plazaTexture() {
  const S = 2048, W = 280, k = S / W, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), p = v => (v + W / 2) * k;
  x.fillStyle = '#c9c6bc'; x.fillRect(0, 0, S, S);
  x.strokeStyle = 'rgba(70,66,58,.28)'; x.lineWidth = 1;
  for (let v = -W / 2; v <= W / 2; v += 3) { x.beginPath(); x.moveTo(p(v), 0); x.lineTo(p(v), S); x.stroke(); x.beginPath(); x.moveTo(0, p(v)); x.lineTo(S, p(v)); x.stroke(); }
  x.fillStyle = '#5f8247'; // lawns, four corners
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { x.beginPath(); x.roundRect(p(sx > 0 ? 34 : -108), p(sz > 0 ? 34 : -108), 74 * k, 74 * k, 14 * k); x.fill(); }
  x.fillStyle = '#3f6378'; x.beginPath(); x.roundRect(p(-24), p(30), 48 * k, 20 * k, 2 * k); x.fill(); // reflecting pool
  x.strokeStyle = '#d8d4c8'; x.lineWidth = 1.2 * k; x.strokeRect(p(-24), p(30), 48 * k, 20 * k);
  x.strokeStyle = '#4f5256'; x.lineWidth = 14 * k; x.beginPath(); x.arc(p(0), p(0), 126 * k, 0, Math.PI * 2); x.stroke(); // ring drive
  x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 0.6 * k; x.setLineDash([4 * k, 5 * k]); x.beginPath(); x.arc(p(0), p(0), 126 * k, 0, Math.PI * 2); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Tower-facing city: roads, blocks, trees, river, hills and clouds. Returns a Group with .userData.update(P, time). */
export function buildSurroundings({ mobile = false } = {}) {
  const g = new THREE.Group(); g.name = 'surroundings';
  const rnd = lcg(21);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: groundTexture(mobile), roughness: 0.95, envMapIntensity: 0.5 }));
  { const dt = groundDetailTexture(); if (dt) { dt.repeat.set(260, 260); ground.material.bumpMap = dt; ground.material.bumpScale = 0.9; } }
  ground.position.y = -0.3; ground.receiveShadow = true; g.add(ground);
  const farGround = new THREE.Mesh(new THREE.CircleGeometry(3900, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8d9a80, roughness: 1 })); farGround.position.y = -0.9; g.add(farGround);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(280, 280).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plazaTexture(), roughness: 0.92, envMapIntensity: 0.35 }));
  plaza.position.y = -0.05; plaza.receiveShadow = true; g.add(plaza);

  // water: river arc + reflecting pool (mirror-like, reflects the sky environment)
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x3d6075, roughness: 0.06, metalness: 0.85, envMapIntensity: 1.2 });
  const river = new THREE.Mesh(new THREE.RingGeometry(RIVER.r0 + 8, RIVER.r1 - 8, 128, 1, RIVER.a0, RIVER.a1 - RIVER.a0).rotateX(-Math.PI / 2), waterMat); river.position.y = -0.15; g.add(river);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(47, 19).rotateX(-Math.PI / 2), waterMat); pool.position.set(0, 0.0, 40); g.add(pool);

  // buildings: 4 height classes x 3 painted facade types, windows UV-scaled so floors stay 3.6 m
  const CLASSES = [{ h: 22 }, { h: 46 }, { h: 90 }, { h: 170 }], TYPES = ['office', 'resid', 'brick'];
  const PAINT = { // Indian neighbourhood: limewashed and distempered colour, terracotta, some glass offices
    office: ['#ffffff', '#e4edf2', '#dde8e4', '#d3d9de'],
    resid: ['#f1e3c4', '#e9c46a', '#e7a98f', '#f2b8c0', '#a9c9de', '#b7d7c0', '#f5efe2', '#d98c6a', '#c9d6a3', '#ecd9a8', '#d9b99b'],
    brick: ['#b4684c', '#a05843', '#bf7a58', '#c47a5a', '#ae6a42', '#9d6b57']
  };

  const pickType = cls => { const r = rnd(), w = [[0.1, 0.5, 0.4], [0.3, 0.4, 0.3], [0.75, 0.2, 0.05], [0.88, 0.12, 0]][cls]; return r < w[0] ? 0 : r < w[0] + w[1] ? 1 : 2; };
  const lots = [], N = Math.floor(1500 / PITCH), blds = [];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const near = Math.max(Math.abs(i), Math.abs(j)), cx = i * PITCH, cz = j * PITCH, h = cellHash(i, j), d = Math.hypot(i, j);
    if (near === 0 || inRiver(cx, cz, 70) || Math.hypot(cx, cz) > 1450) continue;
    if (near <= 1 || h < (near <= 2 ? 0.34 : 0.14)) { lots.push({ park: true, cx, cz, i, j }); continue; }
    // dense mid-rise blocks: a 2 x 2 (near) or 3 x 3 grid of narrow plots, G+3 to G+12 with the odd taller block
    lots.push({ cx, cz, cls: 0, hh: 30, i, j });
    const sub = near <= 2 ? 2 : 3, cell = BLOCK / sub, hMax = near <= 2 ? 34 : (d > 6 ? 70 : 48);
    for (let a = 0; a < sub; a++) for (let c = 0; c < sub; c++) {
      if (rnd() < 0.08) continue; // an open plot or a small shrine
      const w = cell - 4 + rnd() * 3, dd = cell - 4 + rnd() * 3, h2 = 10.5 + Math.pow(rnd(), 1.7) * hMax * (rnd() < 0.1 ? 1.8 : 1);
      const c2 = h2 < 34 ? 0 : h2 < 70 ? 1 : h2 < 130 ? 2 : 3, r = rnd(), type = r < 0.1 ? 0 : r < 0.62 ? 1 : 2;
      blds.push({ cls: c2, type, x: cx + (a - (sub - 1) / 2) * cell + (rnd() - 0.5) * 2, z: cz + (c - (sub - 1) / 2) * cell + (rnd() - 0.5) * 2, w, d: dd, h: h2, y: 0 });
    }
  }
  const lit = litWindowsTexture(), mkMat = tex => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.08, envMapIntensity: 0.9, emissive: 0xffffff, emissiveMap: lit, emissiveIntensity: 0 });
  const sideMats = [mkMat(buildingTile('office')), mkMat(buildingTile('resid')), mkMat(buildingTile('brick'))];
  sideMats[0].roughness = 0.25; sideMats[0].metalness = 0.4; sideMats[0].envMapIntensity = 1.1; sideMats[1].roughness = 0.8; sideMats[2].roughness = 0.9; sideMats[2].metalness = 0;
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTexture(), color: 0xffffff, roughness: 0.95 });
  const counts = CLASSES.map(() => TYPES.map(() => 0)); blds.forEach(b => counts[b.cls][b.type]++);
  const meshes = CLASSES.map((c, ci) => TYPES.map((_, ti) => {
    const geo = new THREE.BoxGeometry(1, c.h, 1); geo.translate(0, c.h / 2, 0);
    const uv = geo.attributes.uv, nrm = geo.attributes.normal;
    for (let v = 0; v < uv.count; v++) if (Math.abs(nrm.getY(v)) < 0.5) uv.setXY(v, uv.getX(v) * 9, uv.getY(v) * (c.h / 3.6));
    const sm = sideMats[ti], im = new THREE.InstancedMesh(geo, [sm, sm, roofMat, roofMat, sm, sm], Math.max(1, counts[ci][ti]));
    im.count = 0; im.frustumCulled = false; im.receiveShadow = true; g.add(im); return im;
  }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  const roofN = Math.min(blds.length * 3, 3000), roofBoxes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xa9a8a2, roughness: 0.9 }), roofN);
  const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x1c2024, roughness: 0.6 }), Math.max(1, blds.length));
  let rb = 0, tk = 0;
  for (const b of blds) {
    const im = meshes[b.cls][b.type], k = im.count++;
    m.compose(ps.set(b.x, b.y, b.z), q.identity(), sc.set(b.w, b.h / CLASSES[b.cls].h, b.d)); im.setMatrixAt(k, m);
    im.setColorAt(k, col.set(PAINT[TYPES[b.type]][Math.floor(rnd() * PAINT[TYPES[b.type]].length)]).offsetHSL(0, 0, (rnd() - 0.5) * 0.04));
    const top = b.y + b.h;
    for (let u = 0; u < 3 && rb < roofN; u++) { const w = 2 + rnd() * 5, dd = 2 + rnd() * 4; m.compose(ps.set(b.x + (rnd() - 0.5) * (b.w - w - 2), top, b.z + (rnd() - 0.5) * (b.d - dd - 2)), q.identity(), sc.set(w, 1.2 + rnd() * 2.2, dd)); roofBoxes.setMatrixAt(rb++, m); }
    if (b.cls <= 2) { const r = 1.2 + rnd() * 0.9; m.compose(ps.set(b.x + (rnd() - 0.5) * (b.w * 0.6), top, b.z + (rnd() - 0.5) * (b.d * 0.6)), q.identity(), sc.set(r, 3.2, r)); tanks.setMatrixAt(tk++, m); }
  }
  roofBoxes.count = rb; tanks.count = tk; roofBoxes.frustumCulled = tanks.frustumCulled = false; g.add(roofBoxes, tanks);
  meshes.flat().forEach(im => { if (im.instanceColor) im.instanceColor.needsUpdate = true; im.instanceMatrix.needsUpdate = true; });

  // trees: lining the streets, filling parks, dressing the plaza
  const crownG = leafCrownGeometry(mobile ? 40 : 120), trunkG = new THREE.CylinderGeometry(0.18, 0.28, 1, 6); trunkG.translate(0, 0.5, 0);
  const MAXT = mobile ? 1100 : 2600, crowns = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ map: leafTexture(), color: 0xffffff, roughness: 0.85, alphaTest: 0.5, alphaToCoverage: !mobile, side: THREE.DoubleSide, vertexColors: true }), MAXT), trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshStandardMaterial({ color: 0x4a3d31, roughness: 1 }), MAXT);
  let tc = 0;
  const tree = (x, z, s) => {
    if (tc >= MAXT || inRiver(x, z, 12)) return; const th = 2.2 * s, r = 2.6 * s;
    m.compose(new THREE.Vector3(x, 0, z), q.identity(), sc.set(1, th, 1)); trunks.setMatrixAt(tc, m);
    m.compose(new THREE.Vector3(x, th + r * 0.7, z), q.identity(), sc.set(r, r * 0.88, r)); crowns.setMatrixAt(tc, m);
    if (rnd() < 0.07) col.setHSL(0.02 + rnd() * 0.04, 0.8, 0.5); else col.setHSL(0.2 + rnd() * 0.12, 0.35 + rnd() * 0.25, 0.4 + rnd() * 0.2); crowns.setColorAt(tc, col); tc++; // a few flame-of-the-forest crowns among neem and peepal
  };
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let k = 0; k < 11; k++) tree(a * (44 + rnd() * 58), b * (44 + rnd() * 58), 1.1 + rnd() * 0.6);
  for (let k = 0; k < 44; k++) { const a = (k / 44) * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.2 && Math.cos(a) > 0) continue; tree(Math.cos(a) * 138, Math.sin(a) * 138, 1.3 + rnd() * 0.5); }
  const ring = mobile ? 6 : 9;
  for (const l of lots) {
    const dist = Math.hypot(l.cx, l.cz); if (dist > 760) continue;
    if (l.park) { for (let k = 0; k < ring * 2; k++) tree(l.cx + (rnd() - 0.5) * (BLOCK - 10), l.cz + (rnd() - 0.5) * (BLOCK - 10), 1 + rnd() * 0.7); continue; }
    for (let k = 0; k < ring; k++) { const side = k % 4, t = (rnd() - 0.5) * (BLOCK + 8), e = BLOCK / 2 + 5; if (rnd() < 0.4) continue; tree(l.cx + (side < 2 ? t : (side === 2 ? e : -e)), l.cz + (side < 2 ? (side ? e : -e) : t), 0.9 + rnd() * 0.5); }
  }
  crowns.count = trunks.count = tc; crowns.instanceMatrix.needsUpdate = trunks.instanceMatrix.needsUpdate = true; if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
  crowns.castShadow = false; crowns.frustumCulled = trunks.frustumCulled = false; g.add(trunks, crowns);


  // a small stone temple with a stepped shikhara and a gold kalash, on a park lot beside the plaza
  { const sand = new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: 0.9 }), gold = new THREE.MeshStandardMaterial({ color: 0xd4a62a, roughness: 0.3, metalness: 0.85 }), red = new THREE.MeshBasicMaterial({ color: 0xe8541c });
    const t = new THREE.Group(); t.position.set(-168, 0, 150);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(18, 1.2, 18).translate(0, 0.6, 0), sand), hall = new THREE.Mesh(new THREE.BoxGeometry(11, 5.5, 11).translate(0, 3.9, 0), sand); t.add(plinth, hall);
    for (let k = 0; k < 7; k++) { const s2 = 9 - k * 1.1, h = 2.2; const lvl = new THREE.Mesh(new THREE.BoxGeometry(s2, h, s2).translate(0, 6.6 + k * 1.9 + h / 2, 0), sand); t.add(lvl); }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.2, 10).translate(0, 6.6 + 7 * 1.9 + 3.2, 0), gold), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 4, 6).translate(0, 6.6 + 7 * 1.9 + 5.2, 0), gold), flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1).translate(0.9, 6.6 + 7 * 1.9 + 6.6, 0), red); flag.material.side = THREE.DoubleSide;
    t.add(tip, pole, flag); t.traverse(o => { o.castShadow = true; }); g.add(t); }
  // street lights (poles + warm heads) along the main roads and the plaza drive
  const lampPos = [];
  for (let k = 0; k < 36; k++) { const a = (k / 36) * Math.PI * 2; lampPos.push([Math.cos(a) * 118, Math.sin(a) * 118]); }
  for (let i = -4; i <= 3; i++) { const c = i * PITCH + PITCH / 2; for (let t = -440; t <= 440; t += 44) { if (Math.abs(t) > 150 || Math.abs(c) > 150) { lampPos.push([c + ROAD / 2 - 1, t]); lampPos.push([t, c + ROAD / 2 - 1]); } } }
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 9, 6).translate(0, 4.5, 0), new THREE.MeshStandardMaterial({ color: 0x4a4d52, roughness: 0.6, metalness: 0.5 }), lampPos.length);
  const headMat = new THREE.MeshStandardMaterial({ color: 0xdedede, emissive: 0xffd9a0, emissiveIntensity: 0, roughness: 0.4 });
  const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.25, 0.55).translate(0, 9.1, 0), headMat, lampPos.length);
  lampPos.forEach(([x, z], i) => { m.compose(ps.set(x, 0, z), q.identity(), sc.set(1, 1, 1)); poles.setMatrixAt(i, m); heads.setMatrixAt(i, m); });
  poles.frustumCulled = heads.frustumCulled = false; g.add(poles, heads);


  // plaza dressing from the renders: cypress columns, clipped hedges, a fountain and pedestrians
  { const cyp = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 5, 7).translate(0, 2.5, 0), new THREE.MeshStandardMaterial({ color: 0x24402a, roughness: 1 }), 40);
    const rr = lcg(77); let n = 0;
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, rad = 80; m.compose(ps.set(Math.cos(a) * rad, 0, Math.sin(a) * rad * 0.9 + 14), q.identity(), sc.set(1, 0.8 + rr() * 0.5, 1)); cyp.setMatrixAt(n++, m); }
    cyp.count = n; cyp.castShadow = true; g.add(cyp);
    const fb = new THREE.Mesh(new THREE.CylinderGeometry(7, 7.4, 0.8, 32).translate(0, 0.4, 0), new THREE.MeshStandardMaterial({ color: 0xcfc9bc, roughness: 0.8 })); fb.position.set(0, 0, 58);
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, 0.1, 32).translate(0, 0.75, 0), new THREE.MeshStandardMaterial({ color: 0x4f8ea6, roughness: 0.05, metalness: 0.2 })); fw.position.copy(fb.position);
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, 4.5, 8).translate(0, 3, 0), new THREE.MeshStandardMaterial({ color: 0xe8f4ff, transparent: true, opacity: 0.55, roughness: 0.1 })); jet.position.copy(fb.position);
    g.add(fb, fw, jet);
    const ped = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.22, 1.0, 3, 6).translate(0, 0.95, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 70), pc = ['#2d3a4f', '#8a3d34', '#d8d2c4', '#3f5a48', '#c9a24a', '#222'];
    for (let k = 0; k < 70; k++) { const a = rr() * Math.PI * 2, rad = 30 + rr() * 38; m.compose(ps.set(Math.cos(a) * rad, 0, Math.sin(a) * rad * 0.9 + 14), q.identity(), sc.set(1, 0.9 + rr() * 0.2, 1)); ped.setMatrixAt(k, m); ped.setColorAt(k, col.set(pc[k % pc.length])); }
    g.add(ped); }
  // traffic: cars drive the outer roads (kept off the plaza), headlights glow after dusk
  const NC = mobile ? 60 : 130, carColors = ['#f4f4f2', '#f4f4f2', '#f2c230', '#f2c230', '#2f7d3a', '#c9ccd0', '#b8372f', '#2f5f9e'];
  const carBody = new THREE.InstancedMesh(new THREE.BoxGeometry(4.3, 1.35, 1.9).translate(0, 0.85, 0), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.5 }), NC);
  const carLightMat = new THREE.MeshBasicMaterial({ color: 0xffe6b0, toneMapped: false });
  const carLights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.26, 1.5).translate(2.2, 0.85, 0), carLightMat, NC);
  const cr0 = lcg(31), cars = [], laneIdx = [-4, -3, -2, 1, 2, 3];
  for (let i = 0; i < NC; i++) {
    const axis = cr0() < 0.5 ? 0 : 1, dir = cr0() < 0.5 ? -1 : 1, line = laneIdx[Math.floor(cr0() * laneIdx.length)] * PITCH + PITCH / 2 + dir * 3.2;
    cars.push({ axis, dir, line, speed: 5 + cr0() * 9, phase: cr0() * 1120 }); carBody.setColorAt(i, col.set(carColors[Math.floor(cr0() * carColors.length)]));
  }
  carBody.instanceColor.needsUpdate = true; carBody.frustumCulled = carLights.frustumCulled = false; const cabin = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.7, 1.7).translate(-0.2, 1.8, 0), new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.12, metalness: 0.7 }), NC);
  const wheels = new THREE.InstancedMesh(new THREE.BoxGeometry(3.3, 0.5, 2.05).translate(0, 0.3, 0), new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.9 }), NC);
  cabin.frustumCulled = wheels.frustumCulled = false; g.add(carBody, carLights, cabin, wheels);
  const driveCars = time => {
    for (let i = 0; i < NC; i++) {
      const c = cars[i], t = ((c.phase + c.dir * c.speed * time) % 1120 + 1120) % 1120 - 560;
      const x = c.axis === 0 ? t : c.line, z = c.axis === 0 ? c.line : t, th = c.axis === 0 ? (c.dir > 0 ? 0 : Math.PI) : (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
      m.compose(ps.set(x, 0, z), q.setFromAxisAngle(up, th), sc.set(1, 1, 1)); carBody.setMatrixAt(i, m); carLights.setMatrixAt(i, m); cabin.setMatrixAt(i, m); wheels.setMatrixAt(i, m);
    }
    carBody.instanceMatrix.needsUpdate = carLights.instanceMatrix.needsUpdate = cabin.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
  };

  // soft tower shadow cast across the city along the sun direction
  const shCan = document.createElement('canvas'); shCan.width = 64; shCan.height = 256; { const x = shCan.getContext('2d'), gx = x.createLinearGradient(0, 0, 64, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.2, 'rgba(0,0,0,1)'); gx.addColorStop(0.8, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gx; x.fillRect(0, 0, 64, 256); x.globalCompositeOperation = 'destination-in'; const gy = x.createLinearGradient(0, 0, 0, 256); gy.addColorStop(0, 'rgba(0,0,0,1)'); gy.addColorStop(0.6, 'rgba(0,0,0,.55)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gy; x.fillRect(0, 0, 64, 256); }
  const shadowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCan), transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false });
  const towerShadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), shadowMat); towerShadow.position.y = 0.04; towerShadow.frustumCulled = false; g.add(towerShadow);

  // sun disc glow in the sky
  const glowCan = document.createElement('canvas'); glowCan.width = glowCan.height = 128; { const x = glowCan.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.12, 'rgba(255,244,214,.9)'); gr.addColorStop(0.4, 'rgba(255,225,170,.25)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(glowCan), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, opacity: 0.8 })); sunGlow.scale.setScalar(1500); g.add(sunGlow);

  // mountain range: three faceted ridge layers, rock + snow vertex colours, fading into haze with distance
  const hillMats = [], rockLow = new THREE.Color('#5f6f5d'), rockMid = new THREE.Color('#7e8a86'), snow = new THREE.Color('#7e8a86'), vc = new THREE.Color();
  for (const [r0, hMax, seed, haze] of [[2250, 90, 5, 0.55], [2600, 140, 9, 0.7], [2950, 190, 13, 0.82]]) {
    const rr = lcg(seed), A = 260, R = 6, pos = [], col = [], idx = [], ph = Array.from({ length: 6 }, () => rr() * 6.28);
    const ridge = a => { let v = 0.5 + 0.5 * (1 - Math.abs(Math.sin(a * 3 + ph[0]))) * 0.55 + 0.25 * (1 - Math.abs(Math.sin(a * 7 + ph[1]))) + 0.12 * (1 - Math.abs(Math.sin(a * 17 + ph[2]))) + 0.06 * Math.sin(a * 41 + ph[3]); return Math.max(0.12, Math.min(1, v * 0.75)); };
    for (let i = 0; i <= A; i++) {
      const ang = (i / A) * Math.PI * 2, H = hMax * ridge(ang);
      for (let j = 0; j <= R; j++) {
        const f = j / R, tent = 1 - Math.abs(f * 2 - 1), rad = r0 + f * 340 + Math.sin(ang * 23 + j) * 14, y = H * Math.pow(tent, 1.25) * (0.88 + 0.12 * Math.sin(ang * 61 + j * 2));
        pos.push(Math.cos(ang) * rad, y - 6, Math.sin(ang) * rad);
        const hh = y / hMax; vc.copy(rockLow).lerp(rockMid, Math.min(1, hh * 1.7)).lerp(snow, Math.max(0, Math.min(1, (hh - 0.58) * 4.2))); col.push(vc.r, vc.g, vc.b);
      }
    }
    for (let i = 0; i < A; i++) for (let j = 0; j < R; j++) { const o = i * (R + 1) + j, n = o + R + 1; idx.push(o, o + 1, n, o + 1, n + 1, n); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0 }); mat.userData.haze = haze; hillMats.push(mat);
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; g.add(mesh);
  }

  // stars (visible only after dark)
  const sp = [], sr = lcg(5); for (let i = 0; i < 1400; i++) { const a = sr() * Math.PI * 2, e = Math.asin(0.04 + sr() * 0.96), rad = 3600; sp.push(Math.cos(a) * Math.cos(e) * rad, Math.sin(e) * rad, Math.sin(a) * Math.cos(e) * rad); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.8, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.frustumCulled = false; g.add(stars);

  // clouds
  const cloudTex = cloudTexture(), clouds = new THREE.Group(), cr = lcg(77);
  for (let i = 0; i < 0; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.55 + cr() * 0.3, depthWrite: false, fog: false }));
    const a = cr() * Math.PI * 2, rad = 1100 + cr() * 1900, s = 220 + cr() * 330;
    sp.position.set(Math.cos(a) * rad, 380 + cr() * 520, Math.sin(a) * rad); sp.scale.set(s * (1.8 + cr() * 0.8), s, 1); clouds.add(sp);
  }
  g.add(clouds);

  const WATER = new THREE.Color(0x3f6f8c), WHITE = new THREE.Color(0xffffff), tmp = new THREE.Color(), tmp2 = new THREE.Color(), haze = [new THREE.Color(0x5f7488), new THREE.Color(0x8aa0b4)];
  g.userData.update = (P, time, sunDir) => {
    for (const sm of sideMats) sm.emissiveIntensity += (P.glow * 0.8 - sm.emissiveIntensity) * 0.08;
    headMat.emissiveIntensity += (P.glow * 1.6 - headMat.emissiveIntensity) * 0.08;
    carLightMat.color.setRGB(1, 0.9, 0.7).multiplyScalar(0.35 + P.glow * 1.4);
    if (!g.userData.t0) g.userData.t0 = time; driveCars(time - g.userData.t0);
    if (sunDir) {
      const hl = Math.hypot(sunDir.x, sunDir.z) || 1, tanE = Math.max(0.05, sunDir.y / hl), L = Math.min(1100, 262 / tanE);
      towerShadow.rotation.y = Math.atan2(-sunDir.x / hl, -sunDir.z / hl); towerShadow.scale.set(40, 1, L);
      shadowMat.opacity += ((sunDir.y > 0.02 ? 0.3 * Math.min(1, sunDir.y * 4) : 0) - shadowMat.opacity) * 0.1;
      sunGlow.position.copy(sunDir).multiplyScalar(3400); sunGlow.visible = sunDir.y > -0.02;
    }
    sunGlow.material.opacity = P.glow > 0.5 ? 0.12 : P.glow > 0.2 ? 0.9 : 0.7;
    tmp.set(P.fog);
    hillMats.forEach(mt => { mt.emissive.lerp(tmp, 0.1); mt.emissiveIntensity += (mt.userData.haze * (P.glow > 0.5 ? 0.6 : 1) - mt.emissiveIntensity) * 0.08; });
    stars.material.opacity += (Math.max(0, Math.min(1, (P.glow - 0.6) * 1.6)) - stars.material.opacity) * 0.05;
    clouds.children.forEach((sp, i) => { sp.material.color.lerp(tmp2.set(P.fog).lerp(WHITE, P.glow > 0.5 ? 0.25 : 0.9), 0.08); sp.position.x += Math.sin(time * 0.02 + i) * 0.02; });
    waterMat.color.lerp(tmp2.set(P.fog).lerp(WATER, 0.6), 0.05);
  };
  return g;
}
