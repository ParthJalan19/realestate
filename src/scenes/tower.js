import * as THREE from 'three';
import { buildTower, ZONE_DEFS, floorY, floorAt, ringGeometry, roundedRectPoints, TW, TD, CORNER_R } from '../world/tower-geometry.js';
import { store } from '../store.js';
import { orbit, makeDrag, lerp, ease, clamp, project, damp } from './util.js';
import { ZONES } from '../data/zones.js';
import { goToAct } from '../ui/scroller.js';
import { selectZone, selectFloor } from '../selection.js';
import { registerTowerMaterials, applyTheme, applyGlass } from '../data/themes.js';
import { floorToZone, floorLabel } from '../data/floors.js';
import { updateExteriorPhotos } from '../ui/exterior-photos.js';

/** Hero, 360 orbit, zone select and finale all share this scene. */
export function createTowerScene() {
  let tower = null, context = null, bg = null, lights = null, marker = null, hoverMarker = null, tip = null, sunLight = null, hemi = null;
  const root = new THREE.Group();
  const st = { dragAz: 0, vel: 0, dragging: false, dragEl: 0, hover: null, az: 0, mounted: false };
  let disposeDrag = null, ctxRef = null, last = 0, raf = 0;
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  const labels = {};
  const lookAt = new THREE.Vector3();

  function ensureBuilt(ctx) {
    if (tower) return;
    tower = buildTower();
    const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(180, 320, 120);
    if (ctx.quality.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const c = sun.shadow.camera; c.left = -140; c.right = 140; c.top = 340; c.bottom = -40; c.near = 50; c.far = 900; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; }
    lights = new THREE.Group();
    lights.add(sun, new THREE.HemisphereLight(0xdcebf5, 0xf0e8d8, 0.9));
    root.add(tower.group, lights);
    registerTowerMaterials(tower.materials); applyTheme(store.get().theme, store.get().wall); applyGlass(store.get().glass);
    // floor marker: a glowing brass slab at the selected floor
    marker = new THREE.Mesh(ringGeometry(roundedRectPoints(TW, TD, CORNER_R, 2), 0, 3.4, 4, 1, 1.9), new THREE.MeshBasicMaterial({ color: 0xe0b66a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    tower.group.add(marker);
    hoverMarker = new THREE.Mesh(ringGeometry(roundedRectPoints(TW, TD, CORNER_R, 2), 0, 3.6, 4, 1, 1.7), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
    hoverMarker.visible = false; tower.group.add(hoverMarker);
    tip = document.createElement('div'); tip.id = 'floor-tip'; document.getElementById('zone-labels').parentNode.appendChild(tip);
    sunLight = sun; hemi = lights.children[1];
    // labels
    const host = document.getElementById('zone-labels');
    for (const z of ZONE_DEFS) {
      const b = document.createElement('button');
      b.innerHTML = `${z.short}<small>${z.floors}</small>`; b.dataset.zone = z.id;
      b.addEventListener('click', () => pick(z.id));
      b.addEventListener('pointerenter', () => { st.hover = z.id; });
      b.addEventListener('pointerleave', () => { st.hover = null; });
      host.appendChild(b); labels[z.id] = b;
    }
  }

  function pick(id) {
    selectZone(id);
    goToAct('zone', 0.55);
  }

  function onMove(e) {
    const r = ctxRef.canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    st.px = e.clientX; st.py = e.clientY;
    if (!['orbit', 'zone'].includes(document.body.dataset.act) || e.pointerType === 'touch' && e.type === 'pointermove') { st.hoverFloor = null; st.hover = null; return; }
    ray.setFromCamera(ptr, ctxRef.camera);
    const hit = ray.intersectObjects(tower.pick, false)[0];
    st.hoverFloor = hit ? floorAt(hit.point.y) : null;
    st.hover = st.hoverFloor == null ? null : floorToZone(st.hoverFloor);
    ctxRef.canvas.style.cursor = st.hoverFloor == null ? '' : 'pointer';
  }
  function onClick(e) {
    if (st.moved > 6) return;
    if (!['orbit', 'zone'].includes(document.body.dataset.act)) return;
    if (e) onMove(e);
    if (st.hoverFloor == null) return;
    selectFloor(st.hoverFloor);
    if (document.body.dataset.act === 'orbit') goToAct('zone', 0.55);
  }
  function onDown() { st.moved = 0; }

  return {
    id: 'tower',
    mount(ctx) {
      ctxRef = ctx; ensureBuilt(ctx);
      ctx.root.add(root); ctx.root.add(ctx.world);
      ctx.scene.background = ctx.atmo.bg; ctx.scene.environment = ctx.atmo.envSky; ctx.scene.fog = new THREE.Fog(ctx.atmo.params.fog, 450, 2200);
      ctx.camera.fov = 38; ctx.camera.near = 1; ctx.camera.far = 4300; ctx.camera.updateProjectionMatrix();
      ctx.renderer.shadowMap.enabled = ctx.quality.shadows; ctx.scene.environmentIntensity = 0.55;
      disposeDrag = makeDrag(ctx.canvas, (dx, dy) => { st.dragAz -= dx * 0.006; st.vel = -dx * 0.006; st.dragEl = clamp(st.dragEl + dy * 0.002, -0.2, 0.35); st.moved += Math.abs(dx) + Math.abs(dy); }, () => {});
      ctx.canvas.addEventListener('pointermove', onMove); ctx.canvas.addEventListener('click', onClick); ctx.canvas.addEventListener('pointerdown', onDown);
      st.mounted = true;
    },
    update(t, ctx, act, time) {
      const dt = clamp(time - last, 0, 0.1); last = time;
      // inertia
      if (!document.body.classList.contains('x')) { st.dragAz += st.vel; st.vel *= Math.pow(0.04, dt); }
      st.dragEl *= Math.pow(0.5, dt * 0.6);
      const e = ease(t), cam = ctx.camera, H = tower.height, P = ctx.atmo.params;
      const S = store.get(), zId = S.zone, zr = tower.zones[zId] || tower.zones.signature;
      st.fy = (st.fy ?? floorY(S.floor)) + (floorY(S.floor) - (st.fy ?? floorY(S.floor))) * damp(5, dt || 0.016);
      const zMid = st.fy + 1.8;
      sunLight.position.copy(ctx.atmo.sunDir).multiplyScalar(420); sunLight.color.set(P.sunColor); sunLight.intensity = P.sunI; hemi.intensity = 0.9 * P.hemi + 0.15;
      ctx.scene.fog.color.set(P.fog); ctx.renderer.toneMappingExposure = P.exposure;
      marker.position.y = st.fy; marker.visible = act.id === 'orbit' || act.id === 'zone';
      marker.material.opacity = 0.55 + 0.35 * Math.sin(time * 3);
      tower.lobbyMat.emissiveIntensity = 0.12 + P.glow * 0.7; tower.beacon.visible = Math.sin(time * 2.4) > -0.2;
      ctx.world.userData.update(P, time, ctx.atmo.sunDir); ctx.scene.fog.far = P.fogFar; ctx.scene.fog.near = P.fogNear; ctx.scene.backgroundIntensity = P.skyI;
      const hf = st.hoverFloor, showHover = hf != null && (act.id === 'orbit' || act.id === 'zone') && !st.dragging;
      hoverMarker.visible = showHover;
      if (showHover) { hoverMarker.position.y = floorY(hf); tip.textContent = `${floorLabel(hf)} · ${ZONES[floorToZone(hf)].name}`; tip.style.transform = `translate(${Math.round(st.px + 16)}px,${Math.round(st.py - 34)}px)`; tip.classList.add('on'); }
      else tip.classList.remove('on');
      let ty, r, az, el, shell = 1, shift = 0;
      switch (act.id) {
        case 'hero': ty = lerp(26, 120, e); r = lerp(110, 340, e); az = 0.45 + t * 0.7; el = lerp(0.03, 0.13, e); shift = ctx.width > 900 ? 0.2 : 0; break;
        case 'orbit': ty = 125; r = lerp(340, 320, Math.sin(t * Math.PI)); az = 1.15 + t * Math.PI * 2; el = 0.13; shift = ctx.width > 900 ? -0.2 : 0; break;
        case 'zone': ty = lerp(120, zMid, e); r = lerp(330, 95, e); az = 1.15 + Math.PI * 2 + t * 0.4; el = lerp(0.13, 0.2, e); shell = lerp(1, 0.55, e); shift = 0; break;
        default: ty = 125; r = 420; az = 0.6 + time * 0.05; el = 0.1; shift = ctx.width > 900 ? 0.25 : 0; // finale
      }
      r *= ctx.width < ctx.height ? clamp(0.95 / (ctx.width / ctx.height), 1, 2.4) : 1; // portrait screens: pull back so the tower fits the narrow field of view
      st.az = az + st.dragAz; updateExteriorPhotos(act.id, st.az, zId);
      orbit(cam, 0, ty, 0, r, st.az, el + st.dragEl);
      st.shift = (st.shift ?? shift) + (shift - (st.shift ?? shift)) * damp(4, dt || 0.016);
      if (st.shift) cam.translateX(-st.shift * r * 0.55);
      tower.facadeMat.opacity = tower.spineMat.opacity = shell; tower.facadeMat.emissiveIntensity += (P.glow - tower.facadeMat.emissiveIntensity) * damp(3, dt || 0.016); tower.spineMat.emissiveIntensity = tower.facadeMat.emissiveIntensity;
      // zone bands
      const active = ['orbit', 'zone'].includes(act.id);
      for (const z of ZONE_DEFS) {
        const b = tower.bands[z.id].material, on = z.id === zId && act.id === 'zone', hov = st.hover === z.id && active;
        const target = on ? 0.32 : hov ? 0.16 : 0;
        b.opacity += (target - b.opacity) * damp(10, dt || 0.016);
        const lb = labels[z.id]; lb.classList.toggle('on', on || hov);
        if (active) {
          const y = (tower.zones[z.id].yMin + tower.zones[z.id].yMax) / 2, p = project(cam, Math.sin(st.az) * 19 + Math.cos(st.az) * 17, y, Math.cos(st.az) * 19 - Math.sin(st.az) * 17, ctx.width, ctx.height);
          if (p) lb.style.transform = `translate(${Math.round(p.x + 24)}px,${Math.round(p.y - 18)}px)`;
          else lb.style.transform = 'translate(-999px,-999px)';
        }
      }
    },
    unmount(ctx) {
      ctx.root.remove(root); disposeDrag && disposeDrag(); st.hoverFloor = null; if (tip) tip.classList.remove('on'); if (hoverMarker) hoverMarker.visible = false;
      ctx.canvas.removeEventListener('pointermove', onMove); ctx.canvas.removeEventListener('click', onClick); ctx.canvas.removeEventListener('pointerdown', onDown);
      st.mounted = false;
    },
    get tower() { return tower; }
  };
}
