import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { collectionFor, floorLabel, floorShort } from '../data/tourData';

const FLOOR_H = 0.52;
const PODIUM_TOP = 3.2;
const floorY = (f) => (f === 0 ? 1.5 : PODIUM_TOP + (f - 0.5) * FLOOR_H);

function dimsForFloor(f) {
  if (f <= 30) return { w: 7.4, d: 6.0 };
  if (f <= 40) return { w: 6.9, d: 5.6 };
  if (f <= 60) return { w: 6.3, d: 5.2 };
  return { w: 5.7, d: 4.8 };
}

const MODE_THEME = {
  day: {
    skyTop: 0x5c8ec4,
    skyHorizon: 0xdbe7f2,
    skyBottom: 0xb9c7d4,
    fog: 0xcfdce8,
    sunColor: 0xfff5e4,
    sunIntensity: 2.35,
    sunPos: [38, 52, 32],
    hemiSky: 0xdcecff,
    hemiGround: 0x525962,
    hemiIntensity: 1.05,
    rimColor: 0xb8d4ff,
    rimIntensity: 0.55,
    windowEmissive: 0xffe0a8,
    windowGlow: 0.08,
    crownGlow: 0.12,
    lampGlow: 0.0,
    glassColor: 0x89aec8,
    stoneColor: 0xd9d2c5,
    contextColor: 0x9aa4b0,
    groundColor: 0x677270,
    starsOpacity: 0.0,
  },
  evening: {
    skyTop: 0x1b2342,
    skyHorizon: 0xd9804c,
    skyBottom: 0x3b2c35,
    fog: 0x573b3e,
    sunColor: 0xff9b52,
    sunIntensity: 2.6,
    sunPos: [-48, 16, 26],
    hemiSky: 0xffb380,
    hemiGround: 0x26202b,
    hemiIntensity: 0.78,
    rimColor: 0xffa663,
    rimIntensity: 0.9,
    windowEmissive: 0xffc66e,
    windowGlow: 0.72,
    crownGlow: 0.85,
    lampGlow: 1.2,
    glassColor: 0x45566d,
    stoneColor: 0xb8a898,
    contextColor: 0x3f3c47,
    groundColor: 0x2c2b30,
    starsOpacity: 0.35,
  },
  night: {
    skyTop: 0x050811,
    skyHorizon: 0x121d33,
    skyBottom: 0x070a12,
    fog: 0x0b1220,
    sunColor: 0x7ea2df,
    sunIntensity: 0.85,
    sunPos: [-28, 45, -34],
    hemiSky: 0x304975,
    hemiGround: 0x0b0d14,
    hemiIntensity: 0.52,
    rimColor: 0xd4b072,
    rimIntensity: 0.75,
    windowEmissive: 0xffcb78,
    windowGlow: 1.25,
    crownGlow: 1.6,
    lampGlow: 2.2,
    glassColor: 0x182538,
    stoneColor: 0x5d5a57,
    contextColor: 0x141924,
    groundColor: 0x0e1118,
    starsOpacity: 0.9,
  },
};

function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(MODE_THEME.evening.skyTop) },
      horizonColor: { value: new THREE.Color(MODE_THEME.evening.skyHorizon) },
      bottomColor: { value: new THREE.Color(MODE_THEME.evening.skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = h >= 0.0
          ? mix(horizonColor, topColor, pow(clamp(h, 0.0, 1.0), 0.55))
          : mix(horizonColor, bottomColor, clamp(-h * 3.0, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

function createWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090c12';
  ctx.fillRect(0, 0, 512, 64);
  for (let x = 0; x < 512; x += 16) {
    const lit = ((x * 37) % 100) > 36;
    ctx.fillStyle = lit ? '#ffd89a' : '#232c3b';
    ctx.fillRect(x + 2, 10, 12, 44);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export default function TowerScene3D({
  chapterKind,
  localT,
  selectedFloor,
  onSelectFloor,
  lightingMode,
  orbitSignal,
  reducedMotion,
  visibleOpacity,
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({
    chapterKind,
    localT,
    selectedFloor,
    lightingMode,
    reducedMotion,
    orbitYaw: 0.42,
    targetYaw: 0.42,
    orbitPitch: 0.16,
    hoveredFloor: null,
  });

  const [cursorTooltip, setCursorTooltip] = useState(null);

  useEffect(() => {
    stateRef.current.chapterKind = chapterKind;
    stateRef.current.localT = localT;
    stateRef.current.selectedFloor = selectedFloor;
    stateRef.current.lightingMode = lightingMode;
    stateRef.current.reducedMotion = reducedMotion;
  }, [chapterKind, localT, selectedFloor, lightingMode, reducedMotion]);

  // External orbit buttons / keyboard rotate requests
  useEffect(() => {
    if (!orbitSignal) return;
    if (orbitSignal.type === 'step') {
      stateRef.current.targetYaw += orbitSignal.dir * (Math.PI / 4);
    } else if (orbitSignal.type === 'reset') {
      stateRef.current.targetYaw = 0.42;
    }
  }, [orbitSignal]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(MODE_THEME.evening.fog, 0.0046);

    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.2, 400);
    camera.position.set(28, 22, 46);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Sky dome
    const skyMat = createSkyMaterial();
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 20), skyMat);
    scene.add(skyDome);

    // Subtle stars for evening/night
    const starPts = [];
    for (let i = 0; i < 420; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.44;
      const r = 175;
      starPts.push(r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPts, 3));
    const starMat = new THREE.PointsMaterial({ color: 0xf4ecd8, size: 0.75, transparent: true, opacity: 0.35 });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Lights
    const hemi = new THREE.HemisphereLight(0xffb380, 0x26202b, 0.8);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xff9b52, 2.5);
    sun.position.set(-48, 16, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 140;
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 55;
    sun.shadow.camera.bottom = -10;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xffa663, 0.85);
    rim.position.set(30, 26, -34);
    scene.add(rim);

    // Warm podium lobby light & crown accent light
    const lobbyGlowLight = new THREE.PointLight(0xffcb80, 14, 24);
    lobbyGlowLight.position.set(0, 2.2, 6.2);
    scene.add(lobbyGlowLight);

    const crownPoint = new THREE.PointLight(0xffd288, 16, 28);
    crownPoint.position.set(0, 42.5, 0);
    scene.add(crownPoint);

    // Ground & Boulevard
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x2c2b30, roughness: 0.92, metalness: 0.05 });
    const ground = new THREE.Mesh(new THREE.CircleGeometry(180, 64), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Circular arrival driveway & illuminated fountain
    const plazaMat = new THREE.MeshStandardMaterial({ color: 0x8f887d, roughness: 0.75 });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.2, 0.22, 48), plazaMat);
    plaza.position.set(0, 0.11, 2.2);
    plaza.receiveShadow = true;
    scene.add(plaza);

    const fountainRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.2, 12, 36),
      new THREE.MeshStandardMaterial({ color: 0xc8bfa8, roughness: 0.5 })
    );
    fountainRing.rotation.x = Math.PI / 2;
    fountainRing.position.set(0, 0.32, 9.2);
    scene.add(fountainRing);

    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x5fb8d9,
      emissive: 0x4ca8cc,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.35,
    });
    const waterDisc = new THREE.Mesh(new THREE.CircleGeometry(1.95, 32), waterMat);
    waterDisc.rotation.x = -Math.PI / 2;
    waterDisc.position.set(0, 0.35, 9.2);
    scene.add(waterDisc);

    // Tower Group
    const towerGroup = new THREE.Group();
    scene.add(towerGroup);

    // Shared materials
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xb8a898, roughness: 0.58, metalness: 0.12 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x8e7248, roughness: 0.35, metalness: 0.78 });
    const winTex = createWindowTexture();
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x45566d,
      roughness: 0.14,
      metalness: 0.65,
      emissive: new THREE.Color(0xffc66e),
      emissiveMap: winTex,
      emissiveIntensity: 0.7,
    });

    // Podium (Ground Floor, floor index 0)
    const pickables = [];
    const podiumGroup = new THREE.Group();
    const podiumBase = new THREE.Mesh(new THREE.BoxGeometry(14.5, 3.0, 10.2), stoneMat);
    podiumBase.position.set(0, 1.5, 0);
    podiumBase.castShadow = true;
    podiumBase.receiveShadow = true;
    podiumBase.userData.floor = 0;
    podiumGroup.add(podiumBase);
    pickables.push(podiumBase);

    // Terraced green podium wing on the left (matching architectural renders)
    const gardenMat = new THREE.MeshStandardMaterial({ color: 0x38593c, roughness: 0.9 });
    [
      { x: -8.6, y: 1.0, w: 4.4, h: 2.0, d: 8.6 },
      { x: -10.8, y: 0.6, w: 3.4, h: 1.2, d: 7.4 },
    ].forEach((t) => {
      const box = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), stoneMat);
      box.position.set(t.x, t.y, 0.4);
      box.castShadow = true;
      box.receiveShadow = true;
      podiumGroup.add(box);
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(t.w - 0.3, 0.35, t.d - 0.3), gardenMat);
      hedge.position.set(t.x, t.y + t.h / 2 + 0.18, 0.4);
      podiumGroup.add(hedge);
    });

    // Double-height glazed lobby entrance + canopy
    const lobbyGlassMat = new THREE.MeshStandardMaterial({
      color: 0xd9c298,
      emissive: 0xffc875,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.4,
    });
    const lobbyFront = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.7, 0.4), lobbyGlassMat);
    lobbyFront.position.set(0, 1.45, 5.05);
    lobbyFront.userData.floor = 0;
    podiumGroup.add(lobbyFront);
    pickables.push(lobbyFront);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.28, 3.0), bronzeMat);
    canopy.position.set(0, 2.95, 6.1);
    canopy.castShadow = true;
    podiumGroup.add(canopy);
    towerGroup.add(podiumGroup);

    // 71 Individual Residential Floors (each individually pickable for smooth cursor hover!)
    const floorMeshes = new Map();
    const slabGeoCache = new Map();
    const glassGeoCache = new Map();

    for (let f = 1; f <= 71; f++) {
      const { w, d } = dimsForFloor(f);
      const key = `${w}x${d}`;
      if (!slabGeoCache.has(key)) {
        slabGeoCache.set(key, new THREE.BoxGeometry(w + 0.24, 0.11, d + 0.24));
        glassGeoCache.set(key, new THREE.BoxGeometry(w, FLOOR_H - 0.11, d));
      }
      const y = floorY(f);

      const glassMesh = new THREE.Mesh(glassGeoCache.get(key), glassMat);
      glassMesh.position.set(0, y, 0);
      glassMesh.castShadow = true;
      glassMesh.receiveShadow = true;
      glassMesh.userData.floor = f;
      towerGroup.add(glassMesh);
      pickables.push(glassMesh);
      floorMeshes.set(f, glassMesh);

      const slabMesh = new THREE.Mesh(slabGeoCache.get(key), stoneMat);
      slabMesh.position.set(0, y - FLOOR_H / 2 + 0.05, 0);
      towerGroup.add(slabMesh);
    }

    // Vertical architectural stone pilasters running up the façade
    const shaftH = 71 * FLOOR_H;
    const pilasterGeo = new THREE.BoxGeometry(0.32, shaftH, 0.36);
    [
      [-3.55, 2.9], [-1.35, 2.98], [1.35, 2.98], [3.55, 2.9],
      [-3.55, -2.9], [3.55, -2.9],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(pilasterGeo, stoneMat);
      p.position.set(px, PODIUM_TOP + shaftH / 2, pz);
      towerGroup.add(p);
    });

    // Iconic Architectural Lattice Crown + Spire (top of Floor 71)
    const crownBaseY = PODIUM_TOP + shaftH;
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, crownBaseY, 0);
    const crownMat = new THREE.MeshStandardMaterial({
      color: 0xd8cbb4,
      emissive: 0xffcf82,
      emissiveIntensity: 0.75,
      roughness: 0.35,
      metalness: 0.55,
    });
    // Corner architectural frames
    [
      [-2.7, -2.2], [2.7, -2.2], [-2.7, 2.2], [2.7, 2.2],
      [0, 2.2], [0, -2.2],
    ].forEach(([cx, cz]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.6, 0.42), crownMat);
      col.position.set(cx, 1.8, cz);
      crownGroup.add(col);
    });
    const crownRingTop = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.34, 5.0), crownMat);
    crownRingTop.position.set(0, 3.55, 0);
    crownGroup.add(crownRingTop);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.8, 4), crownMat);
    spire.position.set(0, 5.4, 0);
    spire.rotation.y = Math.PI / 4;
    crownGroup.add(spire);
    towerGroup.add(crownGroup);

    // Luminous Hover Ring & Selected Floor Band (smoothly glides across floors!)
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xf6d591,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const hoverBand = new THREE.Mesh(new THREE.BoxGeometry(7.95, FLOOR_H + 0.06, 6.55), hoverMat);
    towerGroup.add(hoverBand);

    const selectedMat = new THREE.MeshBasicMaterial({
      color: 0xd4b072,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const selectedBand = new THREE.Mesh(new THREE.BoxGeometry(7.85, FLOOR_H + 0.04, 6.45), selectedMat);
    selectedBand.position.y = floorY(stateRef.current.selectedFloor);
    towerGroup.add(selectedBand);

    // Surrounding City Context Blocks + Trees + Street Lamps
    const contextMat = new THREE.MeshStandardMaterial({ color: 0x3f3c47, roughness: 0.85, metalness: 0.1 });
    const ctxCoords = [
      [-26, -14, 9, 14, 8], [-34, 8, 10, 9, 9], [-20, 24, 8, 7, 8],
      [25, -18, 10, 16, 9], [32, 6, 9, 11, 8], [22, 26, 8, 8, 9],
      [-8, -28, 12, 13, 8], [10, -30, 10, 18, 9], [-44, -24, 11, 20, 10],
      [42, -26, 10, 22, 10], [44, 20, 9, 12, 9], [-42, 22, 10, 10, 8],
    ];
    ctxCoords.forEach(([x, z, w, h, d]) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), contextMat);
      m.position.set(x, h / 2, z);
      m.receiveShadow = true;
      scene.add(m);
    });

    // Stylized boulevard lamps
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffd592 });
    const lamps = [];
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampMat);
      bulb.position.set(i * 4.5, 2.2, 13.5);
      scene.add(bulb);
      lamps.push(bulb);
    }

    // Raycaster & Pointer Interaction (smooth cursor floor hover + horizontal 360° orbit drag)
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let dragState = null;

    const updateHover = (clientX, clientY) => {
      const st = stateRef.current;
      if (st.chapterKind !== 'tower' && st.chapterKind !== 'intro') {
        st.hoveredFloor = null;
        setCursorTooltip(null);
        return;
      }
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      if (hits.length > 0 && hits[0].object.userData.floor !== undefined) {
        const fl = hits[0].object.userData.floor;
        st.hoveredFloor = fl;
        renderer.domElement.style.cursor = 'pointer';
        setCursorTooltip({
          floor: fl,
          x: clientX - rect.left,
          y: clientY - rect.top,
        });
      } else {
        st.hoveredFloor = null;
        renderer.domElement.style.cursor = dragState?.dragging ? 'grabbing' : 'grab';
        setCursorTooltip(null);
      }
    };

    const onPointerDown = (e) => {
      if (e.button !== 0) return;
      dragState = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        startYaw: stateRef.current.targetYaw,
        dragging: false,
        moved: false,
      };
    };

    const onPointerMove = (e) => {
      if (dragState && e.pointerId === dragState.id) {
        const dx = e.clientX - dragState.x;
        const dy = e.clientY - dragState.y;
        if (!dragState.dragging) {
          if (Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            dragState.dragging = true;
            dragState.moved = true;
            renderer.domElement.setPointerCapture(e.pointerId);
            renderer.domElement.style.cursor = 'grabbing';
          } else if (Math.abs(dy) > 12) {
            dragState = null;
            return;
          }
        }
        if (dragState?.dragging) {
          e.preventDefault();
          stateRef.current.targetYaw = dragState.startYaw - dx * 0.0072;
          return;
        }
      }
      updateHover(e.clientX, e.clientY);
    };

    const onPointerUp = (e) => {
      if (!dragState || e.pointerId !== dragState.id) return;
      const wasDrag = dragState.moved;
      dragState = null;
      if (!wasDrag && stateRef.current.hoveredFloor !== null) {
        onSelectFloor(stateRef.current.hoveredFloor);
      }
      updateHover(e.clientX, e.clientY);
    };

    const onPointerLeave = () => {
      stateRef.current.hoveredFloor = null;
      setCursorTooltip(null);
    };

    const el = renderer.domElement;
    el.style.touchAction = 'pan-y';
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Smooth interpolated lighting colors
    const curSkyTop = new THREE.Color(MODE_THEME.evening.skyTop);
    const curSkyHor = new THREE.Color(MODE_THEME.evening.skyHorizon);
    const curSkyBot = new THREE.Color(MODE_THEME.evening.skyBottom);
    const curFog = new THREE.Color(MODE_THEME.evening.fog);
    const curSunCol = new THREE.Color(MODE_THEME.evening.sunColor);
    const curHemiSky = new THREE.Color(MODE_THEME.evening.hemiSky);
    const curHemiGnd = new THREE.Color(MODE_THEME.evening.hemiGround);
    const curRimCol = new THREE.Color(MODE_THEME.evening.rimColor);
    const curGlass = new THREE.Color(MODE_THEME.evening.glassColor);
    const curStone = new THREE.Color(MODE_THEME.evening.stoneColor);
    const curCtx = new THREE.Color(MODE_THEME.evening.contextColor);
    const curGnd = new THREE.Color(MODE_THEME.evening.groundColor);

    const lookAtTarget = new THREE.Vector3(0, 19, 0);
    const camGoal = new THREE.Vector3(28, 22, 46);
    const lookGoal = new THREE.Vector3(0, 19, 0);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = stateRef.current;
      const theme = MODE_THEME[st.lightingMode] || MODE_THEME.evening;
      const k = st.reducedMotion ? 1 : 0.08;

      // Smooth Day/Evening/Night transitions
      curSkyTop.lerp(new THREE.Color(theme.skyTop), k);
      curSkyHor.lerp(new THREE.Color(theme.skyHorizon), k);
      curSkyBot.lerp(new THREE.Color(theme.skyBottom), k);
      curFog.lerp(new THREE.Color(theme.fog), k);
      curSunCol.lerp(new THREE.Color(theme.sunColor), k);
      curHemiSky.lerp(new THREE.Color(theme.hemiSky), k);
      curHemiGnd.lerp(new THREE.Color(theme.hemiGround), k);
      curRimCol.lerp(new THREE.Color(theme.rimColor), k);
      curGlass.lerp(new THREE.Color(theme.glassColor), k);
      curStone.lerp(new THREE.Color(theme.stoneColor), k);
      curCtx.lerp(new THREE.Color(theme.contextColor), k);
      curGnd.lerp(new THREE.Color(theme.groundColor), k);

      skyMat.uniforms.topColor.value.copy(curSkyTop);
      skyMat.uniforms.horizonColor.value.copy(curSkyHor);
      skyMat.uniforms.bottomColor.value.copy(curSkyBot);
      scene.fog.color.copy(curFog);
      sun.color.copy(curSunCol);
      sun.intensity += (theme.sunIntensity - sun.intensity) * k;
      sun.position.lerp(new THREE.Vector3(...theme.sunPos), k);
      hemi.color.copy(curHemiSky);
      hemi.groundColor.copy(curHemiGnd);
      hemi.intensity += (theme.hemiIntensity - hemi.intensity) * k;
      rim.color.copy(curRimCol);
      rim.intensity += (theme.rimIntensity - rim.intensity) * k;
      glassMat.color.copy(curGlass);
      glassMat.emissiveIntensity += (theme.windowGlow - glassMat.emissiveIntensity) * k;
      crownMat.emissiveIntensity += (theme.crownGlow - crownMat.emissiveIntensity) * k;
      stoneMat.color.copy(curStone);
      contextMat.color.copy(curCtx);
      groundMat.color.copy(curGnd);
      starMat.opacity += (theme.starsOpacity - starMat.opacity) * k;
      lobbyGlowLight.intensity += (theme.lampGlow * 12 + 4 - lobbyGlowLight.intensity) * k;
      crownPoint.intensity += (theme.crownGlow * 14 - crownPoint.intensity) * k;

      // Subtle auto-rotate during intro
      if (st.chapterKind === 'intro' && !st.reducedMotion && !dragState) {
        st.targetYaw += 0.0012;
      }
      st.orbitYaw += (st.targetYaw - st.orbitYaw) * (st.reducedMotion ? 1 : 0.1);

      // Selected floor band smoothly tracks chosen floor
      const selY = floorY(st.selectedFloor);
      const selDims = st.selectedFloor === 0 ? { w: 14.8, d: 10.6, h: 3.1 } : { ...dimsForFloor(st.selectedFloor), h: FLOOR_H + 0.05 };
      selectedBand.position.y += (selY - selectedBand.position.y) * 0.16;
      selectedBand.scale.x += ((selDims.w + 0.45) / 7.85 - selectedBand.scale.x) * 0.16;
      selectedBand.scale.z += ((selDims.d + 0.45) / 6.45 - selectedBand.scale.z) * 0.16;
      selectedBand.scale.y += (selDims.h / (FLOOR_H + 0.04) - selectedBand.scale.y) * 0.16;

      // Hover band smoothly glides to cursor-hovered floor
      if (st.hoveredFloor !== null) {
        const hy = floorY(st.hoveredFloor);
        const hDims = st.hoveredFloor === 0 ? { w: 15.0, d: 10.8, h: 3.15 } : { ...dimsForFloor(st.hoveredFloor), h: FLOOR_H + 0.08 };
        hoverBand.position.y += (hy - hoverBand.position.y) * 0.24;
        hoverBand.scale.x += ((hDims.w + 0.55) / 7.95 - hoverBand.scale.x) * 0.24;
        hoverBand.scale.z += ((hDims.d + 0.55) / 6.55 - hoverBand.scale.z) * 0.24;
        hoverBand.scale.y += (hDims.h / (FLOOR_H + 0.06) - hoverBand.scale.y) * 0.24;
        hoverMat.opacity += (0.52 - hoverMat.opacity) * 0.22;
      } else {
        hoverMat.opacity += (0.0 - hoverMat.opacity) * 0.18;
      }

      // Scroll-driven 3D Camera Choreography
      const t = st.localT;
      if (st.chapterKind === 'intro') {
        const r = 86 - t * 10;
        const y = 22 + t * 4;
        camGoal.set(Math.sin(st.orbitYaw) * r, y, Math.cos(st.orbitYaw) * r);
        lookGoal.set(0, 22 + t * 0.8, 0);
      } else if (st.chapterKind === 'tower') {
        const r = 76;
        const y = 26;
        camGoal.set(Math.sin(st.orbitYaw) * r, y, Math.cos(st.orbitYaw) * r);
        lookGoal.set(0, 22.5, 0);
      } else if (st.chapterKind === 'ascent') {
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const targetY = st.selectedFloor === 0 ? 2.6 : floorY(st.selectedFloor);
        const startY = 20;
        const curY = startY + (targetY - startY) * ease;
        const dist = st.selectedFloor === 0 ? 52 - ease * 36 : 52 - ease * 34;
        // Swing around gently toward the front façade as we ascend
        const yaw = st.orbitYaw * (1 - ease * 0.72);
        camGoal.set(Math.sin(yaw) * dist, curY + (1 - ease) * 3, Math.cos(yaw) * dist);
        lookGoal.set(0, curY, 0);
      } else {
        // Parked quietly at selected floor while interior renders are active
        const targetY = st.selectedFloor === 0 ? 2.4 : floorY(st.selectedFloor);
        camGoal.set(0, targetY, 16);
        lookGoal.set(0, targetY, 0);
      }

      camera.position.lerp(camGoal, st.reducedMotion ? 1 : 0.11);
      lookAtTarget.lerp(lookGoal, st.reducedMotion ? 1 : 0.11);
      camera.lookAt(lookAtTarget);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('pointerleave', onPointerLeave);
      renderer.dispose();
      if (el.parentNode) el.parentNode.removeChild(el);
    };
  }, [onSelectFloor]);

  const tipCol = cursorTooltip ? collectionFor(cursorTooltip.floor) : null;

  return (
    <div
      className="scene-3d"
      style={{
        opacity: visibleOpacity,
        pointerEvents: visibleOpacity > 0.25 && (chapterKind === 'tower' || chapterKind === 'intro') ? 'auto' : 'none',
      }}
    >
      <div className="scene-canvas" ref={mountRef} />
      {cursorTooltip && (chapterKind === 'tower' || chapterKind === 'intro') && (
        <div
          className="cursor-floor-pill"
          style={{
            transform: `translate3d(${cursorTooltip.x + 18}px, ${cursorTooltip.y - 22}px, 0)`,
          }}
        >
          <span className="cfp-badge">{floorShort(cursorTooltip.floor)}</span>
          <div className="cfp-info">
            <strong>{floorLabel(cursorTooltip.floor)}</strong>
            <span>{tipCol.name} · Click to select</span>
          </div>
        </div>
      )}
    </div>
  );
}
