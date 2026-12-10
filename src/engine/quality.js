/** Pick render quality from the environment. */
export function getQuality(env = {}) {
  const mobile = !!env.mobile, dpr = env.dpr || 1;
  if (mobile) return { tier: 'mobile', pixelRatio: Math.min(dpr, 1.5), shadows: false, antialias: true };
  return { tier: 'desktop', pixelRatio: Math.min(dpr, 2), shadows: true, antialias: true };
}
export function detectEnv() {
  const mobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  return { mobile, dpr: devicePixelRatio || 1 };
}
