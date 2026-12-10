import * as THREE from 'three';
import { facadeTextures, stoneFacadeTextures, limestoneTexture, litWindowsTexture, concreteTexture } from './textures.js';

export const FLOOR_H = 3.6;
export const FLOORS = 71;
const LOBBY_EXTRA = 2.4; // ground lobby is double height
/** Base height (m) of floor n. Floor 0 = ground lobby. */
export const floorY = n => n * FLOOR_H + (n > 0 ? LOBBY_EXTRA : 0);
/** Inverse of floorY: which floor (0..71) contains height y. */
export const floorAt = y => (y < floorY(1) ? 0 : Math.min(FLOORS, Math.floor((y - LOBBY_EXTRA) / FLOOR_H)));

export const ZONE_DEFS = [
  { id: 'lobby', name: 'Ground Lobby', short: 'Lobby', floors: '00', from: 0, to: 1 },
  { id: 'signature', name: 'Signature Residences', short: 'Signature', floors: '01 – 30', from: 1, to: 31 },
  { id: 'grand', name: 'Grand Residences', short: 'Grand', floors: '31 – 40', from: 31, to: 41 },
  { id: 'sky', name: 'Sky Residences', short: 'Sky', floors: '41 – 60', from: 41, to: 61 },
  { id: 'crown', name: 'Crown Penthouses', short: 'Crown', floors: '61 – 71', from: 61, to: 72 }
];

export function roundedRectPoints(w, d, r, seg = 8) {
  const pts = [], hw = w / 2, hd = d / 2;
  const corners = [[hw - r, hd - r, 0], [-hw + r, hd - r, 90], [-hw + r, -hd + r, 180], [hw - r, -hd + r, 270]];
  for (const [cx, cz, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = (a0 + (90 * i) / seg) * Math.PI / 180;
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
    }
  return pts;
}

/** Closed vertical wall around a polygon. uv: u = metres/uMetres, v = y * vPerM. */
export function ringGeometry(pts, y0, y1, uMetres = 4.5, vPerM = 1 / FLOOR_H, outward = 0) {
  const pos = [], uv = [], idx = [];
  let len = 0;
  const n = pts.length;
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], q = pts[(i + 1) % n], pr = pts[(i - 1 + n) % n];
    const nx = q.y - pr.y, nz = -(q.x - pr.x), nl = Math.hypot(nx, nz) || 1;
    const ox = (nx / nl) * outward, oz = (nz / nl) * outward;
    if (i > 0) len += p.distanceTo(pts[(i - 1) % n]);
    pos.push(p.x + ox, y0, p.y + oz, p.x + ox, y1, p.y + oz);
    uv.push(len / uMetres, y0 * vPerM, len / uMetres, y1 * vPerM);
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export { litWindowsTexture };

/** Square plan footprint (m). Widths are whole multiples of the 7.2 m facade module so the glazing lines up. */
export const TW = 36, TD = 28.8, CW = 28.8, CD = 21.6, CORNER_R = 0.6;

/** Four flat walls with hard corners. u = metres / uMetres, v counts floors from floor 1 (so slab edges land on the slabs). */
function boxWalls(w, d, y0, y1, uMetres = 7.2, vPerM = 1 / FLOOR_H, vOff = LOBBY_EXTRA) {
  const hw = w / 2, hd = d / 2, pos = [], uv = [], nrm = [], idx = [];
  const faces = [[-hw, hd, hw, hd, 0, 1], [hw, hd, hw, -hd, 1, 0], [hw, -hd, -hw, -hd, 0, -1], [-hw, -hd, -hw, hd, -1, 0]];
  for (const [ax, az, bx, bz, nx, nz] of faces) {
    const len = Math.hypot(bx - ax, bz - az), o = pos.length / 3, v0 = (y0 - vOff) * vPerM, v1 = (y1 - vOff) * vPerM;
    pos.push(ax, y0, az, bx, y0, bz, ax, y1, az, bx, y1, bz);
    uv.push(0, v0, len / uMetres, v0, 0, v1, len / uMetres, v1);
    for (let k = 0; k < 4; k++) nrm.push(nx, 0, nz);
    idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

function slabGeometry(w, d, r, h) {
  const s = new THREE.Shape(roundedRectPoints(w, d, r, 2));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); // extrude upward
  return g;
}

/** Texture-sized box UVs so concrete grain keeps a constant scale (about 3 m per tile). */
function worldUvBox(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
    if (ax > 0.5) uv.setXY(i, p.getZ(i) / 3, p.getY(i) / 3); else if (ay > 0.5) uv.setXY(i, p.getX(i) / 3, p.getZ(i) / 3); else uv.setXY(i, p.getX(i) / 3, p.getY(i) / 3);
  }
  return g;
}

/** Build the procedural tower. Returns group, zone y-ranges, highlight bands and the facade material. */
export function buildTower() {
  const group = new THREE.Group();
  const topY = floorY(72), shaftTop = floorY(61);
  const pts = roundedRectPoints(TW, TD, CORNER_R, 2), crownPts = roundedRectPoints(CW, CD, CORNER_R, 2);

  const mk = ({ map, orm }, lit) => {
    const m = new THREE.MeshPhysicalMaterial({ map, roughnessMap: orm, metalnessMap: orm, color: 0xffffff, roughness: orm ? 1 : 0.2, metalness: orm ? 1 : 0.3, envMapIntensity: 1.2, clearcoat: 0.3, clearcoatRoughness: 0.1, transparent: true,
      emissive: 0xffffff, emissiveMap: lit ? litWindowsTexture('tower') : null, emissiveIntensity: 0 });
    if (m.emissiveMap) m.emissiveMap.repeat.set(1 / 8, 1 / 2);
    return m;
  };
  const facadeMat = mk(stoneFacadeTextures(), true);   // warm stone fins + glazed bays, like the supplied renders
  const spineMat = mk(facadeTextures(), true);          // all-glass central spine
  const conc = concreteTexture();
  const stone = new THREE.MeshStandardMaterial({ map: conc, color: 0xf1ece1, roughness: 0.88, metalness: 0, bumpMap: conc, bumpScale: 1.1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc2a06a, roughness: 0.3, metalness: 0.9 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.42, metalness: 0.75 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x8c8b87, roughness: 0.95 });

  // curtain wall: shaft (floors 0-60) and a stepped-in crown (61-71)
  const V4 = 1 / (FLOOR_H * 4);
  group.add(new THREE.Mesh(boxWalls(TW, TD, 0, shaftTop, 7.2, V4), facadeMat));
  group.add(new THREE.Mesh(boxWalls(CW, CD, shaftTop, topY, 7.2, V4), facadeMat));
  // central glazed spine on the two broad faces: a 7.2 m strip running the full height
  { const sp = [], su = [], sn = [], si = [], v0 = (floorY(1) - LOBBY_EXTRA) * V4;
    for (const [z, nz] of [[TD / 2 + 0.07, 1], [-TD / 2 - 0.07, -1]]) { const o = sp.length / 3, hw = 3.6, a = nz > 0 ? -hw : hw, b = -a; sp.push(a, floorY(1), z, b, floorY(1), z, a, shaftTop, z, b, shaftTop, z); su.push(0, v0, 1, v0, 0, (shaftTop - LOBBY_EXTRA) * V4, 1, (shaftTop - LOBBY_EXTRA) * V4); for (let k = 0; k < 4; k++) sn.push(0, 0, nz); si.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); g.setIndex(si);
    group.add(new THREE.Mesh(g, spineMat)); }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  // concrete floor plates that project past the glass on every level
  const slabs = new THREE.InstancedMesh(slabGeometry(TW + 1.0, TD + 1.0, 0.5, 0.45), stone, 62);
  for (let n = 0; n <= 61; n++) { m.makeTranslation(0, floorY(n), 0); slabs.setMatrixAt(n, m); }
  slabs.castShadow = true; slabs.receiveShadow = true; group.add(slabs);
  const cSlabs = new THREE.InstancedMesh(slabGeometry(CW + 1.0, CD + 1.0, 0.5, 0.42), stone, 11);
  for (let n = 61; n <= 71; n++) { m.makeTranslation(0, floorY(n), 0); cSlabs.setMatrixAt(n - 61, m); }
  cSlabs.castShadow = true; group.add(cSlabs);

  // dark aluminium pilasters on every facade module line, full height (casts the fine vertical shadow lines you see in the renders)
  const pil = [];
  for (const [w, d, y0, y1] of [[TW, TD, 0, shaftTop], [CW, CD, shaftTop, topY]]) {
    for (let x = -w / 2; x <= w / 2 + 0.01; x += 7.2) for (const z of [-d / 2, d / 2]) pil.push([x, z, y0, y1, 0]);
    for (let z = -d / 2 + 7.2; z < d / 2 - 0.01; z += 7.2) for (const x of [-w / 2, w / 2]) pil.push([x, z, y0, y1, 1]);
  }
  const pilG = new THREE.BoxGeometry(0.32, 1, 0.3); pilG.translate(0, 0.5, 0);
  const pilasters = new THREE.InstancedMesh(pilG, metal, pil.length);
  pil.forEach(([x, z, y0, y1, side], i) => { q.setFromAxisAngle(up, side ? Math.PI / 2 : 0); m.compose(pos.set(x, y0, side ? z : z + Math.sign(z) * 0.1), q, s.set(1, y1 - y0, 1)); pilasters.setMatrixAt(i, m); });
  pilasters.castShadow = true; group.add(pilasters); s.set(1, 1, 1);

  // roof: parapet wall, membrane, plant enclosure with louvres, glazed screen, aerial mast
  const parapet = new THREE.Mesh(new THREE.BoxGeometry(CW + 1.0, 1.1, CD + 1.0), stone); parapet.position.y = topY + 0.55; parapet.castShadow = true;
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(CW - 0.4, 0.2, CD - 0.4), roofMat); roofTop.position.y = topY + 1.15; group.add(parapet, roofTop);
  const plant = new THREE.Mesh(new THREE.BoxGeometry(14, 6.5, 8.5), metal); plant.position.set(-3, topY + 4.4, -1.5); plant.castShadow = true; group.add(plant);
  const plantRoof = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.4, 9.1), stone); plantRoof.position.set(-3, topY + 7.8, -1.5); group.add(plantRoof);
  const unit = new THREE.BoxGeometry(2.2, 1.4, 1.6), units = new THREE.InstancedMesh(unit, new THREE.MeshStandardMaterial({ color: 0xb4b6b8, roughness: 0.6, metalness: 0.5 }), 9);
  for (let i = 0; i < 9; i++) { m.makeTranslation(-9 + (i % 5) * 4.2 + 3, topY + 1.9, 6.5 - Math.floor(i / 5) * 4.6 - 3); units.setMatrixAt(i, m); } units.castShadow = true; group.add(units);
  const lime = new THREE.MeshStandardMaterial({ map: limestoneTexture(), color: 0xffffff, roughness: 0.88, metalness: 0 });
  const mastMat = new THREE.MeshStandardMaterial({ color: 0xd9dcde, roughness: 0.4, metalness: 0.8 });
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.9, 26, 8), mastMat); spire.position.set(0, topY + 13 + 7.8, 0); spire.castShadow = true; group.add(spire);
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 14, 8), mastMat); needle.position.set(0, topY + 26 + 7.8 + 5, 0); group.add(needle);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff3b30 })); beacon.position.set(0, topY + 26 + 7.8 + 12.5, 0); group.add(beacon);
  // open crown frame: four corner pergolas (posts + top beams + cross beams) with planting, as in the renders
  { const FH_ = 7.5, post = worldUvBox(0.9, FH_, 0.9), beamX = worldUvBox(9.6, 0.8, 0.8), beamZ = worldUvBox(0.8, 0.8, 9.6), cross = worldUvBox(0.5, 0.5, 9.2), pot = worldUvBox(2.6, 0.7, 2.6);
    const fr = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) fr.push([sx * (CW / 2 - 4.8), sz * (CD / 2 - 4.8)]);
    const P = new THREE.InstancedMesh(post, lime, 16), BX = new THREE.InstancedMesh(beamX, lime, 8), BZ = new THREE.InstancedMesh(beamZ, lime, 8), CR = new THREE.InstancedMesh(cross, lime, 24), PT = new THREE.InstancedMesh(pot, new THREE.MeshStandardMaterial({ color: 0x3f5a35, roughness: 1 }), 4);
    let ip = 0, ix = 0, iz = 0, ic = 0; const mm = new THREE.Matrix4(), y0 = topY + 1.3;
    fr.forEach(([cx, cz], k) => {
      for (const [dx, dz] of [[-4.5, -4.5], [4.5, -4.5], [-4.5, 4.5], [4.5, 4.5]]) { mm.makeTranslation(cx + dx, y0 + FH_ / 2, cz + dz); P.setMatrixAt(ip++, mm); }
      for (const dz of [-4.5, 4.5]) { mm.makeTranslation(cx, y0 + FH_, cz + dz); BX.setMatrixAt(ix++, mm); }
      for (const dx of [-4.5, 4.5]) { mm.makeTranslation(cx + dx, y0 + FH_, cz); BZ.setMatrixAt(iz++, mm); }
      for (let q = -3; q <= 3; q += 2) { mm.makeTranslation(cx + q, y0 + FH_ + 0.55, cz); CR.setMatrixAt(ic++, mm); }
      mm.makeTranslation(cx, y0 + 0.35, cz); PT.setMatrixAt(k, mm);
    });
    for (const o of [P, BX, BZ, CR, PT]) { o.castShadow = true; group.add(o); } }
  const glazeEdge = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ea, roughness: 0.03, metalness: 0.1, transparent: true, opacity: 0.3, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide });
  const roofGlass = new THREE.Mesh(boxWalls(CW - 0.2, CD - 0.2, topY + 1.2, topY + 2.9, 7.2, 1, 0), glazeEdge); group.add(roofGlass);

  // louvred plant floors (30, 40, 60) set just proud of the curtain wall
  const louver = (() => {
    if (typeof document === 'undefined') return new THREE.MeshStandardMaterial({ color: 0x555a5f, roughness: 0.5, metalness: 0.6 });
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#23272b'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 24; i++) { x.fillStyle = '#4a5157'; x.fillRect(0, i * 10.6, 64, 5); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, i * 10.6, 64, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.7 });
  })();
  for (const n of [30, 40, 60]) group.add(new THREE.Mesh(boxWalls(TW + 0.3, TD + 0.3, floorY(n) + 0.45, floorY(n + 1), 4.5, 1 / FLOOR_H, floorY(n) + 0.45), louver));

  // balconies: concrete slab, frameless glass front and sides, steel handrail; staggered per floor on the long faces
  const BW = 6.4, BD = 2.4, balSlabG = worldUvBox(BW, 0.28, BD), balFrontG = new THREE.BoxGeometry(BW, 1.1, 0.04), balSideG = new THREE.BoxGeometry(0.04, 1.1, BD);
  const railG = new THREE.BoxGeometry(BW, 0.05, 0.05), railSideG = new THREE.BoxGeometry(0.05, 0.05, BD), postG = new THREE.BoxGeometry(0.06, 1.1, 0.06);
  const balGlass = new THREE.MeshPhysicalMaterial({ color: 0xcfe4ea, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.26, envMapIntensity: 1.5, depthWrite: false });
  const NB = 260;
  const bs = new THREE.InstancedMesh(balSlabG, stone, NB), bf = new THREE.InstancedMesh(balFrontG, balGlass, NB), bl = new THREE.InstancedMesh(balSideG, balGlass, NB * 2);
  const br = new THREE.InstancedMesh(railG, metal, NB), brs = new THREE.InstancedMesh(railSideG, metal, NB * 2), bp = new THREE.InstancedMesh(postG, metal, NB * 4);
  let bi = 0, bj = 0, bk = 0; const bm = new THREE.Matrix4();
  const addBalcony = (cx, y, cz, sgn, alongX) => {
    // alongX: balcony on a +-z face (width runs along x). Else on a +-x face (rotated 90 deg).
    const rot = new THREE.Matrix4().makeRotationY(alongX ? 0 : Math.PI / 2), place = (g, lx, ly, lz) => { const v = new THREE.Vector3(lx, ly, lz).applyMatrix4(rot); return new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().makeTranslation(cx + v.x, y + ly, cz + v.z), rot); };
    bs.setMatrixAt(bi, place(0, 0, 0.3, 0)); bf.setMatrixAt(bi, place(0, 0, 0.3 + 0.55, sgn * BD / 2)); br.setMatrixAt(bi, place(0, 0, 1.4, sgn * BD / 2));
    for (const sx of [-1, 1]) { bl.setMatrixAt(bj, place(0, sx * BW / 2, 0.85, 0)); brs.setMatrixAt(bj, place(0, sx * BW / 2, 1.4, 0)); bj++; }
    for (const sx of [-1, 0, 1]) bp.setMatrixAt(bk++, place(0, sx * BW / 2, 0.85, sgn * BD / 2));
    bi++;
  };
  for (let n = 1; n <= 60 && bi < NB - 4; n++) {
    const y = floorY(n);
    for (const sgn of [1, -1]) for (const bx of (n % 2 ? [0] : [-7.2, 7.2])) addBalcony(bx, y, sgn * (TD / 2 + BD / 2 + 0.4), sgn, true);
  }
  bs.count = bf.count = br.count = bi; bl.count = brs.count = bj; bp.count = bk;
  bs.castShadow = bs.receiveShadow = true; group.add(bs, bf, bl, br, brs, bp);

  // glazed podium: double-height storefront with dark frames, deep concrete soffit and square columns
  const lobbyMat = new THREE.MeshPhysicalMaterial({ color: 0xcfdde3, roughness: 0.05, metalness: 0.55, transparent: true, opacity: 0.86, emissive: 0xffc890, emissiveIntensity: 0.12, envMapIntensity: 1.5 });
  group.add(new THREE.Mesh(boxWalls(TW + 6, TD + 6, 0, floorY(1), 3.6, 1 / floorY(1), 0), lobbyMat));
  const sofit = new THREE.Mesh(new THREE.BoxGeometry(TW + 9, 0.9, TD + 9), stone); sofit.position.y = floorY(1) + 0.1; sofit.castShadow = true; group.add(sofit);
  const colPts = []; for (let x = -TW / 2 - 4; x <= TW / 2 + 4.01; x += 6) for (const z of [-TD / 2 - 4, TD / 2 + 4]) colPts.push([x, z]); for (let z = -TD / 2 - 4 + 6; z < TD / 2 + 3.9; z += 6) for (const x of [-TW / 2 - 4, TW / 2 + 4]) colPts.push([x, z]);
  const colG = new THREE.BoxGeometry(0.9, floorY(1) + 0.2, 0.9); colG.translate(0, (floorY(1) + 0.2) / 2, 0);
  const cols = new THREE.InstancedMesh(colG, stone, colPts.length); colPts.forEach(([x, z], i) => { bm.makeTranslation(x, 0, z); cols.setMatrixAt(i, bm); }); cols.castShadow = true; group.add(cols);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(18, 0.35, 8), metal); canopy.position.set(0, floorY(1) - 1.2, TD / 2 + 9); canopy.castShadow = true; group.add(canopy);
  const glassCanopy = new THREE.Mesh(new THREE.BoxGeometry(17.4, 0.08, 7.5), new THREE.MeshPhysicalMaterial({ color: 0xcfe4ea, roughness: 0.04, transparent: true, opacity: 0.4 })); glassCanopy.position.set(0, floorY(1) - 1.02, TD / 2 + 9); group.add(glassCanopy);
  const podium = new THREE.Mesh(new THREE.BoxGeometry(TW + 16, 0.25, TD + 14), new THREE.MeshStandardMaterial({ map: conc, color: 0xcfcac0, roughness: 0.95, envMapIntensity: 0.35 })); podium.position.y = -0.12; podium.receiveShadow = true; group.add(podium);

  // podium wings from the renders: terraced planting stepping down on the left, a limestone block with a green roof on the right
  { const leaf = new THREE.MeshStandardMaterial({ color: 0x45683a, roughness: 1 }), shrub = new THREE.MeshStandardMaterial({ color: 0x2f4c2b, roughness: 1 });
    for (let t = 0; t < 4; t++) {
      const w = 26 - t * 3.2, d = 18 - t * 1.6, h = 1.7, y = t * 1.8, x = -(TW / 2 + 8 + t * 1.6);
      const tier = new THREE.Mesh(worldUvBox(w, h, d), lime); tier.position.set(x, y + h / 2, 2); tier.castShadow = tier.receiveShadow = true; group.add(tier);
      const top = new THREE.Mesh(new THREE.BoxGeometry(w - 0.8, 0.2, d - 0.8), leaf); top.position.set(x, y + h + 0.1, 2); group.add(top);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.9, 1.1), shrub); hedge.position.set(x, y + h + 0.55, 2 + d / 2 - 1.4); group.add(hedge);
    }
    const block = new THREE.Mesh(worldUvBox(20, floorY(1) + 1.2, 22), lime); block.position.set(TW / 2 + 10, (floorY(1) + 1.2) / 2, 3); block.castShadow = block.receiveShadow = true; group.add(block);
    const roofG = new THREE.Mesh(new THREE.BoxGeometry(19, 0.25, 21), leaf); roofG.position.set(TW / 2 + 10, floorY(1) + 1.3, 3); group.add(roofG);
    const roofH = new THREE.Mesh(new THREE.BoxGeometry(17, 1, 1.4), shrub); roofH.position.set(TW / 2 + 10, floorY(1) + 1.9, 12.2); group.add(roofH); }

  // zones + highlight bands
  const zones = {}, bands = {};
  for (const z of ZONE_DEFS) {
    zones[z.id] = { yMin: floorY(z.from), yMax: floorY(z.to) };
    const band = new THREE.Mesh(
      ringGeometry(z.id === 'crown' ? crownPts : pts, zones[z.id].yMin, zones[z.id].yMax, 4, 1, 1.4),
      new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    band.userData.zone = z.id; bands[z.id] = band; group.add(band);
  }
  // invisible full-height proxy for cheap cursor picking
  const pickMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
  const pick = [new THREE.Mesh(ringGeometry(pts, 0, shaftTop, 8, 1), pickMat), new THREE.Mesh(ringGeometry(crownPts, shaftTop, topY, 8, 1), pickMat)];
  pick.forEach(o => group.add(o));
  return { group, pick, zones, bands, facadeMat, spineMat, lobbyMat, beacon, floorY, height: topY, materials: { stone, facade: facadeMat, brass, panes: [balGlass, glazeEdge] } };
}
