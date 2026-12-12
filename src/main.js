import './styles/main.css';
import * as THREE from 'three';
import Lenis from 'lenis';
import { hasWebGL } from './engine/webgl-check.js';
import { getQuality, detectEnv } from './engine/quality.js';
import { createPost } from './engine/post.js';
import { initExteriorPhotos } from './ui/exterior-photos.js';
import { Director } from './engine/director.js';
import { makeEnvironment } from './world/sky.js';
import { createTowerScene } from './scenes/tower.js';
import { createPlanScene } from './scenes/plan.js';
import { createInsideScene } from './scenes/inside.js';
import { flats } from './flats/flat-manager.js';
import { store } from './store.js';
import { initHud } from './ui/hud.js';
import { initEnquiry } from './ui/enquiry.js';
import { bindScroller, setRanges, goToAct } from './ui/scroller.js';
import { parseHash } from './ui/router.js';
import { stopFrac } from './scenes/util.js';
import { ZONES } from './data/zones.js';
import { assetUrl } from './assets.js';
import { createAtmosphere } from './world/atmosphere.js';
import { buildSurroundings } from './world/surroundings.js';
import { applyTheme, applyGlass } from './data/themes.js';
import { initPickers } from './ui/pickers.js';
import { selectFloor, selectZone } from './selection.js';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let fallbackShown = false;
function showFallback() {
  if (fallbackShown) return; fallbackShown = true;
  $('loading')?.remove(); $('stage')?.remove(); $('fallback').hidden = false;
  document.querySelectorAll('.ov,.progress,#veil,#photo,#zone-labels,#room-tags').forEach(e => e.remove());
  const grid = $('fb-grid');
  ['t-front', 't-side', 't-rear', 'arr-signature', 'arr-grand', 'arr-sky', 'arr-crown', 'l-hero'].forEach(k => { const u = assetUrl(k, true); if (u) { const i = new Image(); i.src = u; i.alt = 'Northern Hills Residences render'; i.loading = 'lazy'; grid.appendChild(i); } });
  document.querySelector('main').style.cssText = 'position:relative';
  document.querySelectorAll('.act:not(.finale)').forEach(e => e.remove());
  initEnquiry();
}

async function boot() {
  if (!hasWebGL()) return showFallback();
  const canvas = $('stage'), env = detectEnv(), quality = getQuality(env);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.antialias, powerPreference: 'high-performance' });
  renderer.setPixelRatio(quality.pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; // static scenes: shadows re-render only when marked dirty
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); showFallback(); });

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 1, 4300);
  const envRoom = makeEnvironment(renderer);
  const atmo = createAtmosphere(renderer, quality); scene.environment = envRoom;
  const root = new THREE.Group(); scene.add(root);
  const world = buildSurroundings({ mobile: quality.tier === 'mobile' });
  const post = quality.tier === 'desktop' ? createPost(renderer, scene, camera) : null;
  const ctx = { shadowDirty: true, renderer, scene, camera, root, canvas, quality, width: 1, height: 1, atmo, envRoom, world };

  const tower = createTowerScene(), plan = createPlanScene(), inside = createInsideScene();
  const dir = new Director(ctx);
  dir.register({ id: 'hero', scene: tower, start: 0, end: 1 });
  dir.register({ id: 'orbit', scene: tower, start: 0, end: 1 });
  dir.register({ id: 'zone', scene: tower, start: 0, end: 1, exitVeil: true });
  dir.register({ id: 'plan', scene: plan, start: 0, end: 1, entryVeil: true, exitVeil: true });
  dir.register({ id: 'inside', scene: inside, start: 0, end: 1, entryVeil: true, exitVeil: true });
  dir.register({ id: 'finale', scene: tower, start: 0, end: 1, entryVeil: true });

  // ranges from DOM
  let maxY = 1;
  function measure() {
    const ranges = {};
    document.querySelectorAll('.act').forEach(el => { const top = el.offsetTop; ranges[el.dataset.act] = [top, top + el.offsetHeight]; });
    const n = flats.current ? flats.current.tour.length : 8;
    const insideEl = document.querySelector('.act[data-act="inside"]'); insideEl.style.height = `${Math.max(3, n) * 70}vh`;
    document.querySelectorAll('.act').forEach(el => { const top = el.offsetTop; ranges[el.dataset.act] = [top, top + el.offsetHeight]; });
    dir.setRanges(ranges); setRanges(ranges);
    maxY = document.documentElement.scrollHeight - innerHeight;
    lenis && lenis.resize();
    return ranges;
  }
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); post && post.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
    ctx.width = w; ctx.height = h; measure();
  }
  addEventListener('resize', resize);

  // scroll
  let lenis = null;
  if (!reduced) { lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true }); bindScroller(lenis); }

  // hud
  const bar = $('progress-bar'), veil = $('veil'), live = $('live');
  initHud({ onZonePicked: id => flats.ensure(id).then(() => { measure(); }) });
  initEnquiry(); initPickers(); initExteriorPhotos();
  dir.onChange(act => { ctx.shadowDirty = true; document.body.dataset.act = act.id; store.set({ act: act.id }); live.textContent = `Section: ${act.id}`; });
  flats.onChange(() => { ctx.shadowDirty = true; plan.refresh(); inside.refresh(); measure(); });
  store.subscribe((s, p) => {
    if ('zone' in p) flats.ensure(s.zone).catch(console.warn);
    if ('theme' in p || 'wall' in p) applyTheme(s.theme, s.wall);
    if ('glass' in p || 'theme' in p) applyGlass(s.glass);
    if ('time' in p || 'floor' in p) ctx.shadowDirty = true;
    if ('time' in p) { document.body.dataset.time = s.time; atmo.apply(s.time); if (['hero', 'orbit', 'zone', 'finale'].includes(s.act)) scene.environment = atmo.envSky; }
  });

  // deep link
  document.body.dataset.time = store.get().time;
  const link = parseHash(location.hash);
  if (link.floor != null) selectFloor(link.floor); else if (link.zone) selectZone(link.zone);
  await flats.ensure(store.get().zone).catch(console.warn);
  resize();

  // loop
  let t0 = performance.now(), frames = 0, fpsT = t0, slow = 0, fast = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    lenis && lenis.raf(now);
    const y = scrollY, info = dir.update(y, now / 1000);
    if (info) {
      const { act, t } = info; let v = 0;
      if (act.entryVeil && t < 0.05) v = Math.max(v, 1 - t / 0.05);
      if (act.exitVeil && t > 0.95) v = Math.max(v, (t - 0.95) / 0.05);
      veil.style.opacity = v.toFixed(3);
    }
    bar.style.height = `${Math.min(100, (y / Math.max(1, maxY)) * 100)}%`;
    if (ctx.shadowDirty) { renderer.shadowMap.needsUpdate = true; ctx.shadowDirty = false; }
    if (post) post.render(document.body.dataset.act || 'hero'); else renderer.render(scene, camera);
    frames++;
    if (now - fpsT > 1500) {
      const fps = (frames * 1000) / (now - fpsT); window.__fps = Math.round(fps); frames = 0; fpsT = now;
      // adaptive resolution: protect smoothness first, claw sharpness back when there is headroom
      const pr = renderer.getPixelRatio(), maxPr = quality.pixelRatio;
      if (post && fps < 30 && pr <= 0.75) { if (++slow >= 3) { post.degrade(); slow = 0; } }
      else if (fps < 48 && pr > 0.75) { slow++; fast = 0; if (slow >= 2) { renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); post && post.setPixelRatio(Math.max(0.75, pr - 0.25)); slow = 0; } }
      else if (fps > 57 && pr < maxPr) { fast++; slow = 0; if (fast >= 4) { renderer.setPixelRatio(Math.min(maxPr, pr + 0.25)); post && post.setPixelRatio(Math.min(maxPr, pr + 0.25)); fast = 0; } }
      else { slow = 0; fast = 0; }
    }
  }
  document.addEventListener('visibilitychange', () => { frames = 0; fpsT = performance.now(); slow = 0; fast = 0; });
  requestAnimationFrame(frame);
  window.__nh = { ctx, dir, flats, store, goToAct, THREE, atmo, world };

  if (link.zone) { goToAct('plan', 0.5, true); if (link.room && flats.current) { const i = flats.current.tour.indexOf(link.room); if (i >= 0) goToAct('inside', stopFrac(i, flats.current.tour.length), true); } }
  addEventListener('hashchange', async () => {
    const l = parseHash(location.hash); if (!l.zone) return;
    if (l.floor != null) selectFloor(l.floor); else selectZone(l.zone); await flats.ensure(l.zone).catch(console.warn); measure();
    const f = flats.current, i = l.room && f ? f.tour.indexOf(l.room) : -1;
    if (i >= 0 && store.get().room !== l.room) goToAct('inside', stopFrac(i, f.tour.length));
    else if (!l.room) goToAct('plan', 0.5);
  });
  requestAnimationFrame(() => $('loading')?.classList.add('done'));
  setTimeout(() => $('loading')?.remove(), 1200);
}
boot().catch(err => { console.error(err); showFallback(); });
