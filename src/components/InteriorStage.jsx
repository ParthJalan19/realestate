import React, { useEffect, useRef, useState } from 'react';
import { assetUrl } from '../data/tourData';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

const GRADE_STYLE = {
  day: {
    filter: 'brightness(1.03) contrast(1.02) saturate(1.04)',
    tint: 'rgba(255, 250, 240, 0)',
    beam: 'linear-gradient(122deg, rgba(255,252,240,0) 18%, rgba(255,250,235,0.14) 48%, rgba(255,252,240,0) 76%)',
    lampGlow: 'radial-gradient(circle at 38% 66%, rgba(255,236,195,0.10), transparent 50%)',
  },
  evening: {
    filter: 'brightness(0.96) contrast(1.04) saturate(1.12) sepia(0.13)',
    tint: 'rgba(218, 128, 60, 0.11)',
    beam: 'linear-gradient(118deg, rgba(255,196,120,0) 12%, rgba(255,204,132,0.22) 45%, rgba(255,176,96,0.06) 66%, rgba(255,196,120,0) 82%)',
    lampGlow: 'radial-gradient(circle at 36% 68%, rgba(255,205,124,0.22), transparent 52%)',
  },
  night: {
    filter: 'brightness(0.75) contrast(1.1) saturate(0.94)',
    tint: 'rgba(12, 26, 58, 0.28)',
    beam: 'linear-gradient(125deg, rgba(84,132,220,0) 16%, rgba(108,158,245,0.14) 48%, rgba(84,132,220,0) 78%)',
    lampGlow: 'radial-gradient(circle at 38% 66%, rgba(255,206,126,0.34), rgba(255,175,85,0.10) 32%, transparent 58%)',
  },
};

export default function InteriorStage({
  chapter,
  nextChapter,
  localT,
  viewAngle,
  lightingMode,
  reducedMotion,
  visibleOpacity,
}) {
  const [parallax, setParallax] = useState({ px: 0, py: 0 });
  const [prevAsset, setPrevAsset] = useState(null);
  const lastPrimaryRef = useRef(null);

  useEffect(() => {
    if (reducedMotion) {
      setParallax({ px: 0, py: 0 });
      return;
    }
    const onMove = (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setParallax({ px: -nx * 1.4, py: -ny * 0.95 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  const getAsset = (ch) => {
    if (!ch) return null;
    if (ch.kind === 'arrival') return ch.res.arrival.asset;
    if (ch.kind === 'entry') return ch.step.asset;
    if (ch.kind === 'room') {
      const idx = viewAngle[ch.id] || 0;
      return ch.room.views[clamp(idx, 0, ch.room.views.length - 1)];
    }
    if (ch.kind === 'overview') return ch.isLobby ? 'l-hero2' : ch.res?.overviewImage;
    if (ch.kind === 'ascent') return ch.floor === 0 ? 't-entrance' : ch.res?.arrival?.asset;
    return null;
  };

  const primaryAsset = getAsset(chapter);

  useEffect(() => {
    if (!primaryAsset) return;
    if (lastPrimaryRef.current && lastPrimaryRef.current !== primaryAsset) {
      setPrevAsset(lastPrimaryRef.current);
      const timer = setTimeout(() => setPrevAsset(null), reducedMotion ? 0 : 720);
      lastPrimaryRef.current = primaryAsset;
      return () => clearTimeout(timer);
    }
    lastPrimaryRef.current = primaryAsset;
  }, [primaryAsset, reducedMotion]);

  if (!chapter || visibleOpacity <= 0.005) return null;

  const secondaryAsset =
    chapter.kind === 'arrival'
      ? chapter.res.entry.steps[0]?.asset
      : chapter.kind === 'entry' || chapter.kind === 'room'
      ? nextChapter?.kind === 'room'
        ? getAsset(nextChapter)
        : null
      : null;

  let mix = 0;
  let bloomFlash = 0;
  let primaryScale = 1.03;
  let primaryOrigin = '50% 50%';

  if (chapter.kind === 'arrival') {
    const f = chapter.res.arrival.focus;
    primaryOrigin = `${f.x * 100}% ${f.y * 100}%`;
    mix = reducedMotion ? (localT > 0.78 ? 1 : 0) : clamp((localT - 0.55) / 0.45);
    primaryScale = lerp(1.03, 1.28, localT);
    bloomFlash = reducedMotion ? 0 : Math.sin(mix * Math.PI) * 0.22;
  } else if (chapter.kind === 'entry' || chapter.kind === 'room') {
    mix = !reducedMotion && secondaryAsset ? clamp((localT - 0.72) / 0.28) : 0;
    primaryScale = lerp(1.025, 1.105, localT) + mix * 0.06;
    bloomFlash = Math.sin(mix * Math.PI) * 0.14;
  } else if (chapter.kind === 'overview') {
    primaryScale = 1.05;
  }

  const grade = GRADE_STYLE[lightingMode] || GRADE_STYLE.evening;
  const beamShift = reducedMotion ? 0 : lerp(-14, 14, localT);

  return (
    <div
      className="interior-stage"
      style={{ opacity: visibleOpacity, isolation: 'isolate' }}
      aria-hidden="true"
    >
      {/* Outgoing room buffer (smooth depth push-out) */}
      {prevAsset && (
        <div
          className="interior-layer interior-outgoing"
          style={{
            transform: reducedMotion ? 'none' : `translate3d(${parallax.px * 0.6}%, ${parallax.py * 0.6}%, 0) scale(1.10)`,
          }}
        >
          <img src={assetUrl(prevAsset)} alt="" decoding="async" style={{ filter: grade.filter }} />
        </div>
      )}

      {/* Active room with smooth forward camera glide */}
      {primaryAsset && (
        <div
          className="interior-layer"
          style={{
            zIndex: 2,
            opacity: chapter.kind === 'overview' ? 0.26 : 1 - mix,
            transformOrigin: primaryOrigin,
            transform: reducedMotion
              ? 'none'
              : `translate3d(${parallax.px}%, ${parallax.py}%, 0) scale(${primaryScale.toFixed(4)})`,
          }}
        >
          <img src={assetUrl(primaryAsset)} alt="" decoding="async" style={{ filter: grade.filter }} />
        </div>
      )}

      {/* Incoming next room gliding smoothly forward into focus */}
      {secondaryAsset && mix > 0.001 && (
        <div
          className="interior-layer"
          style={{
            zIndex: 2,
            opacity: mix,
            transform: reducedMotion
              ? 'none'
              : `translate3d(${parallax.px * 0.7}%, ${parallax.py * 0.7}%, 0) scale(${lerp(1.08, 1.025, mix).toFixed(4)})`,
          }}
        >
          <img src={assetUrl(secondaryAsset)} alt="" decoding="async" style={{ filter: grade.filter }} />
        </div>
      )}

      {/* Volumetric drifting light beam (Day / Evening golden-hour / Night blue-hour) */}
      <div
        className="interior-light-beam"
        style={{
          background: grade.beam,
          transform: `translate3d(${beamShift.toFixed(1)}%, 0, 0)`,
        }}
      />
      {/* Warm interior architectural lamp-glow pool */}
      <div className="interior-lamp-glow" style={{ background: grade.lampGlow }} />
      {/* Subtle warm light-bloom swell during room-to-room transitions */}
      <div className="interior-bloom-flash" style={{ opacity: bloomFlash }} />
      <div className="interior-vignette" />
      <div className="interior-tint" style={{ background: grade.tint }} />
    </div>
  );
}
