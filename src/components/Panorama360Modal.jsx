import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, ZoomIn, ZoomOut, X, Play, Pause } from 'lucide-react';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function makeFloorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8b69d';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle luxury wide-plank oak grain
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = (y / 32) % 2 === 0 ? 'rgba(130, 102, 72, 0.14)' : 'rgba(255, 246, 232, 0.10)';
    ctx.fillRect(0, y, 512, 31);
    ctx.fillStyle = 'rgba(72, 54, 38, 0.22)';
    ctx.fillRect(0, y + 31, 512, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function makeCeilingTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ece7df';
  ctx.fillRect(0, 0, 512, 512);
  // Recessed architectural coffer border with soft warm cove glow
  const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 250);
  grad.addColorStop(0, '#f7f3ec');
  grad.addColorStop(0.7, '#e6dfd4');
  grad.addColorStop(1, '#cfc5b7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = '#ffdf9e';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, 428, 428);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Panorama360Modal({ open, views = [], title, onClose }) {
  const hostRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [autoPan, setAutoPan] = useState(true);
  const compassWedgeRef = useRef(null);
  const compassDegRef = useRef(null);

  const ctrlRef = useRef({
    yaw: 0,
    targetYaw: 0,
    pitch: 0.02,
    targetPitch: 0.02,
    fov: 68,
    targetFov: 68,
    autoPan: true,
  });

  useEffect(() => {
    ctrlRef.current.autoPan = autoPan;
  }, [autoPan]);

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add('pano-open');
    const onKey = (e) => {
      const c = ctrlRef.current;
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') { setAutoPan(false); c.targetYaw -= 0.25; }
      else if (e.key === 'ArrowRight') { setAutoPan(false); c.targetYaw += 0.25; }
      else if (e.key === 'ArrowUp') c.targetPitch = clamp(c.targetPitch + 0.16, -1.28, 1.28);
      else if (e.key === 'ArrowDown') c.targetPitch = clamp(c.targetPitch - 0.16, -1.28, 1.28);
      else if (e.key === '+' || e.key === '=') c.targetFov = clamp(c.targetFov - 8, 42, 88);
      else if (e.key === '-') c.targetFov = clamp(c.targetFov + 8, 42, 88);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('pano-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !hostRef.current || !views.length) return;
    setLoading(true);
    setAutoPan(true);
    const c = ctrlRef.current;
    c.yaw = 0; c.targetYaw = 0; c.pitch = 0.02; c.targetPitch = 0.02; c.fov = 68; c.targetFov = 68; c.autoPan = true;

    const container = hostRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161412);

    const camera = new THREE.PerspectiveCamera(68, container.clientWidth / container.clientHeight, 0.1, 120);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Warm architectural interior lighting
    scene.add(new THREE.AmbientLight(0xfff5e6, 1.35));
    const ceilLight = new THREE.PointLight(0xffdfb0, 18, 40);
    ceilLight.position.set(0, 4.2, 0);
    scene.add(ceilLight);

    // Build a true 3D Architectural Room Cube (W=18, H=10.2, D=18)
    // Standing at (0,0,0) gives true 360° horizontal + full ceiling-to-floor vertical rotation!
    const W = 18;
    const H = 10.2;
    const halfW = W / 2;
    const halfH = H / 2;

    // 1. Real Architectural Floor
    const floorTex = makeFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.42, metalness: 0.08 });
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -halfH;
    scene.add(floorMesh);

    // 2. Real Coffered Architectural Ceiling + Warm Cove Trim + Modern Brass Chandelier
    const ceilTex = makeCeilingTexture();
    const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 0.72, metalness: 0.05 });
    const ceilMesh = new THREE.Mesh(new THREE.PlaneGeometry(W, W), ceilMat);
    ceilMesh.rotation.x = Math.PI / 2;
    ceilMesh.position.y = halfH;
    scene.add(ceilMesh);

    // Warm recessed LED cove border strips along all 4 ceiling edges
    const coveMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3 });
    [
      [0, halfH - 0.06, -halfW + 0.25, W - 0.6, 0.08, 0.1],
      [0, halfH - 0.06, halfW - 0.25, W - 0.6, 0.08, 0.1],
      [-halfW + 0.25, halfH - 0.06, 0, 0.1, 0.08, W - 0.6],
      [halfW - 0.25, halfH - 0.06, 0, 0.1, 0.08, W - 0.6],
    ].forEach(([x, y, z, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), coveMat);
      m.position.set(x, y, z);
      scene.add(m);
    });

    // Sculptural brass pendant chandelier overhead
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9a563, roughness: 0.25, metalness: 0.85 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 12), brassMat);
    stem.position.set(0, halfH - 0.68, 0);
    scene.add(stem);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.035, 12, 48), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, halfH - 1.35, 0);
    scene.add(ring);

    // 3. Architectural Structural Corner Columns & Baseboard/Crown Moulding (cleanly frames all 4 walls — ZERO seam!)
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x4d3b2c, roughness: 0.45, metalness: 0.15 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd8cfc2, roughness: 0.6 });
    [
      [-halfW, -halfW], [halfW, -halfW], [halfW, halfW], [-halfW, halfW],
    ].forEach(([px, pz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, H, 0.75), pillarMat);
      col.position.set(px, 0, pz);
      scene.add(col);
    });
    // Subtle baseboards around the bottom of all 4 walls
    [
      [0, -halfH + 0.18, -halfW + 0.06, W, 0.36, 0.12],
      [0, -halfH + 0.18, halfW - 0.06, W, 0.36, 0.12],
      [-halfW + 0.06, -halfH + 0.18, 0, 0.12, 0.36, W],
      [halfW - 0.06, -halfH + 0.18, 0, 0.12, 0.36, W],
    ].forEach(([x, y, z, bw, bh, bd]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), trimMat);
      m.position.set(x, y, z);
      scene.add(m);
    });

    // 4. Four Crisp Architectural Wall Bays (front, right, back, left) using the distinct room views!
    const wallDefs = [
      { pos: [0, 0, -halfW], rotY: 0 },
      { pos: [halfW, 0, 0], rotY: -Math.PI / 2 },
      { pos: [0, 0, halfW], rotY: Math.PI },
      { pos: [-halfW, 0, 0], rotY: Math.PI / 2 },
    ];

    const loader = new THREE.TextureLoader();
    let loadedCount = 0;
    const totalToLoad = 4;
    const disposables = [floorTex, ceilTex, floorMat, ceilMat, coveMat, brassMat, pillarMat, trimMat];

    wallDefs.forEach((wd, idx) => {
      const v = views[idx % views.length];
      loader.load(
        v.url,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          const mat = new THREE.MeshBasicMaterial({ map: tex });
          const geo = new THREE.PlaneGeometry(W - 0.5, H - 0.3);
          const wall = new THREE.Mesh(geo, mat);
          wall.position.set(...wd.pos);
          wall.rotation.y = wd.rotY;
          scene.add(wall);
          disposables.push(tex, mat, geo);
          loadedCount += 1;
          if (loadedCount >= 1) setLoading(false);
        },
        undefined,
        () => {
          loadedCount += 1;
          if (loadedCount >= 1) setLoading(false);
        }
      );
    });

    // Pointer drag for silky 360° look-around (horizontal + full vertical ceiling-to-floor)
    let drag = null;
    const el = renderer.domElement;
    el.style.touchAction = 'none';

    const onDown = (e) => {
      el.setPointerCapture(e.pointerId);
      setAutoPan(false);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag.x = e.clientX;
      drag.y = e.clientY;
      const k = (c.fov / 68) * 0.0046;
      c.targetYaw -= dx * k;
      c.targetPitch = clamp(c.targetPitch + dy * k, -1.28, 1.28);
    };
    const onUp = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };
    const onWheel = (e) => {
      e.preventDefault();
      c.targetFov = clamp(c.targetFov + e.deltaY * 0.04, 42, 88);
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (c.autoPan && !drag) c.targetYaw += 0.0022;
      c.yaw += (c.targetYaw - c.yaw) * 0.1;
      c.pitch += (c.targetPitch - c.pitch) * 0.1;
      c.fov += (c.targetFov - c.fov) * 0.12;
      if (Math.abs(camera.fov - c.fov) > 0.02) {
        camera.fov = c.fov;
        camera.updateProjectionMatrix();
      }
      camera.lookAt(
        Math.sin(c.yaw) * Math.cos(c.pitch),
        Math.sin(c.pitch),
        -Math.cos(c.yaw) * Math.cos(c.pitch)
      );
      // Update live Casa Cresta-style compass radar wedge & heading degrees
      const deg = Math.round((((c.yaw * 180) / Math.PI) % 360 + 360) % 360);
      if (compassWedgeRef.current) {
        compassWedgeRef.current.style.transform = `rotate(${deg}deg)`;
      }
      if (compassDegRef.current) {
        compassDegRef.current.textContent = `${deg}°`;
      }
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [open, views]);

  if (!open || !views.length) return null;

  const jumpWall = (wallIdx) => {
    setAutoPan(false);
    ctrlRef.current.targetYaw = wallIdx * (Math.PI / 2);
    ctrlRef.current.targetPitch = 0.02;
  };
  const zoomBy = (delta) => {
    ctrlRef.current.targetFov = clamp(ctrlRef.current.targetFov + delta, 42, 88);
  };
  const reset = () => {
    ctrlRef.current.targetYaw = 0;
    ctrlRef.current.targetPitch = 0.02;
    ctrlRef.current.targetFov = 68;
  };

  return (
    <div className="pano-modal" role="dialog" aria-modal="true" aria-label={`${title} 360° room view`}>
      <div className="pano-canvas-host" ref={hostRef} />
      {loading && <div className="pano-loading">Loading 3D 360° room…</div>}

      {/* Live Compass Radar Dial + Heading Readout (layout.mp4 top-left HUD) */}
      <div className="pano-compass glass" aria-hidden="true">
        <div className="compass-dial">
          <div className="compass-wedge" ref={compassWedgeRef} />
          <span className="compass-dot" />
        </div>
        <div className="compass-read">
          <strong ref={compassDegRef}>0°</strong>
          <span>LIVE 360°</span>
        </div>
      </div>

      <div className="pano-bar glass">
        <div className="pano-meta">
          <strong>{title} · 360° Interactive Interior</strong>
          <span>Drag in any direction (360° walls, ceiling &amp; floor) · Scroll to zoom</span>
        </div>

        <div className="pano-angles" role="group" aria-label="Turn to room side">
          {views.slice(0, 4).map((v, i) => (
            <button
              key={v.id}
              type="button"
              className="pano-thumb"
              onClick={() => jumpWall(i)}
              title={`Look toward ${v.label}`}
            >
              <img src={v.url} alt={v.label} />
            </button>
          ))}
        </div>

        <div className="pano-actions">
          <button type="button" className="btn icon" onClick={() => setAutoPan((v) => !v)} title="Toggle 360° auto-rotate">
            {autoPan ? <Pause size={15} /> : <Play size={15} />}
          </button>
          <button type="button" className="btn icon" onClick={() => zoomBy(8)} aria-label="Zoom out">
            <ZoomOut size={15} />
          </button>
          <button type="button" className="btn icon" onClick={() => zoomBy(-8)} aria-label="Zoom in">
            <ZoomIn size={15} />
          </button>
          <button type="button" className="btn" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
          <button type="button" className="btn accent" onClick={onClose}>
            <X size={15} /> Close · Esc
          </button>
        </div>
      </div>
    </div>
  );
}
