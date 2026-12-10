import { store } from '../store.js';
import { flats } from '../flats/flat-manager.js';
import { ZONES, ZONE_ORDER, cardImage } from '../data/zones.js';
import { assetUrl } from '../assets.js';
import { goToAct, lockScroll } from './scroller.js';
import { stopFrac } from '../scenes/util.js';
import { buildHash } from './router.js';
import { selectZone } from '../selection.js';
import { floorLabel } from '../data/floors.js';

const $ = id => document.getElementById(id);

export function initHud({ onZonePicked }) {
  // nav buttons
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => goToAct(b.dataset.go, 0)));

  // zone cards
  const cards = $('zone-cards');
  for (const id of ZONE_ORDER) {
    const z = ZONES[id], b = document.createElement('button');
    b.className = 'zcard'; b.dataset.zone = id; b.setAttribute('role', 'listitem');
    b.style.backgroundImage = `url(${cardImage(id)})`;
    b.innerHTML = `<span>${z.name}<small>${z.floors.toUpperCase()}</small></span>`;
    b.addEventListener('click', () => { selectZone(id); onZonePicked(id); goToAct('plan', 0); });
    cards.appendChild(b);
  }

  // compare section
  const cmp = $('compare');
  for (const id of ['signature', 'grand', 'sky', 'crown']) {
    const z = ZONES[id], d = document.createElement('article'); d.className = 'ccard';
    d.innerHTML = `<div style="background-image:url(${cardImage(id)})"></div><h3>${z.name}</h3><p><b>${z.floors}</b><br>${z.note}</p>`;
    cmp.appendChild(d);
  }

  // plan overlay content
  function renderPlan() {
    const z = ZONES[store.get().zone]; if (!z) return;
    $('plan-zone').textContent = `${floorLabel(store.get().floor)} · ${z.floors}`; $('plan-title').textContent = z.name; $('plan-note').textContent = z.note + (z.concept ? ' (Concept layout.)' : '');
    document.querySelectorAll('.zcard').forEach(c => c.classList.toggle('on', c.dataset.zone === z.id));
    $('interest').value = ['signature', 'grand', 'sky', 'crown'].includes(z.id) ? z.id : 'signature';
  }
  function renderFlat(flat) {
    const list = $('room-list'); list.innerHTML = '';
    flat.tour.forEach((id, i) => {
      const b = document.createElement('button'); b.innerHTML = `<b>${i + 1}</b><span>${flat.rooms[id].def.name}</span>`; b.setAttribute('role', 'listitem'); b.addEventListener('pointerenter', () => (document.querySelector(`.room-tag[data-room="${id}"]`) || {dataset:{}}).dataset.hl = '1'); b.addEventListener('pointerleave', () => (document.querySelector(`.room-tag[data-room="${id}"]`) || {dataset:{}}).dataset.hl = '0');
      b.addEventListener('click', () => { store.set({ room: id }); goToAct('inside', stopFrac(i, flat.tour.length)); });
      list.appendChild(b);
    });
    // minimap
    const map = $('minimap'), bb = flat.bounds, w = bb.max.x - bb.min.x, h = bb.max.z - bb.min.z;
    let svg = `<svg viewBox="${bb.min.x - 0.3} ${bb.min.z - 0.3} ${w + 0.6} ${h + 0.6}" role="img" aria-label="Floor map">`;
    for (const r of flat.layout.rooms) if (!r.solid) { const [x, z, rw, rd] = r.rect; svg += `<rect data-room="${r.id}" x="${x + 0.05}" y="${z + 0.05}" width="${rw - 0.1}" height="${rd - 0.1}" rx="0.15"><title>${r.name}</title></rect>`; }
    svg += `<circle id="mm-dot" r="0.35" cx="-99" cy="-99"/></svg>`;
    map.innerHTML = svg;
    map.querySelectorAll('rect').forEach(r => r.addEventListener('click', () => {
      const i = flat.tour.indexOf(r.dataset.room); if (i >= 0) goToAct('inside', stopFrac(i, flat.tour.length));
    }));
    renderPlan();
  }
  flats.onChange(renderFlat);
  store.subscribe((s, p) => { if ('zone' in p || 'floor' in p) renderPlan(); });

  // inside HUD
  const photoEl = $('photo'), imgs = [$('photo-a'), $('photo-b')]; let which = 0;
  function showPhoto(key) {
    const url = assetUrl(key); if (!url) return;
    const next = imgs[which ^ 1], cur = imgs[which];
    next.alt = (flats.current?.rooms[store.get().room]?.def.name || 'Residence') + ' render'; next.src = url; next.classList.add('show'); cur.classList.remove('show'); which ^= 1;
    document.querySelectorAll('#photo-thumbs button').forEach(b => b.classList.toggle('on', b.dataset.key === key));
  }
  function setPhoto(on) {
    const room = flats.current && flats.current.rooms[store.get().room]; const keys = room ? (room.def.photos || []).filter(k => assetUrl(k)) : [];
    if (on && !keys.length) return;
    photoEl.classList.toggle('on', on); photoEl.setAttribute('aria-hidden', String(!on)); store.set({ photo: on }); lockScroll(on);
    if (on) setTimeout(() => $('photo-close').focus(), 50); else $('btn-photo').focus();
    if (on) {
      const th = $('photo-thumbs'); th.innerHTML = '';
      keys.forEach((k, i) => { const b = document.createElement('button'); b.dataset.key = k; b.style.backgroundImage = `url(${assetUrl(k, true)})`; b.setAttribute('aria-label', 'Photo ' + (i + 1) + ' of ' + keys.length); b.addEventListener('click', () => showPhoto(k)); th.appendChild(b); });
      showPhoto(keys[0]);
    }
  }
  $('btn-photo').addEventListener('click', () => setPhoto(true));
  $('photo-close').addEventListener('click', () => setPhoto(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && store.get().photo) setPhoto(false); });
  // render mode: persistent, non-modal. The supplied renders crossfade as you scroll between rooms.
  const rbg = $('render-bg'), rimgs = [$('render-a'), $('render-b')], rthumbs = $('render-thumbs'), rbtn = $('btn-render'); let rwhich = 0, rkey = null, rroom = null, rtimer = 0;
  const roomKeys = () => { const r = flats.current && flats.current.rooms[store.get().room]; return r ? (r.def.photos || []).filter(k => assetUrl(k)) : []; };
  function renderShow(key) {
    const url = assetUrl(key); if (!url || key === rkey) return; rkey = key;
    const next = rimgs[rwhich ^ 1], cur = rimgs[rwhich]; next.alt = (flats.current?.rooms[store.get().room]?.def.name || 'Residence') + ' render'; next.src = url; next.classList.add('show'); cur.classList.remove('show'); rwhich ^= 1;
    rthumbs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.key === key));
  }
  function syncRender() {
    const S = store.get(), inside = S.act === 'inside', keys = inside ? roomKeys() : [], on = !!S.render && inside && keys.length > 0;
    rbtn.hidden = !inside || !keys.length && !S.render; rbtn.setAttribute('aria-pressed', String(!!S.render)); rbtn.textContent = S.render ? '3D view' : 'Renders';
    document.body.classList.toggle('render-on', on); rbg.classList.toggle('on', on); rthumbs.classList.toggle('on', on && keys.length > 1);
    clearInterval(rtimer); if (!on) { rkey = null; rroom = null; return; }
    if (rroom !== S.room) { rroom = S.room; rkey = null; rthumbs.innerHTML = ''; keys.forEach((k, i) => { const b = document.createElement('button'); b.dataset.key = k; b.style.backgroundImage = `url(${assetUrl(k, true)})`; b.setAttribute('aria-label', 'Render ' + (i + 1) + ' of ' + keys.length); b.addEventListener('click', () => { clearInterval(rtimer); renderShow(k); }); rthumbs.appendChild(b); }); renderShow(keys[0]); }
    if (keys.length > 1) rtimer = setInterval(() => renderShow(keys[(keys.indexOf(rkey) + 1) % keys.length]), 6500);
  }
  rbtn.addEventListener('click', () => store.set({ render: !store.get().render }));
  store.subscribe((s, p) => { if ('room' in p || 'render' in p || 'act' in p) syncRender(); });

  function step(d) {
    const f = flats.current; if (!f) return; const n = f.tour.length, i = f.tour.indexOf(store.get().room);
    const j = Math.max(0, Math.min(n - 1, (i < 0 ? 0 : i) + d)); goToAct('inside', stopFrac(j, n));
  }
  $('btn-prev').addEventListener('click', () => step(-1)); $('btn-next').addEventListener('click', () => step(1));
  $('btn-plan').addEventListener('click', () => goToAct('plan', 0.6));
  addEventListener('keydown', e => {
    if (store.get().act !== 'inside' || store.get().photo) return;
    if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1);
  });

  store.subscribe((s, p) => {
    if (!('room' in p) || !flats.current) return;
    const r = flats.current.rooms[s.room]; if (!r) return;
    $('room-name').textContent = r.def.name; $('room-zone').textContent = `${ZONES[s.zone]?.name || ''} · ${floorLabel(s.floor)}`;
    const n = flats.current.tour.length, i = flats.current.tour.indexOf(s.room);
    $('room-count').textContent = `${i + 1} / ${n}`;
    $('btn-photo').hidden = !(r.def.photos || []).some(k => assetUrl(k));
    document.querySelectorAll('#minimap rect').forEach(x => x.classList.toggle('on', x.dataset.room === s.room));
    const dot = $('mm-dot'); if (dot) { dot.setAttribute('cx', r.center.x); dot.setAttribute('cy', r.center.z); }
    if (s.act === 'inside') history.replaceState(null, '', buildHash({ floor: s.floor, zone: s.zone, room: s.room }));
  });
  // phones: tap the room name to fold the controls away and see the whole room
  { const card = document.querySelector('.inside-card'), nm = $('room-name'); if (card && nm) nm.addEventListener('click', () => { if (window.matchMedia('(max-width:640px)').matches) card.classList.toggle('mini'); }); }
}
