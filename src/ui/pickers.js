import { store } from '../store.js';
import { selectFloor } from '../selection.js';
import { THEMES, WALL_COLOURS, GLASS_TINTS } from '../data/themes.js';
import { ZONES } from '../data/zones.js';
import { floorToZone, floorLabel } from '../data/floors.js';

const $ = id => document.getElementById(id);

export function initPickers() {
  // floor selector
  const range = $('fl-range'), out = $('fl-out');
  range.addEventListener('input', () => selectFloor(+range.value));
  $('fl-up').addEventListener('click', () => selectFloor(store.get().floor + 1));
  $('fl-down').addEventListener('click', () => selectFloor(store.get().floor - 1));
  function showFloor() {
    const f = store.get().floor;
    range.value = String(f);
    out.innerHTML = `<b>${f === 0 ? 'G' : f}</b><small>${ZONES[floorToZone(f)].name.split(' ')[0]}</small>`;
    range.setAttribute('aria-valuetext', `${floorLabel(f)}, ${ZONES[floorToZone(f)].name}`);
  }
  // theme swatches
  const sw = $('swatches');
  for (const t of THEMES) {
    const b = document.createElement('button'); b.style.setProperty('--c', t.swatch); b.title = t.name; b.setAttribute('aria-label', 'Finish: ' + t.name); b.dataset.theme = t.id;
    b.addEventListener('click', () => store.set({ theme: t.id })); sw.appendChild(b);
  }
  document.querySelectorAll('#times button').forEach(b => b.addEventListener('click', () => store.set({ time: b.dataset.time })));
  // wall colours (whole home)
  const wp = $('wall-pop'), wsw = $('wall-swatches'), wbtn = $('wall-btn');
  const reset = document.createElement('button'); reset.className = 'wall-reset'; reset.textContent = 'Finish default'; reset.addEventListener('click', () => store.set({ wall: null })); wsw.appendChild(reset);
  for (const w of WALL_COLOURS) {
    const b = document.createElement('button'); b.style.setProperty('--c', w.hex); b.title = w.name; b.setAttribute('aria-label', 'Wall colour: ' + w.name); b.dataset.wall = w.id;
    b.addEventListener('click', () => store.set({ wall: w.id })); wsw.appendChild(b);
  }
  wbtn.addEventListener('click', () => { const open = wp.hidden; wp.hidden = !open; wbtn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('pointerdown', e => { if (!wp.hidden && !wp.contains(e.target) && e.target !== wbtn) { wp.hidden = true; wbtn.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !wp.hidden) { wp.hidden = true; wbtn.setAttribute('aria-expanded', 'false'); } });
  // tower glass colours
  const gp = $('glass-pop'), gsw = $('glass-swatches'), gbtn = $('glass-btn');
  for (const g of GLASS_TINTS) {
    const b = document.createElement('button'); b.style.setProperty('--c', g.hex); b.title = g.name; b.setAttribute('aria-label', 'Glass colour: ' + g.name); b.dataset.glass = g.id;
    b.addEventListener('click', () => store.set({ glass: g.id })); gsw.appendChild(b);
  }
  const closeGlass = () => { gp.hidden = true; gbtn.setAttribute('aria-expanded', 'false'); };
  gbtn.addEventListener('click', () => { const open = gp.hidden; gp.hidden = !open; gbtn.setAttribute('aria-expanded', String(open)); });
  document.addEventListener('pointerdown', e => { if (!gp.hidden && !gp.contains(e.target) && e.target !== gbtn) closeGlass(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGlass(); });
  function showGlass() { const g = store.get().glass; gsw.querySelectorAll('button[data-glass]').forEach(b => b.classList.toggle('on', b.dataset.glass === g)); }
  // 360 controls: spin + lighting
  const spin = $('btn-spin');
  spin.addEventListener('click', () => store.set({ spin: !store.get().spin }));
  document.querySelectorAll('#light-picker button').forEach(b => b.addEventListener('click', () => store.set({ light: b.dataset.light })));
  function showLook() { const s = store.get(); spin.setAttribute('aria-pressed', String(s.spin)); spin.textContent = s.spin ? '■ Stop spin' : '↻ Spin 360°'; document.querySelectorAll('#light-picker button').forEach(b => b.classList.toggle('on', b.dataset.light === s.light)); }
  function showWall() { const w = store.get().wall; wsw.querySelectorAll('button[data-wall]').forEach(b => b.classList.toggle('on', b.dataset.wall === w)); reset.classList.toggle('on', !w); }
  function showTheme() {
    const s = store.get();
    sw.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.theme === s.theme));
    document.querySelectorAll('#times button').forEach(b => b.classList.toggle('on', b.dataset.time === s.time));
  }
  store.subscribe((s, p) => { if ('floor' in p) showFloor(); if ('theme' in p || 'time' in p) showTheme(); if ('wall' in p) showWall(); if ('glass' in p) showGlass(); if ('spin' in p || 'light' in p) showLook(); });
  showFloor(); showTheme(); showWall(); showGlass(); showLook();
}
