# Northern Hills Residences, 3D sales site

Scroll-driven real-time 3D: procedural 71-storey tower (360 orbit), zone fly-in, 3D dollhouse floor plans, and first-person 360 walk-throughs of 4 residences plus the ground lobby. Vanilla Three.js + Lenis, built with Vite, deployed on Netlify.

## Run
```powershell
npm install
npm run dev        # http://127.0.0.1:5173
npm test           # vitest (layouts, geometry, router, director)
npm run build      # outputs dist/
```
`predev`/`prebuild` copy the optimized renders from `../site/assets/img` into `public/img`.

## Flow
hero → 360 tower → zone select → 3D floor plan → inside (scroll walks, drag looks) → compare + enquiry. Deep links: `#zone=sky&room=chefs-kitchen`.

## Adding / editing a flat
Flats are data: `src/flats/layouts/<zone>.json` (metres, north = -z). Rooms are rectangles; walls are derived; `openings` cut doors/glass; `furniture` uses types from `src/flats/furniture.js`; `tour` is the walk order; `photos` are render keys for the Photo view. `npm test` validates overlap, door references and reachability.

## Deploy
Connect the repo to Netlify (build `npm run build`, publish `dist`). The `enquiry` form is a Netlify Form (honeypot enabled); enable form notifications in the Netlify dashboard.

## Known limits
- Tower and rooms are stylised procedural 3D traced from the supplied plans; they resemble, not match, the renders. The Photo view shows the real renders per room.
- Sky's curved glass and Crown's curved balcony are approximated with straight walls. The Lobby is labelled a concept layout, as in the supplied plan.
- No brochure PDF (none supplied) and no CRM; leads go to Netlify Forms.
- Frame rate measured only in a software-rendered browser pane (about 38-43 fps at 1280x760); verify on real devices.

## Floors, finishes and time of day
- Floor selector (right edge, G to 71): picking a floor moves the tower marker, the camera and the walk-through height, and switches the residence type (Signature 1-30, Grand 31-40, Sky 41-60, Crown 61-71). Deep link: `#floor=45&room=gallery` (legacy `#zone=sky` still works).
- Five finish themes (Ivory & Brass, Walnut & Sage, Midnight & Gold, Terracotta Sand, Blush & Stone) recolour walls, floors, joinery, fabrics and the facade live. Edit them in `src/data/themes.js`.
- Day / Golden / Dusk drive a physical sky, sun, reflections, lit tower windows and interior lamps (`src/world/atmosphere.js`).
- An adaptive-resolution governor lowers the pixel ratio when the frame rate drops below 40 fps and restores it when there is headroom.

## Environment, tower and cursor floor picking
- Hover the tower in the orbit or zone sections to see the floor under the cursor (tooltip + highlight); click to select it. Selection is `src/selection.js`; floor-from-height is `floorAt` in `src/world/tower-geometry.js`.
- The tower is a curtain-wall facade (4 glass bays per panel, mullions, spandrels, slab edges), staggered glass balconies, louvered plant floors at 30/40/60, a colonnaded podium, a glowing lobby, spire and aviation beacon.
- `src/world/surroundings.js` builds one shared city used by the tower view and every window view: roads and blocks (ground texture), instanced buildings with lit windows at dusk, ~2,600 trees, a river and reflecting pool, distant hills and clouds. Cells within ~170 m of the tower are parkland so cameras stay clear.
- Eight finishes; bedrooms, wet rooms and living areas get different wall tints per theme (`roomB`, `roomC` in `src/data/themes.js`).

## Performance and 360 smoothness
- Static flat geometry (walls, ceilings, furniture, decor) is merged per material (`src/flats/merge.js`): about 90 draw calls and 150k triangles inside a flat, down from several hundred draw calls.
- Shadow maps render only when something changes (`ctx.shadowDirty`), not every frame; PCF shadows instead of soft PCF.
- The sky is baked once per time of day into a cube map instead of running the atmosphere shader every frame.
- Desktop pixel ratio is capped at 1.5, and the governor steps resolution down below 48 fps and back up with headroom.
- Interiors are dressed automatically (`src/flats/decor.js`): curtains, framed art, pendants, lamps, corner plants, mirrors. Inside-only items hide in the 3D plan.
- Wall colour (15 options, `WALL_COLOURS` in `src/data/themes.js`) recolours every room at once.
- Mountains are three faceted ridge layers with snow; stars appear at dusk.

## City, glass and lighting
- Surrounding buildings come in three painted facade types (glass office, painted residential with balcony slabs, brick), 4 height classes, rooftop plant and water tanks, and setback crowns. Colours are per-instance paint.
- Street lamps, ~130 moving cars with headlights, and a sun-cast tower shadow across the city. Lamps and windows light up at golden hour and dusk.
- Tower glass: 8 tints (`GLASS_TINTS` in `src/data/themes.js`) via the Glass chip; tints the curtain wall, balcony glass and the free-standing glass screens.
- Inside: Lights chip (Off / Warm / Day / Cool) drives the fill lights and lamp glow; Spin 360° auto-rotates, drag has inertia, and a compass shows heading.
