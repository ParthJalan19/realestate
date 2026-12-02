import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sun, Sunset, Moon, Compass, ChevronLeft, ChevronRight,
  Building2, LayoutGrid, List, Sparkles, X, RotateCw,
} from 'lucide-react';
import {
  PROJECT, LIGHTING_MODES, LOBBY, RESIDENCES,
  assetUrl, buildChapters, collectionFor, floorLabel, floorShort, pad2, panoUrl, roomPanoId,
} from './data/tourData';
import PhotorealTower3D from './components/PhotorealTower3D';
import InteriorStage from './components/InteriorStage';
import FloorPlanOverview, { PlanSvg } from './components/FloorPlanOverview';
import Panorama360Modal from './components/Panorama360Modal';

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const lerp = (a, b, t) => a + (b - a) * t;

const MODE_ICON = {
  day: Sun,
  evening: Sunset,
  night: Moon,
};

export default function App() {
  const [floor, setFloor] = useState(10);
  const [lightingMode, setLightingMode] = useState('evening');
  const [activeIndex, setActiveIndex] = useState(0);
  const [localT, setLocalT] = useState(0);
  const [globalT, setGlobalT] = useState(0);
  const [viewAngle, setViewAngle] = useState({});
  const [roomListOpen, setRoomListOpen] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const [orbitSignal, setOrbitSignal] = useState(null);
  const [towerMode, setTowerMode] = useState('select'); // 'select' (9fe0e918 only) | 'orbit' (360° mode)
  const [orbitInfo, setOrbitInfo] = useState({ index: 0, total: 8, label: 'Main Elevation · 0°', angle: 0 });
  const [panoState, setPanoState] = useState({ open: false, views: [], initialIndex: 0, title: '' });

  const tourRef = useRef(null);
  const chapters = useMemo(() => buildChapters(floor), [floor]);
  const activeChapter = chapters[clamp(activeIndex, 0, chapters.length - 1)] || chapters[0];
  const nextChapter = chapters[activeIndex + 1] || null;
  const prevChapter = chapters[activeIndex - 1] || null;
  const col = useMemo(() => collectionFor(floor), [floor]);

  // Compute total height of the single native scroll timeline
  const totalWeight = useMemo(() => chapters.reduce((s, c) => s + c.weight, 0), [chapters]);
  const tourHeightStyle = { height: `${Math.round(totalWeight * 92 + 100)}vh` };

  const scrollToChapterIndex = useCallback(
    (index, instant = false) => {
      const target = chapters[clamp(index, 0, chapters.length - 1)];
      if (!target || !tourRef.current) return;
      const rect = tourRef.current.getBoundingClientRect();
      const tourTop = window.scrollY + rect.top;
      const maxScroll = Math.max(1, tourRef.current.offsetHeight - window.innerHeight);
      const frac = lerp(target.start, target.end, target.index === 0 ? 0 : 0.28);
      window.scrollTo({
        top: Math.round(tourTop + frac * maxScroll),
        behavior: instant || reducedMotion ? 'auto' : 'smooth',
      });
    },
    [chapters, reducedMotion]
  );

  const scrollToChapterId = useCallback(
    (id, instant = false) => {
      const idx = chapters.findIndex((c) => c.id === id);
      if (idx >= 0) scrollToChapterIndex(idx, instant);
    },
    [chapters, scrollToChapterIndex]
  );

  const handleSelectFloor = useCallback((nextFloor) => {
    const f = clamp(Math.round(nextFloor), 0, PROJECT.storeys);
    setFloor(f);
    setViewAngle({});
  }, []);

  const handleEnterFloor = useCallback(
    (nextFloor) => {
      handleSelectFloor(nextFloor);
      // Smoothly scroll straight into the ascent -> arrival -> residence tour!
      setTimeout(() => {
        const el = tourRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const tourTop = window.scrollY + rect.top;
        const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
        const targetChapters = buildChapters(nextFloor);
        const arrival = targetChapters.find((c) => c.id === 'arrival') || targetChapters.find((c) => c.id === 'ascent');
        if (!arrival) return;
        const frac = lerp(arrival.start, arrival.end, 0.25);
        window.scrollTo({
          top: Math.round(tourTop + frac * maxScroll),
          behavior: reducedMotion ? 'auto' : 'smooth',
        });
      }, 60);
    },
    [handleSelectFloor, reducedMotion]
  );

  // Single native scroll timeline listener
  useEffect(() => {
    let raf = 0;
    const syncScroll = () => {
      raf = 0;
      const el = tourRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const tourTop = window.scrollY + rect.top;
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight);
      const g = clamp((window.scrollY - tourTop) / maxScroll, 0, 0.999999);
      let idx = chapters.length - 1;
      for (let i = 0; i < chapters.length; i++) {
        if (g >= chapters[i].start && g < chapters[i].end) {
          idx = i;
          break;
        }
      }
      const ch = chapters[idx];
      setGlobalT(g);
      setActiveIndex(idx);
      setLocalT(clamp((g - ch.start) / (ch.end - ch.start)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(syncScroll);
    };
    syncScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [chapters]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e) => {
      if (panoState.open) return;
      if (e.target.matches('input, textarea, select')) return;
      if (e.key === 'Escape' && roomListOpen) {
        setRoomListOpen(false);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        scrollToChapterIndex(activeIndex + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        scrollToChapterIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, panoState.open, roomListOpen, scrollToChapterIndex]);

  // Preload next chapter image for buttery-smooth transitions
  useEffect(() => {
    if (!nextChapter) return;
    let id = null;
    if (nextChapter.kind === 'arrival') id = nextChapter.res?.arrival?.asset;
    else if (nextChapter.kind === 'entry') id = nextChapter.step?.asset;
    else if (nextChapter.kind === 'room') id = nextChapter.room?.views?.[0];
    else if (nextChapter.kind === 'overview') id = floor === 0 ? LOBBY.plan.asset : RESIDENCES[col.id]?.plan?.asset;
    if (id) {
      const img = new Image();
      img.src = assetUrl(id, nextChapter.kind === 'overview');
    }
  }, [nextChapter, floor, col.id]);

  // Compute smooth blend between 3D Tower Stage and Interior Render Stage
  let towerOpacity = 1;
  let interiorOpacity = 0;
  if (activeChapter.kind === 'ascent') {
    const fade = reducedMotion ? (localT > 0.78 ? 1 : 0) : clamp((localT - 0.68) / 0.32);
    towerOpacity = 1 - fade;
    interiorOpacity = fade;
  } else if (activeChapter.kind !== 'intro' && activeChapter.kind !== 'tower') {
    towerOpacity = 0;
    interiorOpacity = 1;
  }

  // Live floor counter during 3D ascent
  const ascentFloorNum =
    floor === 0
      ? 'G'
      : pad2(Math.max(1, Math.round(lerp(1, floor, clamp(localT / 0.72)))));

  const openRoom360 = (chapterToOpen = activeChapter) => {
    const roomList = floor === 0 ? LOBBY.rooms : RESIDENCES[col.id].rooms;
    const views = [];
    const seen = new Set();
    const pushView = (aid, label) => {
      if (!aid || seen.has(aid)) return;
      seen.add(aid);
      views.push({ id: `${aid}-${views.length}`, label, url: assetUrl(aid, true) });
    };

    let title = chapterToOpen?.room?.name || (floor === 0 ? 'Ground-floor lobby' : col.name);
    if (chapterToOpen?.kind === 'room') {
      chapterToOpen.room.views.forEach((aid, idx) => pushView(aid, `${chapterToOpen.room.name} · View ${idx + 1}`));
      const pos = roomList.findIndex((r) => r.id === chapterToOpen.room.id);
      // Fill the remaining sides of the 3D 360° room with distinct connected views from the same residence (zero duplicates!)
      for (let offset = 1; offset < roomList.length && views.length < 4; offset++) {
        const nextR = roomList[(pos + offset) % roomList.length];
        if (nextR) pushView(nextR.views[0], nextR.name);
      }
    } else if (chapterToOpen?.kind === 'entry') {
      title = chapterToOpen.res.entry.label;
      pushView(chapterToOpen.step.asset, title);
      roomList.slice(0, 3).forEach((r) => pushView(r.views[0], r.name));
    } else {
      roomList.slice(0, 4).forEach((r) => pushView(r.views[0], r.name));
    }

    setPanoState({
      open: true,
      views,
      initialIndex: 0,
      title: `${floorLabel(floor)} · ${title}`,
    });
  };

  const showMinimap = activeChapter.kind === 'entry' || activeChapter.kind === 'room';

  return (
    <div className={`app-shell${reducedMotion ? ' reduced-motion' : ''}`}>
      <section ref={tourRef} id="tour" className="tour-timeline" style={tourHeightStyle}>
        <div className="sticky-stage">
          {/* Photorealistic Tower: 9fe0e918.png for Floor Selection + Dedicated 360° Tower Orbit Mode */}
          <PhotorealTower3D
            towerMode={towerMode}
            chapterKind={activeChapter.kind}
            localT={localT}
            selectedFloor={floor}
            onSelectFloor={handleSelectFloor}
            onEnterFloor={handleEnterFloor}
            lightingMode={lightingMode}
            orbitSignal={orbitSignal}
            reducedMotion={reducedMotion}
            visibleOpacity={towerOpacity}
            onOrbitChange={setOrbitInfo}
          />

          {/* Luxurious Scroll-Driven Interior Stage */}
          <InteriorStage
            chapter={activeChapter}
            nextChapter={nextChapter}
            localT={localT}
            viewAngle={viewAngle}
            lightingMode={lightingMode}
            reducedMotion={reducedMotion}
            visibleOpacity={interiorOpacity}
          />

          <div className="scrim scrim-top" />
          <div className="scrim scrim-bottom" />

          {/* Top Luxury HUD */}
          <header className="hud">
            <button type="button" className="brand" onClick={() => scrollToChapterId('intro')}>
              The Aurelia
            </button>

            <div className="hud-center">
              <div className="hud-chapter glass">
                <span className="hud-title">{activeChapter.title}</span>
                <span className="hud-count">
                  {activeIndex + 1} / {chapters.length}
                </span>
                <span className="hud-bar" aria-hidden="true">
                  <span style={{ width: `${(globalT * 100).toFixed(1)}%` }} />
                </span>
              </div>

              {/* Day / Evening / Night Mode Switcher */}
              <div className="mode-switch glass" role="group" aria-label="Time of day lighting mode">
                {LIGHTING_MODES.map((m) => {
                  const Icon = MODE_ICON[m.id];
                  const active = lightingMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`mode-btn${active ? ' active' : ''}`}
                      aria-pressed={active}
                      onClick={() => setLightingMode(m.id)}
                      title={m.desc}
                    >
                      <Icon size={13} />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hud-actions">
              <span className="hud-floor">
                {floor === 0 ? 'Ground' : `Floor ${pad2(floor)} · ${col.short}`}
              </span>
              <button type="button" className="btn ghost" onClick={() => scrollToChapterId('tower')}>
                <Building2 size={14} /> <span>Tower</span>
              </button>
              <button type="button" className="btn ghost" onClick={() => scrollToChapterId('overview')}>
                <LayoutGrid size={14} /> <span>{floor === 0 ? 'Lobby plan' : 'Residence'}</span>
              </button>
              <button
                type="button"
                className="btn ghost"
                aria-expanded={roomListOpen}
                onClick={() => setRoomListOpen((v) => !v)}
              >
                <List size={14} /> <span>Chapters</span>
              </button>
              <button
                type="button"
                className="btn ghost icon"
                aria-pressed={reducedMotion}
                onClick={() => setReducedMotion((v) => !v)}
                title={reducedMotion ? 'Enable motion' : 'Reduce motion'}
              >
                <Sparkles size={14} />
              </button>
            </div>
          </header>

          {/* Chapter Overlays */}
          <div className="overlays">
            {/* INTRO */}
            <div className={`ov ov-intro${activeChapter.kind === 'intro' ? ' active' : ''}`}>
              <p className="eyebrow">71 Storeys · Signature · Grand · Sky · Crown</p>
              <h1>
                The Aurelia
                <br />
                Residences
              </h1>
              <p className="lede">
                Hover over the 3D tower to choose your floor, shift between Day, Evening and Night, and scroll seamlessly into your residence.
              </p>
              <p className="scroll-cue">Scroll to explore the 3D tower ↓</p>
            </div>

            {/* TOWER: FLOOR SELECTION (9fe0e918.png ONLY) + DEDICATED 360° TOWER VIEW BUTTON */}
            <div className={`ov ov-tower${activeChapter.kind === 'tower' ? ' active' : ''}`}>
              <div className="orbit-bar glass">
                {towerMode === 'orbit' ? (
                  <>
                    <button
                      type="button"
                      className="btn icon"
                      aria-label="Rotate tower left"
                      onClick={() => setOrbitSignal({ type: 'step', dir: -1, id: Date.now() })}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <div className="orbit-copy">
                      <strong>360° Tower View · {orbitInfo.label}</strong>
                      <span>Drag horizontally or use arrows to orbit all 8 angles</span>
                    </div>
                    <button
                      type="button"
                      className="btn icon"
                      aria-label="Rotate tower right"
                      onClick={() => setOrbitSignal({ type: 'step', dir: 1, id: Date.now() })}
                    >
                      <ChevronRight size={16} />
                    </button>
                    <button
                      type="button"
                      className="btn icon"
                      aria-label="Reset camera angle"
                      onClick={() => setOrbitSignal({ type: 'reset', id: Date.now() })}
                      title="Reset to 0°"
                    >
                      <RotateCw size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn accent"
                      onClick={() => setTowerMode('select')}
                    >
                      Floor Selection
                    </button>
                  </>
                ) : (
                  <>
                    <div className="orbit-copy">
                      <strong>Floor Selection · Cursor Mode</strong>
                      <span>Glide cursor over the tower to highlight any floor · Click to enter</span>
                    </div>
                    <button
                      type="button"
                      className="btn accent"
                      onClick={() => setTowerMode('orbit')}
                    >
                      <Compass size={14} /> 360° View
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* 3D ASCENT */}
            <div className={`ov ov-ascent${activeChapter.kind === 'ascent' ? ' active' : ''}`}>
              <div className="ascent-card glass">
                <span className="eyebrow">{floor === 0 ? 'Approaching' : 'Ascending 3D Façade'}</span>
                <div className="ascent-num">{ascentFloorNum}</div>
                <span className="muted-note">
                  {floor === 0 ? 'Main Entrance · Ground Floor' : `${floorLabel(floor)} · ${col.name}`}
                </span>
              </div>
            </div>

            {/* EXTERIOR ARRIVAL — Clean Floating Editorial Title (reference.mp4 style) */}
            <div className={`ov ov-arrival${activeChapter.kind === 'arrival' ? ' active' : ''}`}>
              {activeChapter.kind === 'arrival' && (
                <div className="wave-caption">
                  <p className="eyebrow">{col.name}</p>
                  <h2>{floor === 0 ? 'Ground Floor' : `Level ${pad2(floor)}`}</h2>
                  <p className="wave-sub">{activeChapter.res.arrival.caption}</p>
                  <p className="scroll-cue">Keep scrolling to enter the residence ↓</p>
                </div>
              )}
            </div>

            {/* ENTRY */}
            <div className={`ov ov-entry${activeChapter.kind === 'entry' ? ' active' : ''}`}>
              {activeChapter.kind === 'entry' && (
                <div className="wave-caption">
                  <p className="eyebrow">
                    {floor === 0 ? 'Ground Floor' : `Level ${pad2(floor)}`} · {col.name}
                  </p>
                  <h2>{activeChapter.res.entry.label}</h2>
                  <p className="wave-sub">{activeChapter.step.caption}</p>
                  <div className="room-controls">
                    <button type="button" className="btn accent" onClick={() => openRoom360(activeChapter)}>
                      <Compass size={14} /> 360° Interior
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* ROOM TOUR — Clean Floating Serif Title + Frosted Glass Residence Card */}
            <div className={`ov ov-room${activeChapter.kind === 'room' ? ' active' : ''}`}>
              {activeChapter.kind === 'room' && (
                <div className="wave-caption">
                  <p className="eyebrow">
                    {floor === 0 ? 'Ground Floor · Lobby' : `Level ${pad2(floor)} · ${col.name}`}
                  </p>
                  <h2>{activeChapter.room.name}</h2>
                  <div className="wave-hairline" />
                  <div className="room-controls">
                    {activeChapter.room.views.length > 1 && (
                      <div className="angle-pills" role="group" aria-label="Room angles">
                        {activeChapter.room.views.map((_, idx) => {
                          const cur = viewAngle[activeChapter.id] || 0;
                          return (
                            <button
                              key={idx}
                              type="button"
                              className={`pill${cur === idx ? ' active' : ''}`}
                              onClick={() => setViewAngle((prev) => ({ ...prev, [activeChapter.id]: idx }))}
                            >
                              View {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <button type="button" className="btn accent" onClick={() => openRoom360(activeChapter)}>
                      <Compass size={14} /> 360° Interior
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* OVERVIEW */}
            <div className={`ov ov-overview${activeChapter.kind === 'overview' ? ' active' : ''}`}>
              {activeChapter.kind === 'overview' && (
                <FloorPlanOverview
                  floor={floor}
                  onJump={(id) => scrollToChapterId(id)}
                  onEntireTower={() => scrollToChapterId('tower')}
                  onOpen360={(customCh) => openRoom360(customCh || activeChapter)}
                />
              )}
            </div>
          </div>

          {/* Frosted Translucent Glass Residence Card (reference.mp4 right-hand card during arrival/entry/rooms) */}
          {(activeChapter.kind === 'arrival' || activeChapter.kind === 'entry' || activeChapter.kind === 'room') && (
            <aside className="wave-glass-card" aria-label="Residence overview">
              <div className="wgc-head">
                <span className="wgc-num">{floorShort(floor)}</span>
                <div className="wgc-meta">
                  <strong>{col.name}</strong>
                  <span>{floor === 0 ? 'Main Arrival & Lounge' : `Level ${pad2(floor)} · Panoramic`}</span>
                </div>
              </div>

              <div className="wgc-rooms" role="list">
                {chapters
                  .filter((c) => c.kind === 'room')
                  .map((rc) => {
                    const isCur = rc.id === activeChapter.id;
                    return (
                      <button
                        key={rc.id}
                        type="button"
                        className={`wgc-room-item${isCur ? ' active' : ''}`}
                        onClick={() => scrollToChapterIndex(rc.index)}
                      >
                        <span className="wgc-dot" />
                        <span>{rc.title}</span>
                      </button>
                    );
                  })}
              </div>

              <button
                type="button"
                className="wgc-minimap"
                onClick={() => scrollToChapterId('overview')}
                aria-label="Open full residence floor plan"
              >
                <PlanSvg floor={floor} activeId={activeChapter.id} interactive={false} />
              </button>

              <div className="wgc-foot">
                <button type="button" className="btn accent" onClick={() => openRoom360(activeChapter)}>
                  <Compass size={13} /> 360° Room
                </button>
                <button type="button" className="btn ghost" onClick={() => scrollToChapterId('overview')}>
                  <LayoutGrid size={13} /> Plan
                </button>
              </div>
            </aside>
          )}

          {/* Prev / Next Chapter Arrows */}
          <nav className="chapter-nav" aria-label="Chapter navigation">
            <button
              type="button"
              className="btn nav-btn glass"
              disabled={!prevChapter}
              onClick={() => scrollToChapterIndex(activeIndex - 1)}
            >
              <ChevronLeft size={15} />
              <span className="lbl">{prevChapter ? `Prev: ${prevChapter.title}` : 'Start'}</span>
            </button>
            <button
              type="button"
              className="btn nav-btn glass"
              disabled={!nextChapter}
              onClick={() => scrollToChapterIndex(activeIndex + 1)}
            >
              <span className="lbl">{nextChapter ? `Next: ${nextChapter.title}` : 'End'}</span>
              <ChevronRight size={15} />
            </button>
          </nav>

          {/* Chapters Drawer */}
          {roomListOpen && (
            <div className="chapters-drawer glass" role="dialog" aria-label="Jump to chapter">
              <div className="drawer-head">
                <strong>Tour chapters</strong>
                <button type="button" className="btn icon" onClick={() => setRoomListOpen(false)} aria-label="Close">
                  <X size={15} />
                </button>
              </div>
              <ol>
                {chapters.map((ch) => (
                  <li key={ch.id}>
                    <button
                      type="button"
                      className={ch.index === activeIndex ? 'current' : ''}
                      onClick={() => {
                        setRoomListOpen(false);
                        scrollToChapterIndex(ch.index);
                      }}
                    >
                      <span>{ch.title}</span>
                      <small>{ch.index + 1}</small>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </section>

      {/* Natural page exit below the scroll tour */}
      <footer className="after-tour">
        <div className="after-inner">
          <p className="eyebrow">The Aurelia Residences</p>
          <h2>
            {floorLabel(floor)} · {col.name}
          </h2>
          <p>
            Return to the 3D tower to explore another floor or lighting mode, or revisit the full residence floor plan.
          </p>
          <div className="after-actions">
            <button type="button" className="btn accent" onClick={() => scrollToChapterId('tower')}>
              <Building2 size={14} /> Entire 3D Tower
            </button>
            <button type="button" className="btn" onClick={() => scrollToChapterId('overview')}>
              <LayoutGrid size={14} /> {floor === 0 ? 'Lobby Plan' : 'Entire Residence'}
            </button>
            <button type="button" className="btn ghost" onClick={() => scrollToChapterId('intro')}>
              Restart Tour
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Spatial Room Viewer (Crisp Multi-Angle Look-Around + Verified 360° Support) */}
      <Panorama360Modal
        open={panoState.open}
        views={panoState.views}
        initialIndex={panoState.initialIndex}
        title={panoState.title}
        onClose={() => setPanoState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
