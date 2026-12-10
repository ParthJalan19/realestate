import { floorToZone } from '../data/floors.js';
const ZONES = ['lobby', 'signature', 'grand', 'sky', 'crown'];

/** '#floor=45&room=x' or legacy '#zone=sky&room=x' -> {floor?, zone?, room?}; junk -> {} */
export function parseHash(s) {
  const out = {};
  if (typeof s !== 'string') return out;
  const p = new URLSearchParams(s.replace(/^#/, ''));
  const f = p.get('floor'), z = p.get('zone'), r = p.get('room');
  if (f !== null && /^\d{1,2}$/.test(f) && +f <= 71) { out.floor = +f; out.zone = floorToZone(+f); }
  else if (z && ZONES.includes(z)) out.zone = z;
  if (out.zone && r && /^[a-z0-9-]{1,40}$/.test(r)) out.room = r;
  return out;
}
export function buildHash(state) {
  if (!state || (!state.zone && state.floor == null)) return '';
  const p = new URLSearchParams();
  if (state.floor != null) p.set('floor', String(state.floor)); else p.set('zone', state.zone);
  if (state.room) p.set('room', state.room);
  return '#' + p.toString();
}
