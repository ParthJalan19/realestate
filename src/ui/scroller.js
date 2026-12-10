let lenis = null, ranges = {};
export const lockScroll = on => { if (lenis) on ? lenis.stop() : lenis.start(); else document.documentElement.style.overflow = on ? 'hidden' : ''; };
export const bindScroller = l => { lenis = l; };
export const setRanges = r => { ranges = r; };
export const getRanges = () => ranges;
/** Smooth-scroll to a point inside an act (frac 0..1). */
export function goToAct(id, frac = 0, immediate = false) {
  const r = ranges[id]; if (!r) return;
  const y = Math.round(r[0] + (r[1] - r[0]) * frac) + 1;
  if (lenis) lenis.scrollTo(y, { duration: immediate ? 0 : 1.6, immediate });
  else window.scrollTo({ top: y, behavior: immediate ? 'auto' : 'smooth' });
}
