import * as THREE from 'three';
import { flats } from '../flats/flat-manager.js';
import { skyTexture } from '../world/sky.js';
import { store } from '../store.js';
import { orbit, makeDrag, clamp, ease, lerp, project, damp, stopFrac } from './util.js';
import { goToAct } from '../ui/scroller.js';

function numTex(n) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.fillStyle = '#c9a46a'; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill();
  g.fillStyle = '#17140f'; g.beginPath(); g.arc(128, 128, 90, 0, 7); g.fill();
  g.fillStyle = '#ffffff'; g.font = '700 ' + (n > 9 ? 96 : 118) + 'px Inter,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 128, 136);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Isometric 3D dollhouse of the selected flat. */
export function createPlanScene() {
  const root = new THREE.Group();
  let plate = null, lights = null, bg = null, attached = null, hl = [], panelEl = null, legendHl = null;
  const st = { dragAz: 0, vel: 0, el: 0, moved: 0, hover: null };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let ctxRef = null, disposeDrag = null, last = 0, hoverRaf = false;

  function attach(flat) {
    if (attached === flat) return;
    if (attached) root.remove(attached.group);
    attached = flat; flat.setMode('dollhouse'); flat.group.position.set(0, 0, 0); root.add(flat.group);
    // highlight planes + DOM tags
    hl.forEach(m => { root.remove(m); m.geometry && m.geometry.dispose(); m.material.map && m.material.map.dispose(); m.material.dispose(); }); hl = [];
    const bsz = new THREE.Vector3(); flat.bounds.getSize(bsz);
    flat.tour.forEach((id, i) => {
      const r = flat.rooms[id], [x, z, w, d] = r.def.rect;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(x + w / 2, 0.04, z + d / 2); m.userData.roomId = id; root.add(m); hl.push(m);
      const rad = Math.min(Math.min(w, d) * 0.3, Math.max(0.55, Math.max(bsz.x, bsz.z) * 0.026));
      const dec = new THREE.Sprite(new THREE.SpriteMaterial({ map: numTex(i + 1), transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
      dec.scale.set(rad * 2.1, rad * 2.1, 1); dec.center.set(0.5, 0.15);
      dec.position.set(x + w / 2, 0.12, z + d / 2); dec.renderOrder = 3; root.add(dec); hl.push(dec); dec.userData.decal = true;
    });
    const size = new THREE.Vector3(); flat.bounds.getSize(size);
    st.size = Math.max(size.x, size.z); st.sx = size.x; st.sz = size.z;
    st.center = new THREE.Vector3(); flat.bounds.getCenter(st.center);
    plate.position.set(st.center.x, -0.06, st.center.z);
    plate.scale.setScalar(Math.max(1, st.size / 14));
  }

  function enter(id) {
    const i = attached.tour.indexOf(id); const n = attached.tour.length;
    store.set({ room: id });
    goToAct('inside', stopFrac(i, n));
  }

  function onMove(e) {
    if (hoverRaf) return; hoverRaf = true;
    requestAnimationFrame(() => {
      hoverRaf = false; if (!attached || document.body.dataset.act !== 'plan') return;
      const r = ctxRef.canvas.getBoundingClientRect();
      ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ptr, ctxRef.camera);
      const hit = ray.intersectObjects(attached.roomPlanes, false)[0];
      st.hover = hit ? hit.object.userData.roomId : null;
    });
  }
  function onClick(e) {
    if (st.moved >= 6 || !attached || document.body.dataset.act !== 'plan') return;
    const r = ctxRef.canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, ctxRef.camera);
    const hit = ray.intersectObjects(attached.roomPlanes, false)[0];
    if (hit) enter(hit.object.userData.roomId);
  }
  function onHl(e) { legendHl = e.detail; }
  function onDown() { st.moved = 0; }

  return {
    id: 'plan',
    mount(ctx) {
      ctxRef = ctx; addEventListener('roomhl', onHl);
      if (!plate) {
        plate = new THREE.Mesh(new THREE.CylinderGeometry(15, 15.4, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0xb5ab98, roughness: 0.9 }));
        plate.receiveShadow = true; plate.scale.setScalar(1);
        bg = skyTexture('#f7f4ee', '#ece6da', '#e1d9c8');
        const sun = new THREE.DirectionalLight(0xfff0dc, 3.2); sun.position.set(14, 26, 10);
        if (ctx.quality.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -22; c.right = 22; c.top = 22; c.bottom = -22; c.near = 1; c.far = 80; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; }
        lights = new THREE.Group(); lights.add(sun, new THREE.HemisphereLight(0xffffff, 0xcfc4ad, 0.8));
        root.add(plate, lights);
      }
      ctx.root.add(root);
      ctx.world.removeFromParent(); ctx.scene.backgroundIntensity = 1; ctx.scene.background = bg; ctx.scene.fog = null; ctx.scene.environment = ctx.envRoom; ctx.scene.environmentIntensity = 1; ctx.renderer.toneMappingExposure = 0.9;
      ctx.camera.fov = 32; ctx.camera.near = 0.5; ctx.camera.far = 400; ctx.camera.updateProjectionMatrix();
      ctx.renderer.shadowMap.enabled = ctx.quality.shadows;
      disposeDrag = makeDrag(ctx.canvas, (dx, dy) => { st.dragAz -= dx * 0.006; st.vel = -dx * 0.006; st.el = clamp(st.el + dy * 0.003, -0.4, 0.3); st.moved += Math.abs(dx) + Math.abs(dy); });
      ctx.canvas.addEventListener('pointermove', onMove); ctx.canvas.addEventListener('click', onClick); ctx.canvas.addEventListener('pointerdown', onDown);
      attached = null; if (flats.current) attach(flats.current);
    },
    update(t, ctx, act, time) {
      const dt = clamp(time - last, 0, 0.1); last = time;
      if (flats.current && flats.current !== attached) attach(flats.current);
      if (!attached) return;
      st.dragAz += st.vel; st.vel *= Math.pow(0.04, dt);
      const e = ease(Math.min(1, t * 3)), s = st.size || 14, c = st.center;
      const az = Math.PI * 0.8 + t * 0.9 + st.dragAz + Math.sin(time * 0.15) * 0.05;
      const el = lerp(1.2, 1.0, e) + st.el;
      const half = Math.tan((ctx.camera.fov * Math.PI) / 360), asp = ctx.width / ctx.height;
      const rad = Math.hypot(st.sx || s, st.sz || s) / 2, wide = ctx.width > 900;
      const fit = Math.max(rad * 0.9 / half, rad * 1.04 / (half * asp * (wide ? 0.6 : 0.95)));
      const rr = lerp(fit * 1.2, fit, e);
      orbit(ctx.camera, c.x, 0.4, c.z, rr, az, el);
      if (wide) ctx.camera.translateX(-rr * half * asp * 0.24);
      for (let i = 0; i < hl.length; i++) {
        if (hl[i].userData.decal) continue;
        const m = hl[i].material, on = hl[i].userData.roomId === (st.hover || legendHl);
        m.opacity += ((on ? 0.38 : 0) - m.opacity) * damp(12, dt || 0.016);
      }
    },
    unmount(ctx) {
      ctx.root.remove(root); disposeDrag && disposeDrag(); removeEventListener('roomhl', onHl);
      ctx.canvas.removeEventListener('pointermove', onMove); ctx.canvas.removeEventListener('click', onClick); ctx.canvas.removeEventListener('pointerdown', onDown);
    },
    refresh() { attached = null; }
  };
}
