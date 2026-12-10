import * as THREE from 'three';
import { flats } from '../flats/flat-manager.js';
import { skyTexture } from '../world/sky.js';
import { store } from '../store.js';
import { orbit, makeDrag, clamp, ease, lerp, project, damp, stopFrac } from './util.js';
import { goToAct } from '../ui/scroller.js';

/** Isometric 3D dollhouse of the selected flat. */
export function createPlanScene() {
  const root = new THREE.Group();
  let plate = null, lights = null, bg = null, attached = null, hl = [], tags = [], panelEl = null;
  const st = { dragAz: 0, vel: 0, el: 0, moved: 0, hover: null };
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let ctxRef = null, disposeDrag = null, last = 0, hoverRaf = false;

  function attach(flat) {
    if (attached === flat) return;
    if (attached) root.remove(attached.group);
    attached = flat; flat.setMode('dollhouse'); flat.group.position.set(0, 0, 0); root.add(flat.group);
    // highlight planes + DOM tags
    hl.forEach(m => { root.remove(m); m.geometry.dispose(); }); hl = [];
    const host = document.getElementById('room-tags'); host.innerHTML = ''; tags = [];
    flat.tour.forEach((id, i) => {
      const r = flat.rooms[id], [x, z, w, d] = r.def.rect;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xc9a46a, transparent: true, opacity: 0, depthWrite: false }));
      m.position.set(x + w / 2, 0.04, z + d / 2); m.userData.roomId = id; root.add(m); hl.push(m);
      const b = document.createElement('button'); b.className = 'room-tag'; b.innerHTML = `<b>${i + 1}</b><span>${r.def.name}</span>`; b.setAttribute('aria-label', r.def.name); b.dataset.room = id;
      b.addEventListener('click', () => enter(id));
      b.addEventListener('pointerenter', () => { st.hover = id; }); b.addEventListener('pointerleave', () => { st.hover = null; });
      host.appendChild(b); tags.push({ el: b, id, p: new THREE.Vector3(x + w / 2, 1.2, z + d / 2) });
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
  function onDown() { st.moved = 0; }

  return {
    id: 'plan',
    mount(ctx) {
      ctxRef = ctx;
      if (!plate) {
        plate = new THREE.Mesh(new THREE.CylinderGeometry(15, 15.4, 0.12, 64), new THREE.MeshStandardMaterial({ color: 0xf2ede2, roughness: 0.9 }));
        plate.receiveShadow = true; plate.scale.setScalar(1);
        bg = skyTexture('#fbf9f4', '#f3eee3', '#e9e2d3');
        const sun = new THREE.DirectionalLight(0xfff0dc, 2.4); sun.position.set(14, 26, 10);
        if (ctx.quality.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const c = sun.shadow.camera; c.left = -22; c.right = 22; c.top = 22; c.bottom = -22; c.near = 1; c.far = 80; sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05; }
        lights = new THREE.Group(); lights.add(sun, new THREE.HemisphereLight(0xffffff, 0xe8dfcc, 1.2));
        root.add(plate, lights);
      }
      ctx.root.add(root);
      ctx.world.removeFromParent(); ctx.scene.backgroundIntensity = 1; ctx.scene.background = bg; ctx.scene.fog = null; ctx.scene.environment = ctx.envRoom; ctx.scene.environmentIntensity = 1; ctx.renderer.toneMappingExposure = 1.0;
      ctx.camera.fov = 32; ctx.camera.near = 0.5; ctx.camera.far = 400; ctx.camera.updateProjectionMatrix();
      ctx.renderer.shadowMap.enabled = ctx.quality.shadows;
      disposeDrag = makeDrag(ctx.canvas, (dx, dy) => { st.dragAz -= dx * 0.006; st.vel = -dx * 0.006; st.el = clamp(st.el + dy * 0.003, -0.35, 0.3); st.moved += Math.abs(dx) + Math.abs(dy); });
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
      const el = lerp(1.15, 0.82, e) + st.el;
      const half = Math.tan((ctx.camera.fov * Math.PI) / 360), asp = ctx.width / ctx.height;
      const fit = (Math.max((st.sx || s) / asp, (st.sz || s) * 0.85) * 0.5) / half * 1.25;
      const rr = lerp(fit * 1.5, fit, e);
      orbit(ctx.camera, c.x, 0.4, c.z, rr, az, el);
      if (ctx.width > 900) ctx.camera.translateX(-rr * 0.2);
      for (let i = 0; i < hl.length; i++) {
        const m = hl[i].material, on = hl[i].userData.roomId === st.hover;
        m.opacity += ((on ? 0.38 : 0) - m.opacity) * damp(12, dt || 0.016);
      }
      const pr = (panelEl || (panelEl = document.querySelector('.ov-plan')))?.getBoundingClientRect(), lr = document.getElementById('room-list')?.getBoundingClientRect();
      for (const tg of tags) {
        const p = project(ctx.camera, tg.p.x, tg.p.y, tg.p.z, ctx.width, ctx.height);
        if (p) {
          tg.el.style.transform = `translate(${Math.round(p.x)}px,${Math.round(p.y)}px) translate(-50%,-50%)`;
          // keep badges off the legend panel so nothing sits on top of text
          const hit = r => r && r.width > 0 && p.x > r.left - 14 && p.x < r.right + 14 && p.y > r.top - 14 && p.y < r.bottom + 14;
          tg.el.style.visibility = hit(pr) || hit(lr) ? 'hidden' : '';
        }
        tg.el.classList.toggle('on', tg.id === st.hover || tg.el.dataset.hl === '1');
      }
    },
    unmount(ctx) {
      ctx.root.remove(root); disposeDrag && disposeDrag();
      ctx.canvas.removeEventListener('pointermove', onMove); ctx.canvas.removeEventListener('click', onClick); ctx.canvas.removeEventListener('pointerdown', onDown);
    },
    refresh() { attached = null; }
  };
}
