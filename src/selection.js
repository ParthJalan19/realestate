import { store } from './store.js';
import { clampFloor, floorToZone, floorForZone } from './data/floors.js';

/** Select a floor 0..71; the residence type follows from the floor. */
export function selectFloor(f) {
  const floor = clampFloor(f);
  store.set({ floor, zone: floorToZone(floor) });
}
/** Select a residence type; keeps the current floor when it already belongs to the type. */
export function selectZone(zone) {
  const floor = floorForZone(zone, store.get().floor);
  store.set({ floor, zone });
}
