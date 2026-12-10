import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Collapse every Mesh under `group` into one Mesh per (material, shadow flags).
 * Hundreds of small boxes become a handful of draw calls. Geometry is baked in the group's local space,
 * so the group can still be moved, scaled or toggled afterwards. Materials stay shared (themes still recolour them).
 */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), rel = new THREE.Matrix4();
  const buckets = new Map(), old = [];
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    rel.multiplyMatrices(inv, o.matrixWorld);
    let g = o.geometry.clone().applyMatrix4(rel);
    if (g.index) g = g.toNonIndexed();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'uv') g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((g.attributes.position.count) * 2), 2));
    const key = `${o.material.uuid}|${o.castShadow ? 1 : 0}${o.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, cast: o.castShadow, recv: o.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g); old.push(o);
  });
  for (const o of old) { o.parent && o.parent.remove(o); o.geometry.dispose(); }
  // drop now-empty subgroups so the hierarchy stays flat
  for (const child of [...group.children]) if (child.isGroup && child.children.length === 0) group.remove(child);
  let meshes = 0;
  for (const b of buckets.values()) {
    const merged = mergeGeometries(b.geos, false); b.geos.forEach(g => g.dispose());
    if (!merged) continue;
    const m = new THREE.Mesh(merged, b.mat); m.castShadow = b.cast; m.receiveShadow = b.recv; m.matrixAutoUpdate = false; group.add(m); meshes++;
  }
  return meshes;
}
