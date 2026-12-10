export const MAX_FLOOR = 71;
export const DEFAULT_FLOOR = { lobby: 0, signature: 10, grand: 35, sky: 50, crown: 61 };
const RANGE = { lobby: [0, 0], signature: [1, 30], grand: [31, 40], sky: [41, 60], crown: [61, 71] };

export const clampFloor = f => Math.max(0, Math.min(MAX_FLOOR, Math.round(Number.isFinite(+f) ? +f : 0)));

/** Which residence type lives on floor f. */
export function floorToZone(f) {
  f = clampFloor(f);
  if (f <= 0) return 'lobby';
  if (f <= 30) return 'signature';
  if (f <= 40) return 'grand';
  if (f <= 60) return 'sky';
  return 'crown';
}
/** Keep the current floor if it is in the zone, otherwise use the zone's default floor. */
export function floorForZone(zone, current) {
  const r = RANGE[zone]; if (!r) return DEFAULT_FLOOR.signature;
  return current >= r[0] && current <= r[1] ? current : DEFAULT_FLOOR[zone];
}
export const floorLabel = f => (clampFloor(f) === 0 ? 'Ground' : `Floor ${String(clampFloor(f)).padStart(2, '0')}`);
