import { buildFlat } from './build-flat.js';
import { validateLayout } from './schema.js';

const loaders = import.meta.glob('./layouts/*.json');
const cache = new Map();

/** Lazily loads + builds the flat for a zone. Only one built flat is kept alive. */
export const flats = {
  current: null, zone: null, pending: null,
  want: null,
  async ensure(zone) {
    this.want = zone;
    if (this.zone === zone && this.current) return this.current;
    if (this.pending && this.pending.zone === zone) return this.pending.promise;
    const promise = (async () => {
      const path = `./layouts/${zone}.json`;
      if (!loaders[path]) throw new Error('no layout for ' + zone);
      if (!cache.has(zone)) cache.set(zone, (await loaders[path]()).default);
      const layout = cache.get(zone);
      const errs = validateLayout(layout);
      if (errs.length) console.warn('layout issues', zone, errs);
      if (this.want !== zone) return this.current; // a newer zone was requested
      const built = buildFlat(layout);
      const old = this.current; this.current = built; this.zone = zone;
      if (old) { old.group.parent?.remove(old.group); old.dispose(); }
      this.listeners.forEach(f => f(built, zone));
      return built;
    })();
    this.pending = { zone, promise };
    try { return await promise; } finally { if (this.pending && this.pending.zone === zone) this.pending = null; }
  },
  listeners: [],
  onChange(fn) { this.listeners.push(fn); }
};
