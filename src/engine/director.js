/**
 * Maps the scroll position (px) onto acts. Each act = {id, start, end, scene, veil?}.
 * Scene = {mount(ctx), update(t, ctx, act), unmount(ctx)}. Consecutive acts that
 * share a scene object keep it mounted.
 */
export class Director {
  constructor(ctx) { this.ctx = ctx; this.acts = []; this.current = null; this.mounted = null; this.listeners = []; }
  register(act) { this.acts.push(act); }
  setRanges(ranges) { // {id:[start,end]}
    for (const a of this.acts) if (ranges[a.id]) [a.start, a.end] = ranges[a.id];
  }
  onChange(fn) { this.listeners.push(fn); }
  find(y) {
    let hit = this.acts[0];
    for (const a of this.acts) if (y >= a.start) hit = a;
    return hit;
  }
  update(y, time = 0) {
    const act = this.find(y);
    if (!act) return;
    if (act !== this.current) {
      if (this.mounted && this.mounted !== act.scene) { this.mounted.unmount(this.ctx); this.mounted = null; }
      if (!this.mounted) { act.scene.mount(this.ctx); this.mounted = act.scene; }
      this.current = act;
      this.listeners.forEach(f => f(act));
    }
    const t = Math.min(1, Math.max(0, (y - act.start) / Math.max(1, act.end - act.start)));
    act.scene.update(t, this.ctx, act, time);
    return { act, t };
  }
}
