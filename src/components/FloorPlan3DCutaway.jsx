import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Compass, Layers, Building2, ArrowUpRight } from 'lucide-react';
import { assetUrl, collectionFor, floorLabel, pad2, LOBBY, RESIDENCES } from '../data/tourData';

function parsePolygon(ptsStr) {
  return ptsStr
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(',').map(Number);
      return { x, y };
    });
}

function polyCenter(pts) {
  let sx = 0, sy = 0;
  pts.forEach((p) => { sx += p.x; sy += p.y; });
  return { x: sx / pts.length, y: sy / pts.length };
}

function polyBounds(pts) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  pts.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  });
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}

// Convert 1376x768 plan pixel coords -> 3D world coords centered at (0, 0)
const SCALE = 0.015;
const toWorldX = (px) => (px - 688) * SCALE;
const toWorldZ = (py) => (py - 384) * SCALE;

export default function FloorPlan3DCutaway({
  floor,
  onWalkInside,
  onJumpInTour,
  onSwitch2D,
  onEntireTower,
}) {
  const hostRef = useRef(null);
  const isLobby = floor === 0;
  const col = collectionFor(floor);
  const res = isLobby ? null : RESIDENCES[col.id];
  const plan = isLobby ? LOBBY.plan : res.plan;

  const rooms = useMemo(() => {
    const raw = isLobby ? LOBBY.rooms : res.rooms;
    return raw.map((r, idx) => {
      const firstPolyStr = Array.isArray(r.hotspot) ? r.hotspot[0] : r.hotspot;
      const pts = firstPolyStr ? parsePolygon(firstPolyStr) : [{ x: 688, y: 384 }];
      const center = polyCenter(pts);
      const bounds = polyBounds(pts);
      const isWater = r.id.includes('terrace') || r.id.includes('pool');
      const isBalcony = r.id.includes('balcony') || isWater;
      return {
        num: pad2(idx + 1),
        id: r.id,
        name: r.name,
        viewUrl: assetUrl(r.views[0], true),
        views: r.views,
        pts,
        center,
        bounds,
        isWater,
        isBalcony,
      };
    });
  }, [isLobby, res]);

  const [activeRoomId, setActiveRoomId] = useState(rooms[0]?.id || null);
  const [hoveredRoomId, setHoveredRoomId] = useState(null);
  const [pinCoords, setPinCoords] = useState([]);

  useEffect(() => {
    setActiveRoomId(rooms[0]?.id || null);
    setHoveredRoomId(null);
  }, [rooms]);

  const highlightId = hoveredRoomId || activeRoomId;
  const highlightRoom = rooms.find((r) => r.id === highlightId) || rooms[0];
  const hoveredRoom = hoveredRoomId ? rooms.find((r) => r.id === hoveredRoomId) : null;
  const hoveredPin = hoveredRoom ? pinCoords.find((p) => p.id === hoveredRoom.id) : null;

  const hoverRef = useRef(highlightId);
  useEffect(() => {
    hoverRef.current = highlightId;
  }, [highlightId]);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090b10);
    scene.fog = new THREE.FogExp2(0x090b10, 0.018);

    const camera = new THREE.PerspectiveCamera(36, container.clientWidth / container.clientHeight, 0.2, 120);
    camera.position.set(0, 17.5, 11.5);
    camera.lookAt(0, 0, 0.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Architectural Scale-Model Studio Lighting (Casa Cresta night-luxury mood)
    scene.add(new THREE.AmbientLight(0x9fb2cf, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.5);
    keyLight.position.set(12, 22, 10);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x5278b8, 0.75);
    rimLight.position.set(-14, 14, -12);
    scene.add(rimLight);

    // Dark obsidian architectural plinth / site table
    const siteMat = new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.9, metalness: 0.12 });
    const site = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), siteMat);
    site.rotation.x = -Math.PI / 2;
    site.position.y = -0.35;
    site.receiveShadow = true;
    scene.add(site);

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);

    // Base architectural floor slab carrying the subtle tinted 2D drawing underneath
    const slabMat = new THREE.MeshStandardMaterial({ color: 0x1d1c1b, roughness: 0.7, metalness: 0.15 });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(20.8, 0.32, 11.6), slabMat);
    slab.position.y = -0.17;
    slab.receiveShadow = true;
    modelGroup.add(slab);

    const loader = new THREE.TextureLoader();
    const planTex = loader.load(assetUrl(plan.asset, true));
    planTex.colorSpace = THREE.SRGBColorSpace;
    const planTopMat = new THREE.MeshStandardMaterial({
      map: planTex,
      color: 0xcabaa4,
      roughness: 0.78,
      metalness: 0.08,
    });
    const planTop = new THREE.Mesh(new THREE.PlaneGeometry(20.64, 11.52), planTopMat);
    planTop.rotation.x = -Math.PI / 2;
    planTop.position.y = 0.01;
    planTop.receiveShadow = true;
    modelGroup.add(planTop);

    // Extruded 3D Cutaway Walls & Warm Illuminated Interior Room Floors
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6ddd0, roughness: 0.52, metalness: 0.05 });
    const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x20222a, roughness: 0.65 });
    const glassRailMat = new THREE.MeshStandardMaterial({
      color: 0x7cb0cc,
      transparent: true,
      opacity: 0.42,
      roughness: 0.15,
      metalness: 0.6,
    });
    const poolWaterMat = new THREE.MeshStandardMaterial({
      color: 0x3da8cc,
      emissive: 0x1c7294,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.25,
    });

    const roomGlowMats = new Map();
    const roomLights = new Map();
    const disposables = [siteMat, slabMat, planTex, planTopMat, wallMat, wallCapMat, glassRailMat, poolWaterMat];

    rooms.forEach((rm) => {
      const cx = toWorldX(rm.center.x);
      const cz = toWorldZ(rm.center.y);

      // Luminous warm interior room floor pad (brightens dramatically on hover/active!)
      const glowMat = new THREE.MeshStandardMaterial({
        color: rm.isWater ? 0x3da8cc : 0x5c4b37,
        emissive: new THREE.Color(rm.isWater ? 0x2fa0c7 : 0xffbe66),
        emissiveIntensity: rm.isWater ? 0.65 : 0.34,
        transparent: true,
        opacity: rm.isWater ? 0.78 : 0.42,
        roughness: 0.5,
      });
      roomGlowMats.set(rm.id, glowMat);
      disposables.push(glowMat);

      const shape = new THREE.Shape();
      rm.pts.forEach((p, idx) => {
        const wx = toWorldX(p.x);
        const wz = -toWorldZ(p.y);
        if (idx === 0) shape.moveTo(wx, wz);
        else shape.lineTo(wx, wz);
      });
      shape.closePath();

      const floorPadGeo = new THREE.ShapeGeometry(shape);
      const floorPad = new THREE.Mesh(floorPadGeo, rm.isWater ? poolWaterMat : glowMat);
      floorPad.rotation.x = -Math.PI / 2;
      floorPad.position.y = 0.04;
      modelGroup.add(floorPad);
      disposables.push(floorPadGeo);

      // Build clean 3D cutaway perimeter walls along each polygon edge
      const wallH = rm.isBalcony ? 0.42 : 1.08;
      const wallT = rm.isBalcony ? 0.06 : 0.14;
      for (let i = 0; i < rm.pts.length; i++) {
        const a = rm.pts[i];
        const b = rm.pts[(i + 1) % rm.pts.length];
        const ax = toWorldX(a.x), az = toWorldZ(a.y);
        const bx = toWorldX(b.x), bz = toWorldZ(b.y);
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.25) continue;

        const wGeo = new THREE.BoxGeometry(len, wallH, wallT);
        const wMesh = new THREE.Mesh(wGeo, rm.isBalcony ? glassRailMat : wallMat);
        wMesh.position.set((ax + bx) / 2, wallH / 2, (az + bz) / 2);
        wMesh.rotation.y = -Math.atan2(bz - az, bx - ax);
        wMesh.castShadow = !rm.isBalcony;
        wMesh.receiveShadow = true;
        modelGroup.add(wMesh);
        disposables.push(wGeo);

        if (!rm.isBalcony) {
          // Dark architectural cutaway top cap (signature Casa Cresta model look!)
          const capGeo = new THREE.BoxGeometry(len + 0.02, 0.05, wallT + 0.03);
          const cap = new THREE.Mesh(capGeo, wallCapMat);
          cap.position.set((ax + bx) / 2, wallH + 0.025, (az + bz) / 2);
          cap.rotation.y = wMesh.rotation.y;
          modelGroup.add(cap);
          disposables.push(capGeo);
        }
      }

      // Warm interior architectural point light for key rooms
      const pl = new THREE.PointLight(rm.isWater ? 0x62ccf0 : 0xffc878, 1.4, 6.2);
      pl.position.set(cx, 0.85, cz);
      modelGroup.add(pl);
      roomLights.set(rm.id, pl);
    });

    // Interactive gentle 3D tilt / orbit drag on the cutaway model
    const camState = { yaw: 0, targetYaw: 0, pitch: 0.96, targetPitch: 0.96, dist: 20.8, targetDist: 20.8 };
    let drag = null;
    const el = renderer.domElement;

    const onDown = (e) => {
      if (e.button !== 0) return;
      el.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      camState.targetYaw = Math.max(-0.85, Math.min(0.85, camState.targetYaw - dx * 0.0045));
      camState.targetPitch = Math.max(0.55, Math.min(1.42, camState.targetPitch + dy * 0.0045));
    };
    const onUp = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    const projVec = new THREE.Vector3();
    let raf = 0;
    let frameTick = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      camState.yaw += (camState.targetYaw - camState.yaw) * 0.1;
      camState.pitch += (camState.targetPitch - camState.pitch) * 0.1;
      camState.dist += (camState.targetDist - camState.dist) * 0.1;

      const rHoriz = Math.cos(camState.pitch) * camState.dist;
      const y = Math.sin(camState.pitch) * camState.dist;
      camera.position.set(Math.sin(camState.yaw) * rHoriz, y, Math.cos(camState.yaw) * rHoriz);
      camera.lookAt(0, 0, 0.35);

      // Smoothly illuminate the hovered/selected room inside the 3D cutaway
      const activeId = hoverRef.current;
      rooms.forEach((rm) => {
        const isOn = rm.id === activeId;
        const gm = roomGlowMats.get(rm.id);
        const pl = roomLights.get(rm.id);
        if (gm && !rm.isWater) {
          gm.emissiveIntensity += ((isOn ? 1.15 : 0.28) - gm.emissiveIntensity) * 0.14;
          gm.opacity += ((isOn ? 0.68 : 0.34) - gm.opacity) * 0.14;
        }
        if (pl) {
          pl.intensity += ((isOn ? 4.2 : 1.1) - pl.intensity) * 0.14;
        }
      });

      renderer.render(scene, camera);

      // Project 3D room centers into 2D screen coordinates for the numbered circle pins
      if (frameTick % 2 === 0 && container.clientWidth > 0) {
        const w = container.clientWidth;
        const h = container.clientHeight;
        const nextPins = rooms.map((rm) => {
          projVec.set(toWorldX(rm.center.x), 0.72, toWorldZ(rm.center.y));
          projVec.project(camera);
          return {
            id: rm.id,
            num: rm.num,
            name: rm.name,
            x: (projVec.x * 0.5 + 0.5) * w,
            y: (-projVec.y * 0.5 + 0.5) * h,
          };
        });
        setPinCoords(nextPins);
      }
      frameTick += 1;
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [rooms, plan.asset]);

  return (
    <div className="cutaway-3d-shell">
      <div className="cutaway-canvas-host" ref={hostRef} />

      {/* Top-right Mode Pill (3D Cutaway vs 2D Blueprint + Entire Tower) */}
      <div className="cutaway-top-bar">
        <div className="cutaway-badge glass">
          <span className="eyebrow" style={{ margin: 0 }}>
            {isLobby ? 'Ground Floor · 3D Cutaway' : `${floorLabel(floor)} · ${col.name}`}
          </span>
          <small>Drag to tilt 3D model · Hover any room number</small>
        </div>
        <div className="cutaway-mode-pills">
          <button type="button" className="btn accent" aria-pressed="true">
            <Layers size={14} /> 3D Cutaway
          </button>
          <button type="button" className="btn glass" onClick={onSwitch2D}>
            2D Blueprint
          </button>
          <button type="button" className="btn glass" onClick={onEntireTower}>
            <Building2 size={14} /> Entire Tower
          </button>
        </div>
      </div>

      {/* Numbered 3D Room Pins (01, 02, 03…) projected directly over the 3D cutaway rooms */}
      <div className="cutaway-pins">
        {pinCoords.map((pin) => {
          const isActive = pin.id === highlightId;
          return (
            <button
              key={pin.id}
              type="button"
              className={`room-pin${isActive ? ' active' : ''}`}
              style={{ transform: `translate3d(${pin.x.toFixed(1)}px, ${pin.y.toFixed(1)}px, 0)` }}
              onMouseEnter={() => {
                setHoveredRoomId(pin.id);
                setActiveRoomId(pin.id);
              }}
              onMouseLeave={() => setHoveredRoomId(null)}
              onClick={() => {
                const rm = rooms.find((r) => r.id === pin.id);
                if (rm) onWalkInside(rm);
              }}
              aria-label={`Room ${pin.num}: ${pin.name}. Click to walk inside 360° view`}
            >
              {pin.num}
            </button>
          );
        })}
      </div>

      {/* Casa Cresta-style Floating Room Photo Preview Card on Hover */}
      {hoveredRoom && hoveredPin && (
        <div
          className="cutaway-hover-card glass"
          style={{
            left: `${Math.min(Math.max(hoveredPin.x + 26, 20), (hostRef.current?.clientWidth || 1000) - 290)}px`,
            top: `${Math.min(Math.max(hoveredPin.y - 110, 82), (hostRef.current?.clientHeight || 700) - 230)}px`,
          }}
        >
          <img src={hoveredRoom.viewUrl} alt={hoveredRoom.name} />
          <div className="chc-body">
            <strong>
              {hoveredRoom.num} · {hoveredRoom.name}
            </strong>
            <span>Click to open 360° view</span>
          </div>
        </div>
      )}

      {/* Casa Cresta-style Architectural Bottom Room Dock */}
      {highlightRoom && (
        <div className="cutaway-bottom-dock glass">
          <div className="cbd-left">
            <span className="cbd-num">{highlightRoom.num}</span>
            <div className="cbd-info">
              <span className="eyebrow" style={{ margin: 0 }}>
                {isLobby ? 'GROUND LEVEL' : `LEVEL ${pad2(floor)}`} · ROOM {highlightRoom.num}
              </span>
              <h3>{highlightRoom.name}</h3>
            </div>
          </div>

          <div className="cbd-actions">
            <button
              type="button"
              className="btn accent"
              onClick={() => onWalkInside(highlightRoom)}
            >
              <Compass size={14} /> Walk Inside 360°
            </button>
            <button
              type="button"
              className="btn ghost"
              onClick={() => onJumpInTour(highlightRoom.id)}
            >
              View in Tour <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
