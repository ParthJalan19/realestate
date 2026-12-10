import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const cache = new Map();
/** UVs in metres (one texture tile ~ 0.9 m) so wood grain and fabric weave keep a constant scale on every box. */
function worldUv(g, tile = 0.9) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) / tile, p.getY(i) / tile);
    else if (ay >= az) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
    else uv.setXY(i, p.getX(i) / tile, p.getY(i) / tile);
  }
}

/** Bevelled box: soft edges catch highlights, which is most of what makes furniture read as real. soft = upholstery (big radius). */
export function rbox(w, h, d, soft = false) {
  const mn = Math.min(w, h, d), key = `${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${soft ? 1 : 0}`;
  if (cache.has(key)) return cache.get(key);
  let g;
  if (mn < 0.05) g = new THREE.BoxGeometry(w, h, d);
  else {
    const r = soft ? Math.min(0.09, mn / 2.2) : Math.min(0.018, mn / 3);
    g = new RoundedBoxGeometry(w, h, d, soft ? 3 : 2, r);
  }
  worldUv(g); cache.set(key, g); return g;
}
