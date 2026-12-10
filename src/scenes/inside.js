import * as THREE from 'three';
import { flats } from '../flats/flat-manager.js';
import { store } from '../store.js';
import { setLampLevel } from '../flats/materials.js';
import { floorY } from '../world/tower-geometry.js';
import { makeDrag, clamp, lerp, smooth, damp, lerpAngle, tFromFrac } from './util.js';

const EYE = 1.6;
/** Room lighting presets: colour, strength multiplier, and the glow tint of lamp panels / pendants. */
const LIGHTS = {
  warm: { col: 0xffd9a8, k: 1, tint: [1, 0.86, 0.66] },
  neutral: { col: 0xfff4e6, k: 0.9, tint: [1, 0.96, 0.9] },
  cool: { col: 0xdfeaff, k: 0.9, tint: [0.86, 0.92, 1] },
  off: { col: 0xfff1d8, k: 0, tint: [1, 0.95, 0.84] }
};
const $ = id => document.getElementById(id);
const rad = d => (d * Math.PI) / 180;

/** First-person walk-through: scroll walks the tour, drag looks around 360°. */
export function createInsideScene() {
  const root = new THREE.Group();
  let context = null, bg = null, sun = null, fill = null, ahead = null, hemi = null, attached = null, disposeDrag = null;
  const st = { yaw: 0, pitch: 0, offYaw: 0, offPitch: 0, room: null, last: 0, init: false };
  const compassRose = $('compass-rose'), compassDeg = $('compass-deg');
  const pos = new THREE.Vector3(), fwd = new THREE.Vector3(), tmp = new THREE.Vector3();

  function attach(flat) {
    if (attached === flat) return;
    if (attached) root.remove(attached.group);
    attached = flat; flat.setMode('inside');
    st.elev = floorY(store.get().floor); flat.group.position.set(0, st.elev, 0); root.add(flat.group);
    // cumulative lengths of each tour segment
    st.segs = flat.stops.slice(0, -1).map((s, i) => {
      const pts = flat.route.slice(s, flat.stops[i + 1] + 1); const cum = [0];
      for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      return { pts, cum };
    });
    const sz = new THREE.Vector3(); flat.bounds.getSize(sz); const c = new THREE.Vector3(); flat.bounds.getCenter(c);
    const R = Math.max(sz.x, sz.z) * 0.75, sc = sun.shadow.camera; st.R = R; st.c = c;
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix();
    root.add(sun.target);
    st.init = false;
  }

  function pointOn(seg, p) {
    const L = seg.cum[seg.cum.length - 1] * p;
    for (let k = 1; k < seg.cum.length; k++) if (L <= seg.cum[k] || k === seg.cum.length - 1) {
      const f = (L - seg.cum[k - 1]) / Math.max(1e-6, seg.cum[k] - seg.cum[k - 1]), a = seg.pts[k - 1], b = seg.pts[k];
      return [lerp(a[0], b[0], clamp(f)), lerp(a[1], b[1], clamp(f))];
    }
    return seg.pts[0];
  }

  return {
    id: 'inside',
    mount(ctx) {
      if (!context) {
        context = true;
        sun = new THREE.DirectionalLight(0xfff0d8, 2.4); sun.position.set(30, 60, -20);
        if (ctx.quality.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; }
        fill = new THREE.PointLight(0xfff1d8, 7, 14, 1.8); ahead = new THREE.PointLight(0xfff1d8, 3.5, 12, 1.8);
        hemi = new THREE.HemisphereLight(0xe8f1f6, 0xf3ead8, 0.55); root.add(sun, fill, hemi); if (ctx.quality.tier !== 'mobile') root.add(ahead);
      }
      ctx.root.add(root); ctx.root.add(ctx.world); ctx.scene.background = ctx.atmo.bg; ctx.scene.environment = ctx.envRoom; ctx.scene.fog = new THREE.Fog(ctx.atmo.params.fog, 250, 1800);
      ctx.camera.fov = 72; ctx.camera.near = 0.1; ctx.camera.far = 4300; ctx.camera.updateProjectionMatrix();
      ctx.renderer.shadowMap.enabled = ctx.quality.shadows; ctx.scene.environmentIntensity = 0.42;
      st.vy = 0; st.dragT = 0; const stopSpin = () => store.get().spin && store.set({ spin: false });
      disposeDrag = makeDrag(ctx.canvas, (dx, dy, type) => {
        stopSpin(); const now = performance.now(), dtm = Math.max(8, now - (st.dragT || now - 16)); st.dragT = now;
        st.offYaw -= dx * 0.0042; st.vy = clamp(-dx * 0.0042 / (dtm / 1000), -6, 6); if (type !== 'touch') st.offPitch = clamp(st.offPitch + dy * 0.0035, -1.1, 1.1);
      }, () => { if (performance.now() - st.dragT > 90) st.vy = 0; st.dragT = 0; });
      attached = null; if (flats.current) attach(flats.current);
    },
    update(t, ctx, act, time) {
      if (flats.current && flats.current !== attached) attach(flats.current);
      if (!attached) return;
      const dt = clamp(time - st.last, 0, 0.1); st.last = time;
      const n = attached.tour.length, k = n > 1 ? tFromFrac(t) * (n - 1) : 0, i = Math.min(n - 2 < 0 ? 0 : n - 2, Math.floor(k)), f = n > 1 ? k - i : 0;
      const p = smooth(clamp((f - 0.22) / 0.56));
      let x, z, yawA, yawB;
      const ra = attached.layout.rooms.find(r => r.id === attached.tour[i]), rb = attached.layout.rooms.find(r => r.id === attached.tour[Math.min(i + 1, n - 1)]);
      yawA = rad(ra.look ?? 0); yawB = rad(rb.look ?? 0);
      if (n > 1) [x, z] = pointOn(st.segs[i], p); else [x, z] = attached.route[0];
      const yaw = lerpAngle(yawA, yawB, p);
      const cur = attached.tour[clamp(Math.round(k), 0, n - 1)];
      if (cur !== st.room) { st.room = cur; st.offYaw = 0; st.offPitch = 0; store.set({ room: cur }); }
      // ease look offsets back toward 0 while walking between rooms
      if (f > 0.05 && f < 0.95) { const k2 = Math.pow(0.2, dt); st.offYaw *= k2; st.offPitch *= k2; }
      // inertia after a drag, auto-spin on request (one full turn in ~14 s), pitch settles back to level while spinning
      if (!st.dragT) { st.offYaw += st.vy * dt; st.vy *= Math.exp(-4.5 * dt); if (Math.abs(st.vy) < 0.01) st.vy = 0; }
      const S = store.get(); if (S.spin && f < 0.05) { st.offYaw -= dt * 0.45; st.offPitch *= Math.pow(0.3, dt); } else if (S.spin && f >= 0.05) store.set({ spin: false });
      const targetYaw = yaw + st.offYaw, targetPitch = st.offPitch;
      if (!st.init) { pos.set(x, 0, z); st.yaw = targetYaw; st.pitch = targetPitch; st.init = true; }
      const a = damp(9, dt || 0.016);
      pos.x += (x - pos.x) * a; pos.z += (z - pos.z) * a;
      st.yaw = lerpAngle(st.yaw, targetYaw, damp(14, dt || 0.016)); st.pitch += (targetPitch - st.pitch) * damp(14, dt || 0.016);
      const target = floorY(store.get().floor); st.elev += (target - st.elev) * damp(3.5, dt || 0.016);
      const el = st.elev, cam = ctx.camera, P = ctx.atmo.params;
      attached.group.position.y = el;
      const L = LIGHTS[store.get().light] || LIGHTS.warm;
      sun.color.set(P.sunColor); sun.intensity = P.sunI * 0.85; hemi.intensity = 0.38 * P.hemi + 0.1; fill.color.setHex(L.col); ahead.color.setHex(L.col);
      fill.intensity += (7 * P.interior * L.k - fill.intensity) * 0.15; ahead.intensity += (3.5 * P.interior * L.k - ahead.intensity) * 0.15; setLampLevel(P.interior - 1, L.tint, L.k > 0 ? 1 : 0);
      ctx.world.userData.update(P, time, ctx.atmo.sunDir); ctx.scene.fog.far = P.fogFar; ctx.scene.fog.near = P.fogNear; ctx.scene.backgroundIntensity = P.skyI; ctx.scene.fog.color.set(P.fog); ctx.renderer.toneMappingExposure = P.exposure * 0.78;
      sun.position.set(st.c.x + ctx.atmo.sunDir.x * 60, el + Math.max(ctx.atmo.sunDir.y, 0.12) * 60, st.c.z + ctx.atmo.sunDir.z * 60); sun.target.position.set(st.c.x, el, st.c.z);
      const key = `${el.toFixed(1)}|${sun.position.x.toFixed(1)}|${sun.position.y.toFixed(1)}`; if (key !== st.skey) { st.skey = key; ctx.shadowDirty = true; }
      cam.position.set(pos.x, el + EYE, pos.z);
      fwd.set(Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), -Math.cos(st.yaw) * Math.cos(st.pitch));
      cam.lookAt(tmp.copy(cam.position).add(fwd));
      fill.position.set(pos.x, el + 2.5, pos.z); ahead.position.set(pos.x + fwd.x * 3.2, el + 2.4, pos.z + fwd.z * 3.2);
      const deg = Math.round(((st.yaw * 180 / Math.PI) % 360 + 360) % 360);
      if (deg !== st.deg) { st.deg = deg; compassRose.style.transform = `rotate(${-deg}deg)`; compassDeg.textContent = `${deg}°`; }
          },
    unmount(ctx) { store.get().spin && store.set({ spin: false }); ctx.renderer.toneMappingExposure = 1.0; ctx.root.remove(root); disposeDrag && disposeDrag(); st.room = null; },
    refresh() { attached = null; }
  };
}
