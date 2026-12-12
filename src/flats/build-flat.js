import * as THREE from 'three';
import { atomicWalls, pathBetween } from './schema.js';
import { floorMaterial, tileMetres, M, lampMat } from './materials.js';
import { makeFurniture, FURN } from './furniture.js';
import { roomKind, wallArt, slatWall, pendants, curtains, extrasFor, cornerPlants } from './decor.js';
import { mergeStatic } from './merge.js';

export const WALL_H = 2.9;
const addAll = (g, list) => { for (const o of list) g.add(o); };
const DOOR_H = 2.15, SILL = 0.9, WIN_TOP = 2.4;

function wallBox(w, h, t, y, mat, axis, a, c) {
  const g = new THREE.BoxGeometry(axis === 'x' ? w : t, h, axis === 'x' ? t : w);
  const m = new THREE.Mesh(g, mat);
  const mid = a + w / 2;
  m.position.set(axis === 'x' ? mid : c, y + h / 2, axis === 'x' ? c : mid);
  m.castShadow = m.receiveShadow = true; return m;
}

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
}

/**
 * Build a 3D flat from a layout. Returns {group, walls, ceilings, rooms, roomPlanes, setMode, dispose}.
 * Dollhouse mode: ceilings hidden, walls cut away to 1.1 m. Inside mode: full height.
 */
export function buildFlat(layout) {
  const group = new THREE.Group(), walls = new THREE.Group(), ceilings = new THREE.Group(), floors = new THREE.Group();
  const decor = new THREE.Group(); decor.userData.decor = true; // inside-only dressing: curtains, art, pendants, lamps
  group.add(floors, walls, ceilings, decor);
  const byId = Object.fromEntries(layout.rooms.map(r => [r.id, r]));
  const rooms = {}, roomPlanes = [];
  const furnSpecs = layout.furniture || [];
  const slatDone = new Set();
  const sideOf = (r, wl) => { const [x, z, w, d] = r.rect; const mid = wl.axis === 'x' ? z + d / 2 : x + w / 2; return mid > wl.c ? 1 : -1; };

  // floors, ceilings
  for (const r of layout.rooms) {
    const [x, z, w, d] = r.rect;
    rooms[r.id] = { center: new THREE.Vector3(x + w / 2, 0, z + d / 2), bounds: new THREE.Box3(new THREE.Vector3(x, 0, z), new THREE.Vector3(x + w, WALL_H, z + d)), def: r };
    if (r.solid) { // service core: solid block
      const core = new THREE.Mesh(new THREE.BoxGeometry(w, WALL_H, d), M.plasterDark()); core.position.set(x + w / 2, WALL_H / 2, z + d / 2); walls.add(core); continue;
    }
    const geo = new THREE.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2);
    const tm = tileMetres(r.floor); scaleUV(geo, w / tm, d / tm);
    const f = new THREE.Mesh(geo, floorMaterial(r.floor)); f.position.set(x + w / 2, 0.01, z + d / 2); f.receiveShadow = true; f.userData.roomId = r.id;
    floors.add(f); roomPlanes.push(f);
    if (!r.outdoor) {
      const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(Math.PI / 2), M.ceiling()); c.position.set(x + w / 2, WALL_H, z + d / 2); ceilings.add(c);
    }
  }

  // walls with openings
  let artIdx = 0;
  const openings = layout.openings || [];
  for (const wl of atomicWalls(layout.rooms)) {
    const exterior = wl.rooms.length === 1, room = byId[wl.rooms[0]];
    const outdoor = wl.rooms.some(id => byId[id].outdoor) && exterior;
    const t = exterior ? 0.22 : 0.14;
    const cuts = []; // {a,b,type}
    for (const o of openings) {
      const along = wl.axis === 'x' ? o.at[0] : o.at[1], perp = wl.axis === 'x' ? o.at[1] : o.at[0];
      if (Math.abs(perp - wl.c) > 0.06) continue;
      const a = Math.max(wl.a, along - o.w / 2), b = Math.min(wl.b, along + o.w / 2);
      if (b - a > 0.05) cuts.push({ a, b, type: o.type });
    }
    // auto glazing/windows on exterior walls
    if (exterior && !cuts.length) {
      const len = wl.b - wl.a;
      if (room.glazed && len > 0.8) cuts.push({ a: wl.a + 0.15, b: wl.b - 0.15, type: 'glass' });
      else if (room.windows && len > 1.6) { const m = (wl.a + wl.b) / 2, hw = Math.min(len * 0.32, 1.3); cuts.push({ a: m - hw, b: m + hw, type: 'window' }); }
    }
    cuts.sort((p, q) => p.a - q.a);
    const kinds = wl.rooms.map(id => byId[id].floor);
    const mat = kinds.some(k => k === 'tile') ? M.roomC() : kinds.some(k => k === 'oak') ? M.roomB() : M.plaster();
    let cur = wl.a;
    const pieces = [];
    for (const c of cuts) { if (c.a > cur + 0.02) pieces.push([cur, c.a]); cur = Math.max(cur, c.b); }
    if (wl.b > cur + 0.02) pieces.push([cur, wl.b]);
    for (const [a, b] of pieces) {
      walls.add(wallBox(b - a, WALL_H, t, 0, mat, wl.axis, a, wl.c));
      walls.add(wallBox(b - a, 0.1, t + 0.03, 0, M.trim(), wl.axis, a, wl.c)); // skirting
      wl.rooms.forEach((id, k) => { const r = byId[id]; if (r.outdoor || r.solid) return; if (!slatDone.has(id)) { const sw = slatWall(r, roomKind(r), wl.axis, wl.c, a, b, sideOf(r, wl), t, furnSpecs); if (sw.length) { slatDone.add(id); addAll(decor, sw); return; } } addAll(decor, wallArt(r, roomKind(r), wl.axis, wl.c, a, b, sideOf(r, wl), t, furnSpecs, artIdx++ + k)); });
      ceilings.add(wallBox(b - a, 0.08, t + 0.04, WALL_H - 0.08, M.trim(), wl.axis, a, wl.c)); // crown moulding
    }
    for (const c of cuts) {
      const w = c.b - c.a;
      if ((c.type === 'door' || c.type === 'open') && wl.rooms.length === 2 && byId[wl.rooms[0]].floor !== byId[wl.rooms[1]].floor) walls.add(wallBox(w, 0.016, 0.07, 0.005, M.brass(), wl.axis, c.a, wl.c)); // brass threshold strip where the floor finish changes
      if (c.type === 'door' || c.type === 'open') {
        walls.add(wallBox(w, WALL_H - DOOR_H, t, DOOR_H, mat, wl.axis, c.a, wl.c));
        if (c.type === 'door') {
          walls.add(wallBox(w, 0.05, t + 0.02, DOOR_H - 0.05, M.frame(), wl.axis, c.a, wl.c));
          walls.add(wallBox(0.05, DOOR_H, t + 0.04, 0, M.trim(), wl.axis, c.a, wl.c)); walls.add(wallBox(0.05, DOOR_H, t + 0.04, 0, M.trim(), wl.axis, c.b - 0.05, wl.c)); // architraves
        }
      } else if (c.type === 'window') {
        walls.add(wallBox(w, SILL, t, 0, mat, wl.axis, c.a, wl.c));
        walls.add(wallBox(w, WALL_H - WIN_TOP, t, WIN_TOP, mat, wl.axis, c.a, wl.c));
        walls.add(wallBox(w, WIN_TOP - SILL, 0.03, SILL, M.glass(), wl.axis, c.a, wl.c));
        wl.rooms.forEach(id => { const r = byId[id]; if (!r.outdoor && !r.solid) addAll(decor, curtains(r, wl.axis, wl.c, c.a, c.b, sideOf(r, wl), t, WALL_H)); });
        const fr = M.frame(), ft = t + 0.04;
        walls.add(wallBox(w, 0.05, ft, SILL, fr, wl.axis, c.a, wl.c)); walls.add(wallBox(w, 0.05, ft, WIN_TOP - 0.05, fr, wl.axis, c.a, wl.c));
        walls.add(wallBox(0.05, WIN_TOP - SILL, ft, SILL, fr, wl.axis, c.a, wl.c)); walls.add(wallBox(0.05, WIN_TOP - SILL, ft, SILL, fr, wl.axis, c.b - 0.05, wl.c));
        walls.add(wallBox(0.04, WIN_TOP - SILL, ft, SILL, fr, wl.axis, (c.a + c.b) / 2 - 0.02, wl.c));
        walls.add(wallBox(w + 0.12, 0.04, t + 0.12, SILL - 0.04, M.trim(), wl.axis, c.a - 0.06, wl.c)); // sill
      } else { // glass, full height
        walls.add(wallBox(w, WALL_H - 0.12, 0.03, 0, M.glass(), wl.axis, c.a, wl.c));
        wl.rooms.forEach(id => { const r = byId[id]; if (!r.outdoor && !r.solid) addAll(decor, curtains(r, wl.axis, wl.c, c.a, c.b, sideOf(r, wl), t, WALL_H)); });
        walls.add(wallBox(w, 0.06, 0.08, WALL_H - 0.12, M.frame(), wl.axis, c.a, wl.c));
        const n = Math.max(1, Math.round(w / 1.6));
        for (let i = 0; i <= n; i++) walls.add(wallBox(0.05, WALL_H - 0.12, 0.08, 0, M.frame(), wl.axis, c.a + (w * i) / n - 0.025, wl.c));
      }
    }
    if (outdoor) { // balustrade cap handled by glass; add brass handrail
      walls.add(wallBox(wl.b - wl.a, 0.04, 0.06, 1.1, M.brass(), wl.axis, wl.a, wl.c));
    }
  }

  // furniture
  const furn = new THREE.Group(); group.add(furn);
  for (const f of furnSpecs) {
    const o = makeFurniture(f); if (o) furn.add(o);
    const ex = extrasFor(f, WALL_H); if (ex) { ex.position.set(f.at[0], f.y || 0, f.at[1]); ex.rotation.y = ((f.r || 0) * Math.PI) / 180; decor.add(ex); }
  }
  for (const r of layout.rooms) for (const p of cornerPlants(r, roomKind(r), furnSpecs, () => FURN.plant({}))) furn.add(p);

  // ceiling light panels (inside mode)
  const lights = new THREE.Group(); ceilings.add(lights);
  for (const r of layout.rooms) if (!r.outdoor && !r.solid) {
    const [x, z, w, d] = r.rect;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * 0.4, 1.6), Math.min(d * 0.4, 1.6)).rotateX(Math.PI / 2), lampMat);
    p.position.set(x + w / 2, WALL_H - 0.01, z + d / 2); lights.add(p);
    // false ceiling: a dropped plaster soffit around the room with an LED cove washing the recessed centre
    if (roomKind(r) !== 'bath' && roomKind(r) !== 'wardrobe' && w > 2.6 && d > 2.6) {
      const sw = 0.42, sh = 0.11, soff = (bw, bd, cx, cz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(bw, sh, bd), M.ceiling()); q.position.set(cx, WALL_H - sh / 2, cz); lights.add(q); },
        led = (bw, bd, cx, cz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.012, bd), lampMat); q.position.set(cx, WALL_H - 0.004, cz); lights.add(q); };
      soff(w, sw, x + w / 2, z + sw / 2); soff(w, sw, x + w / 2, z + d - sw / 2); soff(sw, d - 2 * sw, x + sw / 2, z + d / 2); soff(sw, d - 2 * sw, x + w - sw / 2, z + d / 2);
      const e = sw + 0.045; led(w - 2 * sw, 0.04, x + w / 2, z + e); led(w - 2 * sw, 0.04, x + w / 2, z + d - e); led(0.04, d - 2 * sw, x + e, z + d / 2); led(0.04, d - 2 * sw, x + w - e, z + d / 2);
    } else if (roomKind(r) !== 'bath' && w > 2.2 && d > 2.2) { const i0 = 0.16, cv = (cw, cd, cx, cz) => { const q = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.02, cd), lampMat); q.position.set(cx, WALL_H - 0.06, cz); lights.add(q); };
      cv(w - 2 * i0, 0.04, x + w / 2, z + i0); cv(w - 2 * i0, 0.04, x + w / 2, z + d - i0); cv(0.04, d - 2 * i0, x + i0, z + d / 2); cv(0.04, d - 2 * i0, x + w - i0, z + d / 2); }
    if (roomKind(r) === 'living' && w > 3 && d > 3) lights.add(pendants(x + w / 2, z + d / 2, WALL_H));
    // recessed downlights on a loose grid: trim ring + glowing lens
    const nx = Math.max(1, Math.floor(w / 1.9)), nz = Math.max(1, Math.floor(d / 1.9));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const px = x + (w * (i + 0.5)) / nx, pz = z + (d * (j + 0.5)) / nz;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.085, 20).rotateX(Math.PI / 2), M.trim()); ring.position.set(px, WALL_H - 0.005, pz);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.055, 20).rotateX(Math.PI / 2), lampMat); lens.position.set(px, WALL_H - 0.006, pz);
      lights.add(ring, lens);
    }
  }

  // tour route
  const tour = (layout.tour && layout.tour.length ? layout.tour : layout.rooms.filter(r => !r.solid).map(r => r.id));
  const route = [], stops = [];
  tour.forEach((id, i) => {
    if (i === 0) { route.push(...pathBetween(layout, id, id)); stops.push(0); return; }
    const seg = pathBetween(layout, tour[i - 1], id);
    route.push(...seg.slice(1)); stops.push(route.length - 1);
  });

  // collapse hundreds of small meshes into a few draw calls
  for (const g of [walls, ceilings, decor, furn]) mergeStatic(g);

  let mode = 'dollhouse';
  function setMode(m) {
    mode = m;
    walls.scale.y = m === 'dollhouse' ? 0.5 / WALL_H : 1;
    ceilings.visible = m !== 'dollhouse'; decor.visible = m !== 'dollhouse';
  }
  setMode('dollhouse');

  function dispose() {
    group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  }

  const bounds = new THREE.Box3();
  for (const r of Object.values(rooms)) bounds.union(r.bounds);
  return { group, walls, ceilings, rooms, roomPlanes, tour, route, stops, bounds, setMode, get mode() { return mode; }, dispose, layout };
}
