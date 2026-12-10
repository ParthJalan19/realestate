/**
 * Layout format (metres, x right, z down / north is -z):
 * { id, name, entry, elevation?, rooms:[{id,name,rect:[x,z,w,d],floor,outdoor?,solid?,glazed?,windows?,eye?:[x,z],look?:deg,photos?:[key]}],
 *   openings:[{type:'door'|'open'|'glass'|'window', at:[x,z], w, rooms?:[a,b]}],
 *   furniture:[{t,at:[x,z],s?:[w,d],r?:deg,...}], tour:[roomId] }
 */
const EPS = 1e-3;
const key = n => Math.round(n * 1000);

function overlap1d(a0, a1, b0, b1) { return Math.min(a1, b1) - Math.max(a0, b0); }

export function validateLayout(l) {
  const errs = [], rooms = l.rooms || [], ids = new Set(rooms.map(r => r.id));
  if (ids.size !== rooms.length) errs.push('duplicate room ids');
  for (const r of rooms) if (!r.rect || r.rect.length !== 4 || r.rect[2] <= 0 || r.rect[3] <= 0) errs.push(`room ${r.id}: bad rect`);
  for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
    const [ax, az, aw, ad] = rooms[i].rect, [bx, bz, bw, bd] = rooms[j].rect;
    if (overlap1d(ax, ax + aw, bx, bx + bw) > 0.02 && overlap1d(az, az + ad, bz, bz + bd) > 0.02)
      errs.push(`rooms overlap: ${rooms[i].id} / ${rooms[j].id}`);
  }
  for (const o of l.openings || []) {
    if (!['door', 'open', 'glass', 'window'].includes(o.type)) errs.push(`opening type ${o.type}`);
    for (const id of o.rooms || []) if (id !== 'outside' && !ids.has(id)) errs.push(`opening references unknown room ${id}`);
  }
  for (const id of l.tour || []) if (!ids.has(id)) errs.push(`tour references unknown room ${id}`);
  if (l.entry && !ids.has(l.entry)) errs.push(`unknown entry ${l.entry}`);
  // reachability from entry
  if (l.entry && ids.has(l.entry)) {
    const seen = new Set([l.entry]), q = [l.entry], adj = graph(l);
    while (q.length) for (const n of adj[q.shift()] || []) if (!seen.has(n.to)) { seen.add(n.to); q.push(n.to); }
    for (const r of rooms) if (!r.solid && !seen.has(r.id)) errs.push(`room ${r.id} unreachable from ${l.entry}`);
  }
  return errs;
}

function graph(l) {
  const adj = {};
  for (const o of l.openings || []) {
    if (!(o.type === 'door' || o.type === 'open' || o.type === 'glass') || !o.rooms || o.rooms.length !== 2) continue;
    const [a, b] = o.rooms;
    (adj[a] ||= []).push({ to: b, via: o });
    (adj[b] ||= []).push({ to: a, via: o });
  }
  return adj;
}

/** Split every room edge at all breakpoints so shared walls appear once. */
export function atomicWalls(rooms) {
  const lines = { h: new Map(), v: new Map() }; // h: z const, spans x ; v: x const, spans z
  const add = (map, c, a, b, id) => { const k = key(c); if (!map.has(k)) map.set(k, { c, edges: [] }); map.get(k).edges.push({ a, b, id }); };
  for (const r of rooms) {
    const [x, z, w, d] = r.rect;
    add(lines.h, z, x, x + w, r.id); add(lines.h, z + d, x, x + w, r.id);
    add(lines.v, x, z, z + d, r.id); add(lines.v, x + w, z, z + d, r.id);
  }
  const out = [];
  for (const [axis, map] of [['x', lines.h], ['z', lines.v]])
    for (const { c, edges } of map.values()) {
      const bp = [...new Set(edges.flatMap(e => [key(e.a), key(e.b)]))].sort((p, q) => p - q).map(v => v / 1000);
      for (let i = 0; i < bp.length - 1; i++) {
        const a = bp[i], b = bp[i + 1];
        const ids = [...new Set(edges.filter(e => e.a <= a + EPS && e.b >= b - EPS).map(e => e.id))];
        if (ids.length) out.push({ axis, c, a, b, rooms: ids });
      }
    }
  return out; // axis 'x': wall runs along x at z=c ; axis 'z': runs along z at x=c
}

/** Waypoints to walk from room a's eye to room b's eye through doors/openings. */
export function pathBetween(l, a, b) {
  const byId = Object.fromEntries(l.rooms.map(r => [r.id, r]));
  const eye = id => { const r = byId[id]; return r.eye ? [r.eye[0], r.eye[1]] : [r.rect[0] + r.rect[2] / 2, r.rect[1] + r.rect[3] / 2]; };
  if (a === b) return [eye(a)];
  const adj = graph(l), prev = { [a]: null }, q = [a];
  while (q.length) {
    const n = q.shift(); if (n === b) break;
    for (const e of adj[n] || []) if (!(e.to in prev)) { prev[e.to] = { from: n, via: e.via }; q.push(e.to); }
  }
  if (!(b in prev)) return [eye(a), eye(b)];
  const hops = []; for (let n = b; prev[n]; n = prev[n].from) hops.unshift({ from: prev[n].from, to: n, via: prev[n].via });
  const pts = [eye(a)];
  for (const h of hops) {
    const [x, z, w, d] = byId[h.from].rect, [ax, az] = h.via.at;
    let nx = 0, nz = 0;
    if (Math.abs(ax - x) < 0.06) nx = -1; else if (Math.abs(ax - (x + w)) < 0.06) nx = 1;
    else if (Math.abs(az - z) < 0.06) nz = -1; else nz = 1;
    pts.push([ax - nx * 0.7, az - nz * 0.7], [ax, az], [ax + nx * 0.7, az + nz * 0.7], eye(h.to));
  }
  return pts;
}
