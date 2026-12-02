import React, { useEffect, useRef, useState } from 'react';
import {
  HERO_TOWER, TOWER_ORBIT, assetUrl, collectionFor, floorLabel, floorShort,
} from '../data/tourData';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrapAngle = (a) => ((a % 360) + 360) % 360;

function floorBandRect(floor, shaft) {
  const { x1, x2, yTop, yBot, lobbyY2 } = shaft;
  const w = x2 - x1;
  if (floor === 0) {
    return { x: x1 - 16, y: yBot + 4, w: w + 32, h: lobbyY2 - yBot };
  }
  const frac = (floor - 1) / 70;
  const bandH = (yBot - yTop) / 71;
  const y = lerp(yBot - bandH, yTop, frac);
  return { x: x1, y, w, h: Math.max(6.8, bandH) };
}

function orbitBlend(angleDeg) {
  const n = TOWER_ORBIT.length;
  const step = 360 / n;
  const a = wrapAngle(angleDeg);
  const pos = a / step;
  const i = Math.floor(pos) % n;
  const j = (i + 1) % n;
  const mix = pos - Math.floor(pos);
  const nearest = mix < 0.5 ? i : j;
  return { i, j, mix, nearest };
}

export default function PhotorealTower3D({
  towerMode, // 'select' (9fe0e918.png ONLY) | 'orbit' (8-angle 360° tower mode)
  chapterKind,
  localT,
  selectedFloor,
  onSelectFloor,
  onEnterFloor,
  lightingMode,
  orbitSignal,
  reducedMotion,
  visibleOpacity,
  onOrbitChange,
}) {
  const hostRef = useRef(null);
  const planeRef = useRef(null);
  const svgRef = useRef(null);
  const hoverGroupRef = useRef(null);
  const hoverBloomRef = useRef(null);
  const hoverRectRef = useRef(null);
  const hoverTopRailRef = useRef(null);
  const hoverBotRailRef = useRef(null);
  const hoverLineRef = useRef(null);
  const hoverDotRef = useRef(null);
  const pillRef = useRef(null);

  const [hoverFloorNum, setHoverFloorNum] = useState(null);
  const [orbitDraw, setOrbitDraw] = useState({ i: 0, j: 1, mix: 0, nearest: 0 });

  const animRef = useRef({
    angle: 0,
    targetAngle: 0,
    rx: 0, targetRx: 0,
    ry: 0, targetRy: 0,
    hoverActive: false,
    hoverOpacity: 0,
    bandY: 360, targetBandY: 360,
    bandH: 7, targetBandH: 7,
    pillX: 840, targetPillX: 840,
    pillY: 400, targetPillY: 400,
    lastFloor: null,
    lastNearest: 0,
  });

  const propsRef = useRef({ towerMode, chapterKind, localT, selectedFloor, reducedMotion, lightingMode });
  useEffect(() => {
    propsRef.current = { towerMode, chapterKind, localT, selectedFloor, reducedMotion, lightingMode };
    if (towerMode === 'select') {
      animRef.current.angle = 0;
      animRef.current.targetAngle = 0;
      setOrbitDraw({ i: 0, j: 1, mix: 0, nearest: 0 });
    } else {
      animRef.current.hoverActive = false;
    }
  }, [towerMode, chapterKind, localT, selectedFloor, reducedMotion, lightingMode]);

  // Preload 9fe0e918 Day/Evening/Night + orbit frames for active lighting mode
  useEffect(() => {
    [HERO_TOWER.day, HERO_TOWER.evening, HERO_TOWER.night].forEach((id) => {
      const im = new Image();
      im.src = assetUrl(id);
    });
    if (towerMode === 'orbit') {
      TOWER_ORBIT.forEach((f) => {
        const im = new Image();
        im.src = assetUrl(f[lightingMode] || f.day);
      });
    }
  }, [towerMode, lightingMode]);

  useEffect(() => {
    if (!orbitSignal) return;
    if (orbitSignal.type === 'step') {
      animRef.current.targetAngle += orbitSignal.dir * 45;
    } else if (orbitSignal.type === 'reset') {
      const cur = wrapAngle(animRef.current.targetAngle);
      const delta = cur > 180 ? 360 - cur : -cur;
      animRef.current.targetAngle += delta;
    }
  }, [orbitSignal]);

  // 60fps liquid-smooth spring animation loop
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const a = animRef.current;
      const { towerMode: mode, chapterKind: kind, localT: t, selectedFloor: sel, reducedMotion: rm } = propsRef.current;
      const k = rm ? 1 : 0.12;
      const kFast = rm ? 1 : 0.2;

      if (mode === 'orbit') {
        const prevAngle = a.angle;
        a.angle += (a.targetAngle - a.angle) * (rm ? 1 : 0.12);
        if (Math.abs(a.angle - prevAngle) > 0.02) {
          const b = orbitBlend(a.angle);
          setOrbitDraw(b);
          if (b.nearest !== a.lastNearest) {
            a.lastNearest = b.nearest;
            const f = TOWER_ORBIT[b.nearest];
            onOrbitChange?.({ index: b.nearest, total: TOWER_ORBIT.length, label: f.label, angle: f.angle });
          }
        }
      }

      a.rx += (a.targetRx - a.rx) * k;
      a.ry += (a.targetRy - a.ry) * k;

      const plane = planeRef.current;
      if (plane) {
        if (rm) {
          plane.style.transform = 'none';
          plane.style.transformOrigin = '50% 50%';
        } else if (kind === 'intro') {
          const s = lerp(1.02, 1.05, t);
          plane.style.transformOrigin = '50% 50%';
          plane.style.transform = `perspective(1500px) rotateX(${a.rx.toFixed(3)}deg) rotateY(${a.ry.toFixed(3)}deg) scale(${s.toFixed(4)})`;
        } else if (kind === 'tower') {
          plane.style.transformOrigin = '50% 50%';
          plane.style.transform = `perspective(1500px) rotateX(${a.rx.toFixed(3)}deg) rotateY(${a.ry.toFixed(3)}deg) scale(1.03)`;
        } else if (kind === 'ascent') {
          const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
          const selRect = floorBandRect(sel, HERO_TOWER.shaft);
          const startY = 580;
          const targetY = sel === 0 ? 640 : selRect.y + selRect.h / 2;
          const curY = lerp(startY, targetY, ease);
          const cxPct = ((HERO_TOWER.shaft.x1 + HERO_TOWER.shaft.x2) / 2 / 1376) * 100;
          const cyPct = (curY / 768) * 100;
          const zoom = sel === 0 ? lerp(1.03, 2.1, ease) : lerp(1.04, 2.35, ease);
          plane.style.transformOrigin = `${cxPct.toFixed(2)}% ${cyPct.toFixed(2)}%`;
          plane.style.transform = `scale(${zoom.toFixed(4)})`;
        }
      }

      const showHover = mode === 'select' && a.hoverActive && (kind === 'tower' || kind === 'intro');
      const isAscending = kind === 'ascent';
      const targetOp = isAscending ? 0.92 : showHover ? 1 : 0;
      a.hoverOpacity += (targetOp - a.hoverOpacity) * kFast;

      if (isAscending) {
        const curAscFloor = sel === 0 ? 0 : Math.max(1, Math.round(lerp(1, sel, clamp(t / 0.72))));
        const ascBand = floorBandRect(curAscFloor, HERO_TOWER.shaft);
        a.targetBandY = ascBand.y;
        a.targetBandH = ascBand.h;
        a.lastFloor = curAscFloor;
      }

      a.bandY += (a.targetBandY - a.bandY) * kFast;
      a.bandH += (a.targetBandH - a.bandH) * kFast;
      a.pillX += (a.targetPillX - a.pillX) * kFast;
      a.pillY += (a.targetPillY - a.pillY) * kFast;

      const shaft = HERO_TOWER.shaft;
      if (hoverGroupRef.current && hoverRectRef.current) {
        hoverGroupRef.current.style.opacity = a.hoverOpacity.toFixed(3);
        const rx = a.lastFloor === 0 ? shaft.x1 - 12 : shaft.x1 + 2;
        const rw = a.lastFloor === 0 ? shaft.x2 - shaft.x1 + 24 : shaft.x2 - shaft.x1 - 4;
        const cy = a.bandY + a.bandH / 2;
        hoverRectRef.current.setAttribute('x', rx.toFixed(1));
        hoverRectRef.current.setAttribute('y', a.bandY.toFixed(2));
        hoverRectRef.current.setAttribute('width', rw.toFixed(1));
        hoverRectRef.current.setAttribute('height', a.bandH.toFixed(2));
        if (hoverBloomRef.current) {
          hoverBloomRef.current.setAttribute('x', (rx - 4).toFixed(1));
          hoverBloomRef.current.setAttribute('y', (a.bandY - 4).toFixed(2));
          hoverBloomRef.current.setAttribute('width', (rw + 8).toFixed(1));
          hoverBloomRef.current.setAttribute('height', (a.bandH + 8).toFixed(2));
        }
        if (hoverTopRailRef.current && hoverBotRailRef.current) {
          hoverTopRailRef.current.setAttribute('x1', rx.toFixed(1));
          hoverTopRailRef.current.setAttribute('x2', (rx + rw).toFixed(1));
          hoverTopRailRef.current.setAttribute('y1', a.bandY.toFixed(2));
          hoverTopRailRef.current.setAttribute('y2', a.bandY.toFixed(2));
          hoverBotRailRef.current.setAttribute('x1', rx.toFixed(1));
          hoverBotRailRef.current.setAttribute('x2', (rx + rw).toFixed(1));
          hoverBotRailRef.current.setAttribute('y1', (a.bandY + a.bandH).toFixed(2));
          hoverBotRailRef.current.setAttribute('y2', (a.bandY + a.bandH).toFixed(2));
        }
        if (hoverLineRef.current && hoverDotRef.current) {
          const lineVis = showHover && !isAscending ? '1' : '0';
          hoverLineRef.current.style.opacity = lineVis;
          hoverDotRef.current.style.opacity = lineVis;
          hoverLineRef.current.setAttribute('x1', (rx + rw + 6).toFixed(1));
          hoverLineRef.current.setAttribute('x2', (rx + rw + 36).toFixed(1));
          hoverLineRef.current.setAttribute('y1', cy.toFixed(2));
          hoverLineRef.current.setAttribute('y2', cy.toFixed(2));
          hoverDotRef.current.setAttribute('cx', (rx + rw + 36).toFixed(1));
          hoverDotRef.current.setAttribute('cy', cy.toFixed(2));
        }
      }

      if (pillRef.current) {
        pillRef.current.style.opacity = (showHover ? a.hoverOpacity : 0).toFixed(3);
        pillRef.current.style.transform = `translate3d(${a.pillX.toFixed(1)}px, ${(a.pillY - 26).toFixed(1)}px, 0)`;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onOrbitChange]);

  const dragRef = useRef(null);

  const clientToSvg = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    return pt.matrixTransform(ctm.inverse());
  };

  const svgToClient = (sx, sy) => {
    const svg = svgRef.current;
    const host = hostRef.current;
    if (!svg || !host) return null;
    const pt = svg.createSVGPoint();
    pt.x = sx;
    pt.y = sy;
    const ctm = svg.getScreenCTM();
    if (!ctm) return null;
    const screenPt = pt.matrixTransform(ctm);
    const rect = host.getBoundingClientRect();
    return { x: screenPt.x - rect.left, y: screenPt.y - rect.top };
  };

  const floorFromSvg = (sx, sy) => {
    const shaft = HERO_TOWER.shaft;
    if (sx < shaft.x1 - 110 || sx > shaft.x2 + 110) return null;
    if (sy >= shaft.yBot && sy <= shaft.lobbyY2 + 18) return 0;
    if (sy >= shaft.yTop - 12 && sy < shaft.yBot) {
      const frac = clamp((shaft.yBot - sy) / (shaft.yBot - shaft.yTop), 0, 1);
      return clamp(Math.round(1 + frac * 70), 1, 71);
    }
    return null;
  };

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    if (chapterKind !== 'tower' && chapterKind !== 'intro') return;
    if (towerMode === 'orbit') {
      dragRef.current = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startAngle: animRef.current.targetAngle,
        dragging: false,
      };
    } else {
      // In Floor Selection mode (9fe0e918.png only), clicking selects and enters the hovered floor
      const fl = animRef.current.hoverActive ? animRef.current.lastFloor : null;
      if (fl !== null) {
        onSelectFloor(fl);
        onEnterFloor?.(fl);
      }
    }
  };

  const handlePointerMove = (e) => {
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const a = animRef.current;

    if (!reducedMotion && (chapterKind === 'tower' || chapterKind === 'intro')) {
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      a.targetRx = -ny * 2.4;
      a.targetRy = nx * 3.4;
    }

    if (towerMode === 'orbit') {
      const d = dragRef.current;
      if (d && e.pointerId === d.id) {
        const dx = e.clientX - d.startX;
        const dy = e.clientY - d.startY;
        if (!d.dragging) {
          if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            d.dragging = true;
            host.setPointerCapture(e.pointerId);
          } else if (Math.abs(dy) > 14) {
            dragRef.current = null;
            return;
          }
        }
        if (d.dragging) {
          e.preventDefault();
          const degPerPx = 360 / Math.max(500, rect.width * 0.85);
          a.targetAngle = d.startAngle - dx * degPerPx;
        }
      }
      return;
    }

    // Floor Selection mode: cursor-only gliding over 9fe0e918.png
    if (chapterKind !== 'tower' && chapterKind !== 'intro') {
      a.hoverActive = false;
      return;
    }
    const p = clientToSvg(e.clientX, e.clientY);
    if (!p) return;
    const fl = floorFromSvg(p.x, p.y);
    if (fl !== null) {
      const band = floorBandRect(fl, HERO_TOWER.shaft);
      a.hoverActive = true;
      a.targetBandY = band.y;
      a.targetBandH = band.h;
      const anchorX = fl === 0 ? HERO_TOWER.shaft.x2 + 56 : HERO_TOWER.shaft.x2 + 42;
      const screenAnchor = svgToClient(anchorX, band.y + band.h / 2);
      if (screenAnchor) {
        a.targetPillX = Math.min(rect.width - 265, Math.max(16, screenAnchor.x));
        a.targetPillY = clamp(screenAnchor.y, 82, rect.height - 90);
      }
      if (a.lastFloor !== fl) {
        a.lastFloor = fl;
        setHoverFloorNum(fl);
      }
    } else {
      a.hoverActive = false;
    }
  };

  const handlePointerUp = (e) => {
    const d = dragRef.current;
    if (!d || e.pointerId !== d.id) return;
    const wasDrag = d.dragging;
    dragRef.current = null;
    if (wasDrag) {
      animRef.current.targetAngle = Math.round(animRef.current.targetAngle / 45) * 45;
    }
  };

  const handlePointerLeave = () => {
    animRef.current.hoverActive = false;
    animRef.current.targetRx = 0;
    animRef.current.targetRy = 0;
  };

  const frameA = TOWER_ORBIT[orbitDraw.i];
  const frameB = TOWER_ORBIT[orbitDraw.j];
  const mix = orbitDraw.mix;

  const ascentFloor =
    chapterKind === 'ascent'
      ? selectedFloor === 0
        ? 0
        : Math.max(1, Math.round(lerp(1, selectedFloor, clamp(localT / 0.72))))
      : selectedFloor;
  const selRect = floorBandRect(ascentFloor, HERO_TOWER.shaft);

  const tipFloor = hoverFloorNum ?? selectedFloor;
  const tipCol = collectionFor(tipFloor);

  return (
    <div
      ref={hostRef}
      className="photoreal-tower-stage"
      style={{
        opacity: visibleOpacity,
        pointerEvents: visibleOpacity > 0.25 && (chapterKind === 'tower' || chapterKind === 'intro') ? 'auto' : 'none',
        cursor: towerMode === 'orbit' ? 'grab' : hoverFloorNum !== null ? 'pointer' : 'default',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={planeRef} className="tower-3d-plane">
        <svg
          ref={svgRef}
          className="tower-svg"
          viewBox="0 0 1376 768"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="The Aurelia Residences Tower"
        >
          <defs>
            {/* Realistic Off-White / Alabaster Interior Architectural Light */}
            <linearGradient id="offWhiteFloorGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f8f5ef" stopOpacity="0.06" />
              <stop offset="10%" stopColor="#faf7f0" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#fffdf8" stopOpacity="0.82" />
              <stop offset="90%" stopColor="#faf7f0" stopOpacity="0.62" />
              <stop offset="100%" stopColor="#f8f5ef" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id="offWhiteBloomGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f8f5ef" stopOpacity="0" />
              <stop offset="15%" stopColor="#faf6ee" stopOpacity="0.28" />
              <stop offset="50%" stopColor="#fffcf5" stopOpacity="0.42" />
              <stop offset="85%" stopColor="#faf6ee" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#f8f5ef" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="offWhiteRailGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#f5f1e8" stopOpacity="0" />
              <stop offset="16%" stopColor="#faf6ee" stopOpacity="0.55" />
              <stop offset="50%" stopColor="#ffffff" stopOpacity="0.72" />
              <stop offset="84%" stopColor="#faf6ee" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f5f1e8" stopOpacity="0" />
            </linearGradient>
            {/* Architectural Window-Bay Mask: blocks light over the vertical stone pilasters so light shines ONLY through the glass bays! */}
            <mask id="windowBayMask">
              <rect x="550" y="100" width="280" height="600" fill="white" />
              {/* Vertical limestone structural pilasters on 9fe0e918.png */}
              <rect x="615" y="100" width="9" height="515" fill="black" fillOpacity="0.78" />
              <rect x="659" y="100" width="11" height="515" fill="black" fillOpacity="0.82" />
              <rect x="706" y="100" width="11" height="515" fill="black" fillOpacity="0.82" />
              <rect x="752" y="100" width="9" height="515" fill="black" fillOpacity="0.78" />
            </mask>
            <filter id="softOffWhiteGlow" x="-20%" y="-140%" width="140%" height="380%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="softBloom" x="-20%" y="-160%" width="140%" height="420%">
              <feGaussianBlur stdDeviation="6.5" />
            </filter>
          </defs>

          {towerMode === 'select' || chapterKind === 'ascent' ? (
            /* Floor Selection Mode: STRICTLY 9fe0e918.png with pixel-exact Day / Evening / Night crossfade */
            <g>
              <image href={assetUrl(HERO_TOWER.day)} x="0" y="0" width="1376" height="768" preserveAspectRatio="xMidYMid slice" className="tower-mode-img" style={{ opacity: lightingMode === 'day' ? 1 : 0 }} />
              <image href={assetUrl(HERO_TOWER.evening)} x="0" y="0" width="1376" height="768" preserveAspectRatio="xMidYMid slice" className="tower-mode-img" style={{ opacity: lightingMode === 'evening' ? 1 : 0 }} />
              <image href={assetUrl(HERO_TOWER.night)} x="0" y="0" width="1376" height="768" preserveAspectRatio="xMidYMid slice" className="tower-mode-img" style={{ opacity: lightingMode === 'night' ? 1 : 0 }} />
            </g>
          ) : (
            /* Dedicated 360° Tower Orbit Mode: real Day / Evening / Night images for all 8 angles */
            <g>
              <image
                href={assetUrl(frameA[lightingMode] || frameA.day)}
                x="0" y="0" width="1376" height="768"
                preserveAspectRatio="xMidYMid slice"
                style={{ opacity: 1 - mix }}
              />
              {mix > 0.005 && (
                <image
                  href={assetUrl(frameB[lightingMode] || frameB.day)}
                  x="0" y="0" width="1376" height="768"
                  preserveAspectRatio="xMidYMid slice"
                  style={{ opacity: mix }}
                />
              )}
            </g>
          )}

          {/* Realistic Off-White Architectural Light — ONLY active while cursor glides over the tower (or during scroll ascent), NEVER stuck! */}
          {(towerMode === 'select' || chapterKind === 'ascent') && (
            <g ref={hoverGroupRef} style={{ opacity: 0 }}>
              {/* Masked to the actual glass window bays between the vertical stone columns */}
              <g mask="url(#windowBayMask)">
                <rect
                  ref={hoverBloomRef}
                  x={HERO_TOWER.shaft.x1 - 2}
                  y="356"
                  width={HERO_TOWER.shaft.x2 - HERO_TOWER.shaft.x1 + 4}
                  height="15"
                  rx="3"
                  fill="url(#offWhiteBloomGrad)"
                  filter="url(#softBloom)"
                  style={{ mixBlendMode: 'screen' }}
                />
                <rect
                  ref={hoverRectRef}
                  x={HERO_TOWER.shaft.x1 + 2}
                  y="360"
                  width={HERO_TOWER.shaft.x2 - HERO_TOWER.shaft.x1 - 4}
                  height="7"
                  rx="1"
                  fill="url(#offWhiteFloorGrad)"
                  style={{ mixBlendMode: 'screen' }}
                />
              </g>
              {/* Whisper-thin off-white slab reflections */}
              <line ref={hoverTopRailRef} stroke="url(#offWhiteRailGrad)" strokeWidth="0.9" />
              <line ref={hoverBotRailRef} stroke="url(#offWhiteRailGrad)" strokeWidth="0.9" />
              {/* Clean off-white leader line to floating floor pill */}
              <line ref={hoverLineRef} stroke="rgba(250, 246, 239, 0.7)" strokeWidth="1.1" strokeDasharray="3 3" />
              <circle ref={hoverDotRef} r="2.8" fill="#faf6ef" filter="url(#softOffWhiteGlow)" />
            </g>
          )}
        </svg>
      </div>

      <div ref={pillRef} className="cursor-floor-pill" style={{ opacity: 0 }}>
        <span className="cfp-badge">{floorShort(tipFloor)}</span>
        <div className="cfp-info">
          <strong>{floorLabel(tipFloor)}</strong>
          <span>{tipCol.name} · Click to enter</span>
        </div>
      </div>
    </div>
  );
}
