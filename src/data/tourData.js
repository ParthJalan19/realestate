// The Aurelia Residences — Tour data, collections, rooms, plans & lighting presets.

export const PROJECT = {
  name: 'The Aurelia Residences',
  storeys: 71,
};

const r = (x1, y1, x2, y2) => `${x1},${y1} ${x2},${y1} ${x2},${y2} ${x1},${y2}`;

export const LIGHTING_MODES = [
  { id: 'day', label: 'Day', desc: 'Crisp daylight' },
  { id: 'evening', label: 'Evening', desc: 'Golden hour' },
  { id: 'night', label: 'Night', desc: 'Illuminated skyline' },
];

// Dedicated Floor Selection Hero View — strictly Architectural_rendering_of_skysc…_9fe0e918.png
export const HERO_TOWER = {
  label: 'The Aurelia Tower · Floor Selection',
  day: 't-rear',
  evening: 't-rear-evening',
  night: 't-rear-night',
  shaft: { x1: 576, x2: 800, yTop: 120, yBot: 604, lobbyY2: 682 },
};

// Complete 8-angle 360° photorealistic orbit in 45° steps — dedicated Day, Evening & Night images for every angle.
export const TOWER_ORBIT = [
  { angle: 0, label: 'Main Elevation · 0°', day: 't-rear', evening: 't-rear-evening', night: 't-rear-night' },
  { angle: 45, label: 'Rear-Left Quarter · 45°', day: 't-rear-q', evening: 't-rear-q-evening', night: 't-rear-q-night' },
  { angle: 90, label: 'West Terraced Podium · 90°', day: 't-side', evening: 't-side-evening', night: 't-side-night' },
  { angle: 135, label: 'Front-Left Boulevard · 135°', day: 't-left', evening: 't-left-evening', night: 't-left-night' },
  { angle: 180, label: 'Grand Entrance Plaza · 180°', day: 't-front', evening: 't-front-evening', night: 't-front-night' },
  { angle: 225, label: 'Front-Right Plaza · 225°', day: 't-orbit-045', evening: 't-orbit-045-evening', night: 't-orbit-045-night' },
  { angle: 270, label: 'East Limestone Podium · 270°', day: 't-orbit-090', evening: 't-orbit-090-evening', night: 't-orbit-090-night' },
  { angle: 315, label: 'Rear-Right Gardens · 315°', day: 't-orbit-135', evening: 't-orbit-135-evening', night: 't-orbit-135-night' },
];

export function panoUrl(panoId) {
  return `/assets/pano/${panoId}.webp`;
}

// Maps each collection & room to its dedicated full-sphere 2:1 equirectangular panorama
export function roomPanoId(floor, roomId) {
  if (floor === 0) {
    return roomId === 'lounge' ? 'lobby-lounge' : 'lobby-main';
  }
  const col = collectionFor(floor).id;
  if (col === 'signature') {
    if (['master-bedroom', 'dressing', 'ensuite', 'bedroom-2', 'bathroom'].includes(roomId)) return 'sig-bedroom';
    if (roomId === 'balcony') return 'sig-balcony';
    return 'sig-living';
  }
  if (col === 'grand') {
    if (['study-lower', 'study-upper', 'pantry', 'guest-ensuite'].includes(roomId)) return 'grand-study';
    if (roomId === 'balcony') return 'grand-balcony';
    return 'grand-living';
  }
  if (col === 'sky') {
    if (['master-bedroom', 'wardrobe', 'spa', 'library'].includes(roomId)) return 'sky-master';
    if (roomId === 'guest-suites') return 'sky-guest';
    if (roomId === 'balcony') return 'sky-balcony';
    return 'sky-living';
  }
  if (['bedroom', 'wellness', 'dressing', 'spa-bath'].includes(roomId)) return 'crown-suite';
  if (roomId === 'terrace') return 'crown-terrace';
  return 'crown-salon';
}

export const COLLECTIONS = [
  { id: 'signature', name: 'Signature Residences', short: 'Signature', from: 1, to: 30, color: '#d4b072' },
  { id: 'grand', name: 'Grand Residences', short: 'Grand', from: 31, to: 40, color: '#e0be80' },
  { id: 'sky', name: 'Sky Residences', short: 'Sky', from: 41, to: 60, color: '#e8cc96' },
  { id: 'crown', name: 'Crown Penthouses', short: 'Crown', from: 61, to: 71, color: '#f3ddb0' },
];

export function collectionFor(floor) {
  if (floor === 0) return { id: 'ground', name: 'Ground Floor · Lobby', short: 'Lobby', color: '#d4b072' };
  return COLLECTIONS.find((c) => floor >= c.from && floor <= c.to) || COLLECTIONS[0];
}

export const pad2 = (n) => String(n).padStart(2, '0');
export const floorLabel = (f) => (f === 0 ? 'Ground Floor' : `Floor ${pad2(f)}`);
export const floorShort = (f) => (f === 0 ? 'G' : pad2(f));

export function assetUrl(id, forceFull = false) {
  if (!id) return '';
  if (id === '__test-pano') return '/assets/test/pano-test-grid.jpg';
  const isSmall = typeof window !== 'undefined' && window.innerWidth <= 768;
  const useSm = !forceFull && isSmall && !id.endsWith('plan');
  return `/assets/img/${id}${useSm ? '-sm' : ''}.webp`;
}

export const RESIDENCES = {
  signature: {
    plan: {
      asset: 's-plan',
      title: 'Signature Residence – typical plan',
      drawnFor: [10, 10],
      drawingLabel: 'Drawing: Floor 10 typical plan',
      status: 'Plan as supplied',
    },
    imageryNote: 'Signature collection renders (Floors 01–30 typical)',
    overviewImage: 's-wide',
    arrival: {
      asset: 'arr-signature',
      caption: 'Outside the balcony, looking in through the living-room glazing.',
      focus: { x: 0.5, y: 0.45 },
    },
    entry: {
      mode: 'balcony-door',
      label: 'Through the balcony door',
      note: 'The plan connects the balcony directly to the open-plan living/dining room.',
      steps: [{ asset: 's-door', caption: 'Stepping inside through the balcony glazing', focus: { x: 0.45, y: 0.5 } }],
      hotspot: r(820, 225, 875, 262),
    },
    rooms: [
      { id: 'living', name: 'Living', views: ['s-living', 's-living2'], hotspot: '525,245 760,245 760,420 690,420 690,600 525,600' },
      { id: 'dining', name: 'Dining', views: ['s-dining', 's-wide'], hotspot: r(760, 245, 890, 420) },
      { id: 'kitchen', name: 'Kitchen', views: ['s-kitchen', 's-kitchen2'], hotspot: r(690, 420, 940, 600) },
      { id: 'bedroom-2', name: 'Bedroom 2', views: ['s-bed2'], hotspot: r(905, 245, 1105, 420) },
      { id: 'bathroom', name: 'Bathroom', views: ['s-bath', 's-bath2'], hotspot: r(945, 420, 1105, 600) },
      { id: 'master-bedroom', name: 'Master bedroom', views: ['s-master'], hotspot: r(265, 245, 520, 430) },
      { id: 'dressing', name: 'Dressing', views: ['s-dress'], hotspot: r(265, 430, 375, 600) },
      { id: 'ensuite', name: 'Ensuite', views: ['s-ensuite'], hotspot: r(375, 430, 520, 600) },
      { id: 'balcony', name: 'Balcony', views: ['s-balc', 's-balc2', 's-balc3', 's-balc4'], hotspot: r(265, 100, 1110, 235) },
    ],
  },

  grand: {
    plan: {
      asset: 'g-plan',
      title: 'Grand Residence plan',
      drawnFor: [31, 40],
      drawingLabel: 'Drawing A-3140-01 · Levels 31–40',
      status: 'Plan as supplied',
    },
    imageryNote: 'Grand collection renders (Levels 31–40)',
    overviewImage: 'g-living2',
    arrival: {
      asset: 'arr-grand',
      caption: 'Exterior preview from the wrap-around balcony, looking into the living area.',
      focus: { x: 0.62, y: 0.52 },
    },
    entry: {
      mode: 'apartment-entrance',
      label: 'Via the residence door',
      note: 'Entering through the private residence door off the core elevator lobby.',
      steps: [{ asset: 'g-entry', caption: 'Residence door from the core elevator lobby', focus: { x: 0.62, y: 0.5 } }],
      hotspot: r(600, 262, 850, 420),
    },
    rooms: [
      { id: 'living', name: 'Living area', views: ['g-living', 'g-living2'], hotspot: '355,262 600,262 600,500 530,500 530,600 355,600' },
      { id: 'study-lower', name: 'Study nook', views: ['g-study-l', 'g-study-l2'], hotspot: r(530, 500, 620, 600) },
      { id: 'study-upper', name: 'Upper study nook', views: ['g-study-u', 'g-study-u2'], hotspot: r(358, 150, 470, 262) },
      { id: 'dining', name: 'Formal dining', views: ['g-dining'], hotspot: r(470, 145, 600, 262) },
      { id: 'kitchen', name: 'Gourmet kitchen', views: ['g-kitchen', 'g-kitchen2'], hotspot: r(600, 140, 845, 262) },
      { id: 'pantry', name: 'Pantry', views: ['g-pantry', 'g-pantry2'], hotspot: r(845, 140, 900, 222) },
      { id: 'guest-ensuite', name: 'Guest ensuite', views: ['g-guestbath'], hotspot: r(898, 110, 975, 272) },
      { id: 'balcony', name: 'Wrap-around balcony', views: ['g-balc', 'g-balc2', 'g-balc3'], hotspot: '205,125 500,72 500,130 352,130 352,612 210,612' },
    ],
  },

  sky: {
    plan: {
      asset: 'k-plan',
      title: 'Sky Residence floor plan',
      drawnFor: [41, 60],
      drawingLabel: 'Drawing: Floors 41–60',
      status: 'Plan as supplied',
    },
    imageryNote: 'Sky collection renders (Floors 41–60)',
    overviewImage: 'k-living2',
    arrival: {
      asset: 'arr-sky',
      caption: 'Exterior preview of the curved private balcony and living-room glazing.',
      focus: { x: 0.66, y: 0.55 },
    },
    entry: {
      mode: 'apartment-entrance',
      label: 'Via the elevator foyer',
      note: 'Entering where the elevator opens into the grand foyer.',
      steps: [{ asset: 'k-foyer', caption: 'Grand foyer beside the elevator core', focus: { x: 0.55, y: 0.55 } }],
      hotspot: r(500, 300, 700, 440),
    },
    rooms: [
      { id: 'living', name: 'Grand living room', views: ['k-living', 'k-living2'], hotspot: r(300, 160, 500, 450) },
      { id: 'dining', name: 'Formal dining', views: ['k-dining'], hotspot: r(505, 170, 590, 290) },
      { id: 'kitchen', name: "Chef's kitchen", views: ['k-kitchen'], hotspot: r(590, 145, 745, 262) },
      { id: 'pantry', name: 'Service pantry', views: ['k-pantry'], hotspot: r(590, 262, 750, 305) },
      { id: 'library', name: 'Study / library', views: ['k-library'], hotspot: r(760, 485, 880, 625) },
      { id: 'guest-suites', name: 'Guest suites', views: ['k-guest', 'k-guest2', 'k-guest3'], hotspot: [r(300, 455, 440, 625), r(515, 485, 700, 625), r(940, 470, 1070, 625)] },
      { id: 'master-bedroom', name: 'Master bedroom', views: ['k-master'], hotspot: r(890, 145, 1070, 300) },
      { id: 'wardrobe', name: 'Walk-in wardrobe', views: ['k-wardrobe'], hotspot: r(850, 300, 940, 465) },
      { id: 'spa', name: 'Master spa suite', views: ['k-spa'], hotspot: r(940, 300, 1070, 465) },
      { id: 'balcony', name: 'Private balcony', views: ['k-balc', 'k-balc2'], hotspot: '300,132 240,165 200,260 196,400 215,530 260,600 300,625' },
    ],
  },

  crown: {
    plan: {
      asset: 'c-plan',
      title: 'Crown Penthouse – lower level',
      drawnFor: [61, 61],
      drawingLabel: 'Drawing: Lower level / Floor 61 (Levels 61–71)',
      status: 'Plan as supplied',
    },
    imageryNote: 'Crown Penthouse renders (Levels 61–71)',
    overviewImage: 'c-salon',
    arrival: {
      asset: 'arr-crown',
      caption: 'Exterior preview from the pool terrace, looking into the grand salon.',
      focus: { x: 0.55, y: 0.52 },
    },
    entry: {
      mode: 'apartment-entrance',
      label: 'Via the private lift lobby',
      note: 'Arriving directly via the penthouse private lift lobby.',
      steps: [{ asset: 'c-lift', caption: 'Private lift lobby and stair circulation', focus: { x: 0.5, y: 0.5 } }],
      hotspot: r(600, 455, 760, 495),
    },
    rooms: [
      { id: 'stair-hall', name: 'Double-height stair hall', views: ['c-stair'], hotspot: r(490, 315, 760, 455) },
      { id: 'salon', name: 'Grand salon', views: ['c-salon', 'c-salon2'], hotspot: r(290, 290, 490, 490) },
      { id: 'dining', name: 'Dining room', views: ['c-dining'], hotspot: r(285, 495, 415, 605) },
      { id: 'kitchen', name: "Chef's kitchen", views: ['c-kitchen', 'c-kitchen2'], hotspot: r(415, 495, 700, 605) },
      { id: 'pantry', name: 'Pantry', views: ['c-pantry'], hotspot: r(700, 540, 765, 605) },
      { id: 'bedroom', name: 'Bedroom suite', views: ['c-bed'], hotspot: r(840, 160, 985, 290) },
      { id: 'wellness', name: 'Fitness / wellness', views: ['c-wellness'], hotspot: r(985, 160, 1075, 290) },
      { id: 'dressing', name: 'His & hers dressing', views: ['c-dress'], hotspot: r(965, 315, 1045, 445) },
      { id: 'spa-bath', name: 'Spa bathroom', views: ['c-spa'], hotspot: r(1045, 300, 1190, 460) },
      { id: 'terrace', name: 'Terrace & pool', views: ['c-terrace', 'c-terrace2', 'c-terrace3', 'c-terrace4'], hotspot: '125,130 290,130 290,620 140,620' },
    ],
  },
};

export const LOBBY = {
  plan: {
    asset: 'l-plan',
    title: 'Ground-floor lobby',
    drawingLabel: 'Ground-floor lobby — concept layout',
    status: 'Concept layout (per drawing title)',
  },
  imageryNote: 'Lobby concept renders',
  overviewImage: 'l-hero2',
  rooms: [
    { id: 'main-entrance', name: 'Main entrance', views: ['t-entrance'], hotspot: r(640, 560, 735, 655) },
    { id: 'vestibule', name: 'Entrance vestibule', views: ['l-doors', 'l-entry-out'], hotspot: r(600, 520, 780, 580) },
    { id: 'lobby-hero', name: 'Lobby', views: ['l-hero', 'l-hero2'], hotspot: r(485, 360, 840, 560) },
    { id: 'reception', name: 'Reception', views: ['l-reception', 'l-reception2'], hotspot: r(175, 340, 485, 575) },
    { id: 'mail-room', name: 'Mail room', views: ['l-mail'], hotspot: r(170, 155, 305, 335) },
    { id: 'lounge', name: "Residents' lounge", views: ['l-lounge', 'l-lounge2'], hotspot: r(840, 410, 1215, 575) },
    { id: 'lift-approach', name: 'Lift approach', views: ['l-liftapp', 'l-liftapp2'], hotspot: r(655, 355, 1040, 410) },
    { id: 'lift-hall', name: 'Lift hall', views: ['l-lifthall'], hotspot: r(785, 170, 1035, 360) },
  ],
};

export function buildChapters(floor) {
  const col = collectionFor(floor);
  const chapters = [
    { id: 'intro', kind: 'intro', title: PROJECT.name, weight: 0.9 },
    { id: 'tower', kind: 'tower', title: '3D Tower & Floor Selection', weight: 1.25 },
  ];

  if (floor === 0) {
    chapters.push({ id: 'ascent', kind: 'ascent', title: 'Approach to Main Entrance', weight: 1.0, floor: 0, col });
    LOBBY.rooms.forEach((room) => {
      chapters.push({ id: room.id, kind: 'room', title: room.name, weight: 0.95, room, isLobby: true, col });
    });
    chapters.push({ id: 'overview', kind: 'overview', title: 'Ground-floor lobby plan', weight: 1.2, isLobby: true, col });
  } else {
    const res = RESIDENCES[col.id];
    chapters.push({ id: 'ascent', kind: 'ascent', title: `Ascent to ${floorLabel(floor)}`, weight: 1.2, floor, col, res });
    chapters.push({ id: 'arrival', kind: 'arrival', title: `${floorLabel(floor)} · Exterior arrival`, weight: 1.0, floor, col, res });
    res.entry.steps.forEach((step, idx) => {
      chapters.push({
        id: idx === 0 ? 'entry' : `entry-${idx}`,
        kind: 'entry',
        title: res.entry.label,
        weight: 0.95, floor, col, res, step,
      });
    });
    res.rooms.forEach((room) => {
      chapters.push({ id: room.id, kind: 'room', title: room.name, weight: 0.95, floor, col, res, room });
    });
    chapters.push({ id: 'overview', kind: 'overview', title: 'Entire residence', weight: 1.25, floor, col, res });
  }

  const totalWeight = chapters.reduce((s, c) => s + c.weight, 0);
  let acc = 0;
  chapters.forEach((c, i) => {
    c.index = i;
    c.start = acc / totalWeight;
    acc += c.weight;
    c.end = acc / totalWeight;
  });
  return chapters;
}
