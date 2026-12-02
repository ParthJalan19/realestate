import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RotateCcw, ZoomIn, ZoomOut, X, Play, Pause } from 'lucide-react';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export default function Panorama360Modal({ open, imageUrl, title, subtitle, onClose }) {
  const hostRef = useRef(null);
  const compassWedgeRef = useRef(null);
  const compassDegRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [autoPan, setAutoPan] = useState(true);

  const ctrlRef = useRef({
    yaw: 0,
    targetYaw: 0,
    pitch: 0,
    targetPitch: 0,
    fov: 72,
    targetFov: 72,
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
      else if (e.key === 'ArrowLeft') { setAutoPan(false); c.targetYaw -= 0.24; }
      else if (e.key === 'ArrowRight') { setAutoPan(false); c.targetYaw += 0.24; }
      else if (e.key === 'ArrowUp') c.targetPitch = clamp(c.targetPitch + 0.16, -1.35, 1.35);
      else if (e.key === 'ArrowDown') c.targetPitch = clamp(c.targetPitch - 0.16, -1.35, 1.35);
      else if (e.key === '+' || e.key === '=') c.targetFov = clamp(c.targetFov - 8, 42, 92);
      else if (e.key === '-') c.targetFov = clamp(c.targetFov + 8, 42, 92);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.classList.remove('pano-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !hostRef.current || !imageUrl) return;
    setLoading(true);
    setAutoPan(true);
    const c = ctrlRef.current;
    c.yaw = 0; c.targetYaw = 0; c.pitch = 0; c.targetPitch = 0; c.fov = 72; c.targetFov = 72; c.autoPan = true;

    const container = hostRef.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090a0d);

    const camera = new THREE.PerspectiveCamera(72, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.appendChild(renderer.domElement);

    let mesh = null;
    const loader = new THREE.TextureLoader();

    loader.load(
      imageUrl,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;

        // Pure seamless 360° spherical panorama — zero cube edges, zero fake walls!
        const geo = new THREE.SphereGeometry(24, 72, 48);
        geo.scale(-1, 1, 1);
        const mat = new THREE.MeshBasicMaterial({ map: tex });
        mesh = new THREE.Mesh(geo, mat);
        scene.add(mesh);
        setLoading(false);
      },
      undefined,
      () => setLoading(false)
    );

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
      const k = (c.fov / 72) * 0.0044;
      c.targetYaw -= dx * k;
      c.targetPitch = clamp(c.targetPitch + dy * k, -1.35, 1.35);
    };
    const onUp = (e) => {
      if (drag && e.pointerId === drag.id) drag = null;
    };
    const onWheel = (e) => {
      e.preventDefault();
      c.targetFov = clamp(c.targetFov + e.deltaY * 0.04, 42, 92);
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
      if (c.autoPan && !drag) c.targetYaw += 0.0018;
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
      const deg = Math.round((((c.yaw * 180) / Math.PI) % 360 + 360) % 360);
      if (compassWedgeRef.current) compassWedgeRef.current.style.transform = `rotate(${deg}deg)`;
      if (compassDegRef.current) compassDegRef.current.textContent = `${deg}°`;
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
      if (mesh) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [open, imageUrl]);

  if (!open || !imageUrl) return null;

  const zoomBy = (delta) => {
    ctrlRef.current.targetFov = clamp(ctrlRef.current.targetFov + delta, 42, 92);
  };
  const reset = () => {
    ctrlRef.current.targetYaw = 0;
    ctrlRef.current.targetPitch = 0;
    ctrlRef.current.targetFov = 72;
  };

  return (
    <div className="pano-modal" role="dialog" aria-modal="true" aria-label={`${title} 360° view`}>
      <div className="pano-canvas-host" ref={hostRef} />
      {loading && <div className="pano-loading">Loading 360° panorama…</div>}

      {/* Top-Left Live Compass Radar Dial */}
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

      {/* Top-Right Close Button (clear of any bottom-right badges) */}
      <button type="button" className="btn pano-close-top glass" onClick={onClose} aria-label="Close 360° view">
        <X size={16} /> Close · Esc
      </button>

      {/* Compact Centered Bottom Control Bar */}
      <div className="pano-bar pano-bar-centered glass">
        <div className="pano-meta">
          <strong>{title}</strong>
          <span>{subtitle || 'Drag 360° in any direction · Scroll to zoom'}</span>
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
        </div>
      </div>
    </div>
  );
}
