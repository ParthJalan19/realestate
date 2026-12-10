const state = { floor: 10, theme: 'ivory', wall: null, glass: 'blue', spin: false, light: 'warm', time: 'day', zone: 'signature', room: null, act: 'hero', photo: false, render: false, ext: false, hoverZone: null };
const subs = new Set();
export const store = {
  get: () => state,
  set(patch) {
    let changed = false;
    for (const k in patch) if (state[k] !== patch[k]) { state[k] = patch[k]; changed = true; }
    if (changed) subs.forEach(f => f(state, patch));
  },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); }
};
