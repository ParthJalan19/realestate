import * as THREE from 'three';

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => t * t * (3 - 2 * t);
export const ease = t => 1 - Math.pow(1 - clamp(t), 3);
/** Scroll fraction (0..1 of the inside act) for tour stop i of n; keeps stops clear of the transition veil. */
export const stopFrac = (i, n) => (n > 1 ? 0.12 + (0.76 * i) / (n - 1) : 0.5 * 0 + 0.12);
/** Inverse: act progress t -> 0..1 across the tour. */
export const tFromFrac = t => Math.min(1, Math.max(0, (t - 0.12) / 0.76));
export const damp = (k, dt) => 1 - Math.exp(-k * Math.min(dt, 0.1));
export function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

/** Place camera on a sphere around (tx,ty,tz). az 0 = +z axis. */
export function orbit(camera, tx, ty, tz, r, az, el) {
  camera.position.set(tx + Math.sin(az) * Math.cos(el) * r, ty + Math.sin(el) * r, tz + Math.cos(az) * Math.cos(el) * r);
  camera.lookAt(tx, ty, tz);
}

/** Pointer drag on the canvas. Calls onDrag(dx, dy, pointerType). Returns disposer. */
export function makeDrag(canvas, onDrag, onEnd) {
  let down = false, lx = 0, ly = 0;
  const pd = e => { down = true; lx = e.clientX; ly = e.clientY; canvas.classList.add('dragging'); canvas.setPointerCapture?.(e.pointerId); };
  const pm = e => { if (!down) return; onDrag(e.clientX - lx, e.clientY - ly, e.pointerType); lx = e.clientX; ly = e.clientY; };
  const pu = () => { if (!down) return; down = false; canvas.classList.remove('dragging'); onEnd && onEnd(); };
  canvas.addEventListener('pointerdown', pd); canvas.addEventListener('pointermove', pm);
  canvas.addEventListener('pointerup', pu); canvas.addEventListener('pointercancel', pu);
  return () => { canvas.removeEventListener('pointerdown', pd); canvas.removeEventListener('pointermove', pm); canvas.removeEventListener('pointerup', pu); canvas.removeEventListener('pointercancel', pu); };
}

/** Project a world point to CSS pixels; returns null when behind the camera. */
const _v = new THREE.Vector3();
export function project(camera, x, y, z, w, h) {
  _v.set(x, y, z).project(camera);
  if (_v.z > 1 || _v.z < -1) return null;
  return { x: (_v.x * 0.5 + 0.5) * w, y: (-_v.y * 0.5 + 0.5) * h };
}

export function disposeTree(obj) {
  obj.traverse(o => { if (o.geometry) o.geometry.dispose(); });
}
