import { assetUrl } from '../assets.js';
import { store } from '../store.js';

/**
 * Photo exterior: the supplied tower renders replace the live 3D view in the hero, orbit, zone and finale acts.
 * The 3D camera azimuth still drives it, so dragging or scrolling the orbit steps through the renders by bearing
 * and dissolves between neighbours. Bearings are approximate (the renders are not consistently framed).
 */
const FRAMES = [
  { key: 't-front', bearing: 0 }, { key: 't-rear-q', bearing: 135 }, { key: 't-rear', bearing: 180 },
  { key: 't-side', bearing: 250 }, { key: 't-left', bearing: 300 }, { key: 't-front-left', bearing: 330 }
];
const ARRIVAL = { lobby: 't-entrance', signature: 'arr-signature', grand: 'arr-grand', sky: 'arr-sky', crown: 'arr-crown' };
const ACTS = new Set(['hero', 'orbit', 'zone', 'finale']);
const wrap = a => ((a % 360) + 360) % 360, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

let bg, imgs, btn, on = false, last = '';
const pool = [{ key: null }, { key: null }];

export function initExteriorPhotos() {
  bg = document.getElementById('ext-bg'); btn = document.getElementById('btn-ext'); if (!bg || !btn) return;
  imgs = [document.getElementById('ext-a'), document.getElementById('ext-b')];
  btn.addEventListener('click', () => store.set({ ext: !store.get().ext }));
  store.subscribe((s, p) => { if ('ext' in p || 'act' in p) sync(); });
  FRAMES.slice(0, 2).forEach(f => { const i = new Image(); i.src = assetUrl(f.key); }); // warm the first neighbours
}
function sync() {
  const s = store.get(); on = !!s.ext && ACTS.has(s.act);
  btn.textContent = s.ext ? '3D tower' : 'Renders'; btn.setAttribute('aria-pressed', String(!!s.ext));
  document.body.classList.toggle('ext-on', on); bg.classList.toggle('on', on); if (!on) last = '';
}
function put(slot, key, op) {
  const el = imgs[slot], p = pool[slot];
  if (key && p.key !== key) { p.key = key; el.src = assetUrl(key); el.alt = 'Northern Hills tower render'; }
  el.style.opacity = key ? String(op) : '0';
}
/** Called every frame by the tower scene with the camera azimuth (radians). Cheap when off. */
export function updateExteriorPhotos(actId, az, zoneId) {
  if (!on) return;
  if (actId === 'zone') { const k = `z|${zoneId}`; if (k !== last) { last = k; put(0, ARRIVAL[zoneId] || 't-front', 1); put(1, null, 0); } return; }
  const a = wrap((az * 180) / Math.PI), n = FRAMES.length; let i = n - 1;
  for (let k = 0; k < n; k++) if (FRAMES[k].bearing <= a) i = k;
  const j = (i + 1) % n, b0 = FRAMES[i].bearing; let b1 = FRAMES[j].bearing; if (b1 <= b0) b1 += 360;
  const mix = smooth(0.3, 0.7, Math.min(1, Math.max(0, ((a < b0 ? a + 360 : a) - b0) / (b1 - b0))));
  const key = `${i}|${mix.toFixed(2)}`; if (key === last) return; last = key;
  put(0, FRAMES[i].key, 1); put(1, FRAMES[j].key, mix);
  const nxt = FRAMES[(j + 1) % n].key; if (nxt && !put.warm?.[nxt]) { (put.warm ||= {})[nxt] = 1; const im = new Image(); im.src = assetUrl(nxt); }
}
