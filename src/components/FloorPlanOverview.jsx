import React, { useState } from 'react';
import { ArrowRight, Compass, Building2, Layers } from 'lucide-react';
import { assetUrl, collectionFor, floorLabel, LOBBY, RESIDENCES } from '../data/tourData';
import FloorPlan3DCutaway from './FloorPlan3DCutaway';

export function PlanSvg({ floor, activeId, interactive, onJump }) {
  const isLobby = floor === 0;
  const col = collectionFor(floor);
  const res = isLobby ? null : RESIDENCES[col.id];
  const planAsset = isLobby ? LOBBY.plan.asset : res.plan.asset;
  const items = isLobby
    ? LOBBY.rooms.map((r) => ({ id: r.id, name: r.name, hotspot: r.hotspot }))
    : [
        { id: 'entry', name: res.entry.label, hotspot: res.entry.hotspot },
        ...res.rooms.map((r) => ({ id: r.id, name: r.name, hotspot: r.hotspot })),
      ];

  return (
    <svg viewBox="0 0 1376 768" preserveAspectRatio="xMidYMid meet" role="img" aria-label="2D Floor Plan">
      <image href={assetUrl(planAsset, true)} x="0" y="0" width="1376" height="768" preserveAspectRatio="xMidYMid meet" />
      {items.map((item) => {
        if (!item.hotspot) return null;
        const polys = Array.isArray(item.hotspot) ? item.hotspot : [item.hotspot];
        return polys.map((pts, i) => (
          <polygon
            key={`${item.id}-${i}`}
            points={pts}
            className={`plan-hotspot${item.id === activeId ? ' is-active' : ''}`}
            data-target={item.id}
            tabIndex={interactive ? 0 : undefined}
            role={interactive ? 'button' : undefined}
            aria-label={interactive ? `Jump to ${item.name}` : undefined}
            onClick={interactive ? () => onJump(item.id) : undefined}
            onKeyDown={
              interactive
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onJump(item.id);
                    }
                  }
                : undefined
            }
          >
            <title>{item.name}</title>
          </polygon>
        ));
      })}
    </svg>
  );
}

export default function FloorPlanOverview({ floor, onJump, onEntireTower, onOpen360 }) {
  const [viewMode, setViewMode] = useState('3d'); // Default to the layout.mp4 3D Cutaway Plan!
  const isLobby = floor === 0;
  const col = collectionFor(floor);
  const res = isLobby ? null : RESIDENCES[col.id];
  const plan = isLobby ? LOBBY.plan : res.plan;
  const overviewImg = isLobby ? LOBBY.overviewImage : res.overviewImage;
  const items = isLobby
    ? LOBBY.rooms.map((r) => ({ id: r.id, name: r.name }))
    : [{ id: 'entry', name: res.entry.label }, ...res.rooms.map((r) => ({ id: r.id, name: r.name }))];

  if (viewMode === '3d') {
    return (
      <FloorPlan3DCutaway
        floor={floor}
        onWalkInside={(roomObj) => onOpen360({ kind: 'room', id: roomObj.id, room: roomObj })}
        onJumpInTour={onJump}
        onSwitch2D={() => setViewMode('2d')}
        onEntireTower={onEntireTower}
      />
    );
  }

  let statusLine = `${plan.drawingLabel} · ${plan.status}`;
  if (!isLobby) {
    const [from, to] = plan.drawnFor;
    const exact = floor >= from && floor <= to;
    statusLine = exact
      ? `${plan.drawingLabel} · ${plan.status}.`
      : `${plan.drawingLabel} (representative for ${floorLabel(floor)}).`;
  }

  return (
    <div className="overview-card glass">
      <div className="ovw-plan-box">
        <PlanSvg floor={floor} activeId={null} interactive onJump={onJump} />
      </div>
      <div className="ovw-side">
        <p className="eyebrow">{isLobby ? 'Ground Floor · Lobby' : `${floorLabel(floor)} · ${col.name}`}</p>
        <h2>{plan.title}</h2>
        <p className="muted-note">{statusLine}</p>
        <ul className="ovw-index">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => onJump(item.id)}>
                <span>{item.name}</span>
                <ArrowRight size={13} />
              </button>
            </li>
          ))}
        </ul>
        {overviewImg && (
          <figure className="ovw-figure">
            <img src={assetUrl(overviewImg)} alt={`${plan.title} overview`} loading="lazy" />
            <figcaption>Residence overview render</figcaption>
          </figure>
        )}
        <div className="ovw-actions">
          <button type="button" className="btn accent" onClick={() => setViewMode('3d')}>
            <Layers size={14} /> 3D Cutaway Plan
          </button>
          <button type="button" className="btn" onClick={onEntireTower}>
            <Building2 size={14} /> Entire tower
          </button>
          <button type="button" className="btn ghost" onClick={() => onOpen360()}>
            <Compass size={14} /> 360° Room
          </button>
        </div>
      </div>
    </div>
  );
}
