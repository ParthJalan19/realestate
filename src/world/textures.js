import * as THREE from 'three';

/** Procedural photographic-style textures (canvas). Every function returns null outside a browser so tests can run in node. */
const hasDom = () => typeof document !== 'undefined';
export const lcg = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** Per-pixel grain: adds +-amount luminance noise on top of what is already drawn. */
function grain(ctx, w, h, amount, seed = 1, x0 = 0, y0 = 0, rw = w, rh = h) {
  const r = lcg(seed), img = ctx.getImageData(x0, y0, rw, rh), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 2 * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, x0, y0);
}

const finish = (c, { srgb = true, repeat = true, aniso = 16 } = {}) => {
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

/* ------------------------------------------------------------------ tower curtain wall */

export const FACADE = { tileW: 7.2, tileH: 14.4, floors: 4 }; // one texture = 7.2 m wide x 4 floors (14.4 m) tall

/**
 * Curtain wall modelled on the supplied renders: floor-to-ceiling glass in pairs, dark aluminium
 * panels, thin mullions, a sill and head band per floor, and a board-marked concrete slab edge.
 * Returns { map, orm } (colour + packed occlusion/roughness/metalness).
 */
export function facadeTextures() {
  if (!hasDom()) return { map: null, orm: null };
  const PPM = 142, W = Math.round(FACADE.tileW * PPM), FH = Math.round(3.6 * PPM), H = FH * FACADE.floors;
  const col = canvas(W, H), cx = col.getContext('2d'), orm = canvas(W, H), ox = orm.getContext('2d');
  const r = lcg(11), m = v => Math.round(v * PPM);
  ox.fillStyle = 'rgb(255,128,0)'; ox.fillRect(0, 0, W, H);
  const rect = (x, y, w, h, c, o) => { cx.fillStyle = c; cx.fillRect(x, y, w, h); if (o) { ox.fillStyle = o; ox.fillRect(x, y, w, h); } };

  for (let f = 0; f < FACADE.floors; f++) {
    const y0 = f * FH, slabH = m(0.45), sillH = m(0.2), headH = m(0.35);
    const gTop = y0 + headH, gBot = y0 + FH - slabH - sillH;
    // dark anodised aluminium base (full tile), with faint brushed grain
    rect(0, y0, W, FH, '#2a2e32', 'rgb(255,110,170)');
    // concrete slab edge at the bottom of each floor
    const sg = cx.createLinearGradient(0, y0 + FH - slabH, 0, y0 + FH); sg.addColorStop(0, '#a8a8a4'); sg.addColorStop(1, '#8e8e8a');
    cx.fillStyle = sg; cx.fillRect(0, y0 + FH - slabH, W, slabH); ox.fillStyle = 'rgb(255,235,0)'; ox.fillRect(0, y0 + FH - slabH, W, slabH);
    cx.fillStyle = 'rgba(255,255,255,.35)'; cx.fillRect(0, y0 + FH - slabH, W, 2); cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(0, y0 + FH - 2, W, 2);
    // two glass bays per floor
    for (const [bx, bw] of [[0.6, 2.9], [3.7, 2.9]]) {
      const x = m(bx), w = m(bw), h = gBot - gTop, k = r() * 14 - 7;
      const g = cx.createLinearGradient(0, gTop, 0, gBot);
      const tint = r(); // 0 = sky reflection, 1 = darker interior
      g.addColorStop(0, `rgb(${96 + k + tint * 10},${128 + k + tint * 8},${150 + k})`);
      g.addColorStop(0.45, `rgb(${58 + k},${82 + k},${98 + k})`);
      g.addColorStop(1, `rgb(${30 + k},${44 + k},${54 + k})`);
      cx.fillStyle = g; cx.fillRect(x, gTop, w, h);
      // interior ceiling shadow + warm room glow near floor
      const ig = cx.createLinearGradient(0, gTop, 0, gBot); ig.addColorStop(0, 'rgba(10,14,18,.55)'); ig.addColorStop(0.18, 'rgba(10,14,18,0)'); ig.addColorStop(1, 'rgba(210,190,150,.10)');
      cx.fillStyle = ig; cx.fillRect(x, gTop, w, h);
      // blinds / curtains on roughly one pane in three
      if (r() < 0.34) { const bw2 = w * (0.35 + r() * 0.5), left = r() < 0.5; cx.fillStyle = `rgba(${200 + r() * 30},${192 + r() * 25},${176 + r() * 25},${0.55 + r() * 0.25})`; cx.fillRect(left ? x : x + w - bw2, gTop, bw2, h * (0.4 + r() * 0.6)); }
      // distant-building / sky reflection streaks
      cx.save(); cx.beginPath(); cx.rect(x, gTop, w, h); cx.clip();
      for (let s = 0; s < 3; s++) { const sx = x + r() * w, sw = w * (0.06 + r() * 0.16); cx.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.1})`; cx.beginPath(); cx.moveTo(sx, gTop); cx.lineTo(sx + sw, gTop); cx.lineTo(sx + sw - h * 0.25, gBot); cx.lineTo(sx - h * 0.25, gBot); cx.fill(); }
      cx.restore();
      // frame highlight line (top edge catches light)
      cx.fillStyle = 'rgba(255,255,255,.28)'; cx.fillRect(x, gTop, w, 2); cx.fillStyle = 'rgba(0,0,0,.5)'; cx.fillRect(x, gBot - 2, w, 2);
      ox.fillStyle = 'rgb(255,22,70)'; ox.fillRect(x, gTop, w, h); // glass: smooth, mildly metallic for strong reflections
    }
    // central mullion highlight
    rect(m(3.5), gTop, m(0.2), gBot - gTop, '#3a4046', 'rgb(255,90,200)');
    cx.fillStyle = 'rgba(255,255,255,.18)'; cx.fillRect(m(3.5), gTop, 1, gBot - gTop);
    // sill panel just above the slab
    rect(0, gBot, W, sillH, '#33383d', 'rgb(255,100,190)');
    cx.fillStyle = 'rgba(255,255,255,.2)'; cx.fillRect(0, gBot, W, 1);
  }
  grain(cx, W, H, 7, 3);
  return { map: finish(col), orm: finish(orm, { srgb: false }) };
}

/** Lit-window mask: warm rectangles, aligned to the facade bays, for evening glow. */
export function litWindowsTexture(kind = 'city') {
  if (!hasDom()) return null;
  const tower = kind === 'tower', CW = tower ? 64 : 32, CH = tower ? 64 : 64, NU = tower ? 16 : 32, NV = 8, c = canvas(CW * NU, CH * NV), x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
  const r = lcg(7), tones = ['#ffcf8a', '#ffe0b0', '#ffd9a0', '#cfe0ff', '#ffbf70'];
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) if (r() < 0.42) {
    x.fillStyle = tones[Math.floor(r() * tones.length)]; x.globalAlpha = 0.55 + r() * 0.45;
    if (tower) { const a = i % 2 === 0 ? [0.17, 0.97] : [0.03, 0.83]; x.fillRect(i * CW + a[0] * CW, j * CH + 0.1 * CH, (a[1] - a[0]) * CW, 0.72 * CH); }
    else x.fillRect(i * CW + 3, j * CH + 8, CW - 6, CH - 22);
  }
  const t = finish(c, { aniso: 4 }); t.repeat.set(1 / 8, 1 / 8); return t;
}

/* ------------------------------------------------------------------ concrete / stone / asphalt */

/** Board-formed architectural concrete: horizontal shuttering lines, tie holes, rain streaks, speckle. Mid grey so the theme tint multiplies it. */
export function concreteTexture({ size = 512, base = 196 } = {}) {
  if (!hasDom()) return null;
  const c = canvas(size, size), x = c.getContext('2d'), r = lcg(23);
  x.fillStyle = `rgb(${base},${base - 1},${base - 4})`; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 28; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.05})`; x.fillRect(0, r() * size, size, 4 + r() * 18); } // pour variation
  for (let y = 0; y < size; y += size / 8) { x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, y, size, 1.5); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, y + 1.5, size, 1); }
  for (let i = 0; i < 60; i++) { const sx = r() * size, g = x.createLinearGradient(0, 0, 0, size); g.addColorStop(0, 'rgba(60,55,45,0)'); g.addColorStop(0.5, `rgba(60,55,45,${0.04 + r() * 0.06})`); g.addColorStop(1, 'rgba(60,55,45,0)'); x.fillStyle = g; x.fillRect(sx, 0, 1 + r() * 3, size); } // rain streaks
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(0,0,0,${0.06 + r() * 0.16})`; const s = 0.6 + r() * 1.6; x.fillRect(r() * size, r() * size, s, s); } // pores
  grain(x, size, size, 9, 5);
  return finish(c);
}

/** Gravel / bitumen roof membrane. */
export function roofTexture() {
  if (!hasDom()) return null;
  const c = canvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#8b8a86'; x.fillRect(0, 0, 256, 256);
  const r = lcg(41); for (let i = 0; i < 1400; i++) { const v = 90 + r() * 90; x.fillStyle = `rgba(${v},${v},${v - 4},.5)`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5); }
  grain(x, 256, 256, 8, 9); return finish(c);
}

/* ------------------------------------------------------------------ neighbour building tiles (4 bays x 1 floor, 256 px) */

const bayRect = (i, x0, w) => [i * 64 + x0, w];
export function buildingTile(kind) {
  if (!hasDom()) return null;
  const S = 256, c = canvas(S, S), x = c.getContext('2d'), r = lcg(kind === 'brick' ? 3 : kind === 'resid' ? 5 : 8);
  if (kind === 'office') {
    x.fillStyle = '#8b959b'; x.fillRect(0, 0, S, S); // aluminium frame
    for (let i = 0; i < 4; i++) {
      const [bx, bw] = bayRect(i, 2.5, 59), k = r() * 18 - 9, g = x.createLinearGradient(0, 12, 0, 190);
      g.addColorStop(0, `rgb(${112 + k},${146 + k},${168 + k})`); g.addColorStop(0.5, `rgb(${70 + k},${98 + k},${116 + k})`); g.addColorStop(1, `rgb(${44 + k},${62 + k},${74 + k})`);
      x.fillStyle = g; x.fillRect(bx, 12, bw, 178);
      x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(bx + 10, 12); x.lineTo(bx + 30, 12); x.lineTo(bx + 8, 190); x.lineTo(bx - 12, 190); x.fill();
      if (r() < 0.3) { x.fillStyle = 'rgba(214,206,190,.5)'; x.fillRect(bx, 12, bw, 40 + r() * 100); }
    }
    x.fillStyle = '#5d676d'; x.fillRect(0, 196, S, 60); x.fillStyle = '#c3c8ca'; x.fillRect(0, 190, S, 6); // spandrel + slab edge
    x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 252, S, 4);
  } else if (kind === 'resid') {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, S, S);
    for (let i = 0; i < 4; i++) {
      const [bx] = bayRect(i, 0, 64);
      x.fillStyle = '#34444f'; x.fillRect(bx + 12, 38, 40, 120); // window
      x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(bx + 12, 38, 40, 40);
      x.fillStyle = '#e9e9e6'; x.fillRect(bx + 9, 34, 46, 5); x.fillRect(bx + 9, 158, 46, 7); x.fillRect(bx + 31, 38, 2, 120); // lintel, sill, mullion
      if (i % 2 === 0) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(bx + 2, 176, 60, 8); x.fillStyle = 'rgba(30,38,46,.55)'; x.fillRect(bx + 2, 184, 60, 26); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(bx + 2, 184, 60, 2); } // balcony slab + glass rail
    }
    x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(0, 250, S, 4);
  } else { // brick
    x.fillStyle = '#d6d6d3'; x.fillRect(0, 0, S, S);
    const bh = 6, bw = 24; for (let y = 0, row = 0; y < S; y += bh, row++) for (let xx = row % 2 ? -bw / 2 : 0; xx < S; xx += bw) { const v = 190 + r() * 55; x.fillStyle = `rgb(${v},${v - 4},${v - 8})`; x.fillRect(xx + 1, y + 1, bw - 2, bh - 2); }
    for (let i = 0; i < 4; i++) {
      const [bx] = bayRect(i, 0, 64);
      x.fillStyle = '#2f3d47'; x.fillRect(bx + 16, 46, 32, 112); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(bx + 16, 46, 32, 34);
      x.fillStyle = '#ecebe7'; x.fillRect(bx + 12, 40, 40, 7); x.fillRect(bx + 12, 158, 40, 8); x.fillStyle = '#44525b'; x.fillRect(bx + 31, 46, 2, 112);
    }
  }
  grain(x, S, S, 6, 2);
  return finish(c, { aniso: 8 });
}

/* ------------------------------------------------------------------ sky */

/** Soft, layered cumulus puff (alpha sprite) with a flat-ish shaded base. */
export function cloudTexture() {
  if (!hasDom()) return null;
  const W = 512, H = 256, c = canvas(W, H), x = c.getContext('2d'), r = lcg(9);
  for (let i = 0; i < 90; i++) {
    const t = r(), cx = 90 + t * 332, cy = 150 - Math.sin(t * Math.PI) * (30 + r() * 40) + r() * 14, rad = 14 + r() * 40 * (0.5 + Math.sin(t * Math.PI)), g = x.createRadialGradient(cx, cy - rad * 0.2, 0, cx, cy, rad);
    const shade = Math.min(1, (cy - 70) / 120); // lower puffs a touch greyer
    g.addColorStop(0, `rgba(255,255,255,${0.5})`); g.addColorStop(0.55, `rgba(${250 - shade * 28},${252 - shade * 26},${255 - shade * 18},.28)`); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ------------------------------------------------------------------ vegetation */

/** Leaf-cluster sprite sheet: many small leaves with midribs on a transparent ground, for alpha-tested foliage cards. */
export function leafTexture() {
  if (!hasDom()) return null;
  const S = 256, c = canvas(S, S), x = c.getContext('2d'), r = lcg(77);
  for (let i = 0; i < 520; i++) {
    const px = S * (0.08 + r() * 0.84), py = S * (0.08 + r() * 0.84), ang = r() * 6.28, len = 10 + r() * 14, wid = len * (0.36 + r() * 0.14), dpt = Math.hypot(px - S / 2, py - S / 2) / (S * 0.5), l = 14 + r() * 26 + dpt * 14, h = 78 + r() * 30;
    x.save(); x.translate(px, py); x.rotate(ang);
    x.fillStyle = `hsl(${h},${38 + r() * 20}%,${l}%)`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.5, -wid, len, 0); x.quadraticCurveTo(len * 0.5, wid, 0, 0); x.fill();
    x.strokeStyle = `hsla(${h + 12},30%,${l + 20}%,.55)`; x.lineWidth = 0.7; x.beginPath(); x.moveTo(0, 0); x.lineTo(len * 0.9, 0); x.stroke();
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

/** Tree crown made of crossed foliage cards inside a lumpy ellipsoid. Normals point outward so the crown shades like a solid mass. Unit radius. */
export function leafCrownGeometry(cards = 64, seed = 5) {
  const r = lcg(seed), pos = [], nrm = [], uv = [], idx = [], col = [];
  for (let i = 0; i < cards; i++) {
    const u = r() * 2 - 1, th = r() * 6.28, rad = Math.sqrt(1 - u * u) * (0.35 + r() * 0.65) , cx = Math.cos(th) * rad * 0.95, cy = u * 0.8 + 0.05, cz = Math.sin(th) * rad * 0.95;
    const s = 0.5 + r() * 0.35, yaw = r() * 6.28, tilt = (r() - 0.5) * 1.2, cyw = Math.cos(yaw), syw = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
    const n = new THREE.Vector3(cx, cy * 1.2, cz).normalize(), o = pos.length / 3;
    for (const [qx, qy, qu, qv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) {
      const lx = qx * s, ly = qy * s * ct, lz = qy * s * st; // tilted card plane
      pos.push(cx + lx * cyw - lz * syw, cy + ly, cz + lx * syw + lz * cyw); nrm.push(n.x, n.y, n.z); uv.push(qu, qv); { const sh = Math.min(1, Math.max(0.42, 0.52 + 0.5 * (cy + 0.8) / 1.6 + (r() - 0.5) * 0.1)); col.push(sh, sh, sh); }
    }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}

/** Fine speckle used as a bump map on large ground planes. */
export function groundDetailTexture() {
  if (!hasDom()) return null;
  const c = canvas(256, 256), x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
  const r = lcg(61); for (let i = 0; i < 2600; i++) { const v = 60 + r() * 140; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2); }
  return finish(c, { srgb: false, aniso: 8 });
}

/* ------------------------------------------------------------------ stone-and-glass facade (matches the supplied renders) */

/**
 * Warm grey stone fins with narrow glazed bays between them, as on the supplied tower renders.
 * One tile = 7.2 m x 4 floors: four 1.8 m modules, each a 0.5 m stone fin and a 1.3 m glass bay with a balcony rail band per floor.
 */
export function stoneFacadeTextures() {
  if (!hasDom()) return { map: null, orm: null };
  const PPM = 142, W = Math.round(7.2 * PPM), FH = Math.round(3.6 * PPM), H = FH * 4, col = canvas(W, H), cx = col.getContext('2d'), orm = canvas(W, H), ox = orm.getContext('2d'), r = lcg(31), m = v => Math.round(v * PPM);
  cx.fillStyle = '#a9a498'; cx.fillRect(0, 0, W, H); ox.fillStyle = 'rgb(255,215,0)'; ox.fillRect(0, 0, W, H);
  for (let mod = 0; mod < 4; mod++) {
    const x0 = m(mod * 1.8), finW = m(0.5), gx = x0 + finW, gw = m(1.3);
    // stone fin: vertical tooling lines, lit left edge, shaded right edge
    const fg = cx.createLinearGradient(x0, 0, x0 + finW, 0); fg.addColorStop(0, '#c4bfb2'); fg.addColorStop(0.15, '#b0ab9e'); fg.addColorStop(0.85, '#9a9588'); fg.addColorStop(1, '#7c776b');
    cx.fillStyle = fg; cx.fillRect(x0, 0, finW, H);
    for (let l = 0; l < 7; l++) { cx.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '60,55,45'},${0.04 + r() * 0.07})`; cx.fillRect(x0 + r() * finW, 0, 1 + r() * 2, H); }
    for (let f = 0; f < 4; f++) {
      const y0 = f * FH, gTop = y0 + m(0.28), gBot = y0 + FH - m(0.45);
      // glass bay
      const k = r() * 12 - 6, g = cx.createLinearGradient(0, gTop, 0, gBot); g.addColorStop(0, `rgb(${84 + k},${112 + k},${134 + k})`); g.addColorStop(0.5, `rgb(${40 + k},${62 + k},${78 + k})`); g.addColorStop(1, `rgb(${22 + k},${34 + k},${44 + k})`);
      cx.fillStyle = g; cx.fillRect(gx, gTop, gw, gBot - gTop);
      const ig = cx.createLinearGradient(0, gTop, 0, gBot); ig.addColorStop(0, 'rgba(10,14,18,.5)'); ig.addColorStop(0.2, 'rgba(10,14,18,0)'); ig.addColorStop(1, 'rgba(220,200,160,.12)'); cx.fillStyle = ig; cx.fillRect(gx, gTop, gw, gBot - gTop);
      if (r() < 0.3) { cx.fillStyle = 'rgba(214,206,190,.5)'; cx.fillRect(gx, gTop, gw, (gBot - gTop) * (0.4 + r() * 0.5)); }
      cx.fillStyle = 'rgba(255,255,255,.22)'; cx.beginPath(); cx.moveTo(gx + gw * 0.2, gTop); cx.lineTo(gx + gw * 0.55, gTop); cx.lineTo(gx + gw * 0.1, gBot); cx.lineTo(gx - gw * 0.25, gBot); cx.fill();
      // glass balcony rail (clear, with a thin steel top) across the lower third
      cx.fillStyle = 'rgba(150,175,185,.16)'; cx.fillRect(gx, gBot - m(1.1), gw, m(1.1)); cx.fillStyle = '#3a4046'; cx.fillRect(gx, gBot - m(1.1), gw, 2);
      // slab edge
      cx.fillStyle = '#c9c4b8'; cx.fillRect(x0, y0 + FH - m(0.45), m(1.8), m(0.45)); cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(x0, y0 + FH - 2, m(1.8), 2); cx.fillStyle = 'rgba(255,255,255,.3)'; cx.fillRect(x0, y0 + FH - m(0.45), m(1.8), 2);
      ox.fillStyle = 'rgb(255,24,70)'; ox.fillRect(gx, gTop, gw, gBot - gTop);
    }
  }
  for (let k = 0; k < 90; k++) { const sx = r() * W, sy = r() * H, ln = 40 + r() * 220; const g2 = cx.createLinearGradient(0, sy, 0, sy + ln); g2.addColorStop(0, 'rgba(40,36,30,.16)'); g2.addColorStop(1, 'rgba(40,36,30,0)'); cx.fillStyle = g2; cx.fillRect(sx, sy, 1 + r() * 3, ln); } // rain staining
  grain(cx, W, H, 8, 4);
  return { map: finish(col), orm: finish(orm, { srgb: false }) };
}

/** Pale limestone cladding (podium blocks, crown frames). Tiled ashlar with joint lines and tonal variation. */
export function limestoneTexture() {
  if (!hasDom()) return null;
  const S = 512, c = canvas(S, S), x = c.getContext('2d'), r = lcg(53), bw = 128, bh = 64;
  for (let y = 0, row = 0; y < S; y += bh, row++) for (let xx = row % 2 ? -bw / 2 : 0; xx < S; xx += bw) { const v = 196 + r() * 26; x.fillStyle = `rgb(${v},${v - 4},${v - 12})`; x.fillRect(xx, y, bw, bh); }
  x.fillStyle = 'rgba(70,64,52,.4)'; for (let y = 0; y < S; y += bh) x.fillRect(0, y, S, 2); for (let y = 0, row = 0; y < S; y += bh, row++) for (let xx = row % 2 ? -bw / 2 : 0; xx < S; xx += bw) x.fillRect(xx, y, 2, bh);
  for (let i = 0; i < 700; i++) { x.fillStyle = `rgba(90,80,64,${0.05 + r() * 0.1})`; x.fillRect(r() * S, r() * S, 1 + r() * 2, 1 + r() * 2); }
  grain(x, S, S, 8, 6); return finish(c);
}
