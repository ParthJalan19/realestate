import { KEYS } from './asset-keys.js';
const SET = new Set(KEYS);
/** URL of an optimized render, or null when the key is unknown. */
export function assetUrl(key, small = false) {
  if (!key || !SET.has(key)) return null;
  return `/img/${key}${small ? '-sm' : ''}.webp`;
}
