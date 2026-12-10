import { assetUrl } from '../assets.js';

/** Copy per zone. Facts come from the supplied floor plans only. */
export const ZONES = {
  lobby: { id: 'lobby', name: 'Ground Lobby', floors: 'Ground', card: 'l-hero', note: 'A walkable concept layout of the arrival lobby: reception, resident lounge and the lift hall.', concept: true },
  signature: { id: 'signature', name: 'Signature Residences', floors: 'Floors 01 – 30', card: 'arr-signature', note: 'Typical Floor 10 plan: open-plan living and dining, kitchen, master bedroom with ensuite and walk-in wardrobe, a second bedroom, and an 8 m balcony.' },
  grand: { id: 'grand', name: 'Grand Residences', floors: 'Floors 31 – 40', card: 'arr-grand', note: 'Level 31–40 plan: entered from the elevator lobby, with formal living and dining, gourmet kitchen, study nooks and guest ensuite.' },
  sky: { id: 'sky', name: 'Sky Residences', floors: 'Floors 41 – 60', card: 'arr-sky', note: 'Floors 41–60 plan: grand living room, chef\'s kitchen, master spa suite, guest suites, study and a curved private balcony.' },
  crown: { id: 'crown', name: 'Crown Penthouses', floors: 'Floors 61 – 71', card: 'arr-crown', note: 'Lower level of the Crown plan: private lift lobby, grand salon, dining, kitchen, wellness room and a terrace with an infinity pool.' }
};
export const ZONE_ORDER = ['lobby', 'signature', 'grand', 'sky', 'crown'];
export const cardImage = id => assetUrl(ZONES[id].card, true);
