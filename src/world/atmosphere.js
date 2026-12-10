import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

/** Time-of-day presets. sunI/hemi scale scene lights; interior scales indoor light; fog = horizon colour. */
export const TIMES = {
  day: { elev: 42, az: 150, turbidity: 1.4, rayleigh: 4.2, mie: 0.0012, sunColor: 0xfff3e0, sunI: 2.3, hemi: 0.75, exposure: 0.72, interior: 1.0, glow: 0, cloud: { cover: 0.34, lit: [1.0, 0.99, 0.97], shade: [0.74, 0.82, 0.94], amb: 0.95 }, skyI: 0.27, sat: 2.0, fogNear: 800, fogFar: 4200, fog: 0xb0cde8 },
  golden: { elev: 7, az: 215, turbidity: 6, rayleigh: 2.2, mie: 0.012, sunColor: 0xffb774, sunI: 3.0, hemi: 0.55, exposure: 0.95, interior: 1.12, glow: 0.35, cloud: { cover: 0.55, lit: [1.0, 0.72, 0.44], shade: [0.5, 0.42, 0.5], amb: 0.6 }, skyI: 0.55, fogNear: 450, fogFar: 2800, fog: 0xf0cfa8 },
  dusk: { elev: -1.5, az: 250, turbidity: 9, rayleigh: 3.2, mie: 0.02, sunColor: 0x8c9fe0, sunI: 0.5, hemi: 0.3, exposure: 0.8, interior: 1.5, glow: 1.3, cloud: { cover: 0.5, lit: [0.62, 0.55, 0.7], shade: [0.2, 0.2, 0.32], amb: 0.35 }, skyI: 0.8, fogNear: 400, fogFar: 2400, fog: 0x8d86a6 }
};


const CLOUD_VERT = 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const CLOUD_FRAG = `
precision highp float; varying vec3 vDir;
uniform vec3 uSun, uLit, uShade; uniform float uCover, uAmb, uGain;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; mat2 r = mat2(0.8, -0.6, 0.6, 0.8); for (int i = 0; i < 7; i++) { v += a * noise(p); p = r * p * 2.03 + 11.7; a *= 0.5; } return v; }
float density(vec2 p, float cover){ float base = fbm(p * 0.55); float d = fbm(p * 1.6 + base * 2.2); return smoothstep(1.0 - cover - 0.12, 1.0 - cover + 0.22, base * 0.7 + d * 0.45); }
void main(){
  vec3 d = normalize(vDir); if (d.y < 0.01) discard;
  vec2 uv = d.xz / (d.y + 0.12) * 1.15;                      // flatten onto a cloud deck: clouds shrink toward the horizon
  float dens = density(uv, uCover);
  vec2 sunStep = normalize(uSun.xz + 1e-4) * 0.11;           // march toward the sun for self-shadowing
  float occ = density(uv + sunStep, uCover) * 0.5 + density(uv + sunStep * 2.2, uCover) * 0.32 + density(uv + sunStep * 4.0, uCover) * 0.18;
  float light = clamp(1.0 - occ * 1.15, 0.0, 1.0);
  float silver = pow(max(dot(d, normalize(uSun)), 0.0), 8.0) * (1.0 - dens * 0.4);   // bright rims toward the sun
  vec3 col = mix(uShade, uLit, light) * uAmb + uLit * silver * 0.55;
  col *= 0.88 + 0.12 * fbm(uv * 6.0);                        // fine detail
  float cirrus = smoothstep(0.55, 0.9, fbm(vec2(uv.x * 0.9, uv.y * 4.0) + 3.0)) * 0.28 * smoothstep(0.1, 0.5, d.y);
  float a = max(dens, cirrus) * smoothstep(0.02, 0.2, d.y);
  gl_FragColor = vec4(col * uGain, a);
}`;

/**
 * Physical sky baked once per time-of-day into a cube map (cheap to draw every frame) plus a
 * prefiltered copy for reflections. Re-bakes only when the time of day changes.
 */
export function createAtmosphere(renderer, quality = {}) {
  const sky = new Sky(); sky.scale.setScalar(9000);
  const skyScene = new THREE.Scene(); skyScene.add(sky);
  const u = sky.material.uniforms;
  const cloudMat = new THREE.ShaderMaterial({ vertexShader: CLOUD_VERT, fragmentShader: CLOUD_FRAG, transparent: true, depthWrite: false, side: THREE.BackSide,
    uniforms: { uSun: { value: new THREE.Vector3(0, 1, 0) }, uLit: { value: new THREE.Vector3(1, 1, 1) }, uShade: { value: new THREE.Vector3(0.6, 0.65, 0.75) }, uCover: { value: 0.5 }, uAmb: { value: 1 }, uGain: { value: 4 } } });
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(4000, 64, 32), cloudMat); clouds.renderOrder = 2; skyScene.add(clouds);
  // saturation + zenith deepening so the day sky reads as real blue instead of pale grey
  const satU = { value: 1.0 };
  sky.material.onBeforeCompile = sh => {
    sh.uniforms.uSat = satU;
    sh.fragmentShader = 'uniform float uSat;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( retColor, 1.0 );',
      'float lum = dot(retColor, vec3(0.299,0.587,0.114)); retColor = max(vec3(0.0), mix(vec3(lum), retColor, uSat)); gl_FragColor = vec4( retColor, 1.0 );');
  };
  const size = quality.tier === 'mobile' ? 512 : 1024;
  const cubeRT = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter });
  const cubeCam = new THREE.CubeCamera(1, 20000, cubeRT);
  const pm = new THREE.PMREMGenerator(renderer);
  const sunDir = new THREE.Vector3();
  const atmo = { sky, sunDir, params: TIMES.day, envSky: null, bg: cubeRT.texture, cubeRT, id: 'day', rt: null,
    apply(id) {
      const p = TIMES[id] || TIMES.day; this.params = p; this.id = id;
      u.turbidity.value = p.turbidity; u.rayleigh.value = p.rayleigh; u.mieCoefficient.value = p.mie; u.mieDirectionalG.value = 0.8; satU.value = p.sat || 1.0;
      const phi = THREE.MathUtils.degToRad(90 - p.elev), theta = THREE.MathUtils.degToRad(p.az);
      sunDir.setFromSphericalCoords(1, phi, theta); u.sunPosition.value.copy(sunDir);
      const cu = cloudMat.uniforms, cp = p.cloud; cu.uSun.value.copy(sunDir); cu.uLit.value.fromArray(cp.lit); cu.uShade.value.fromArray(cp.shade); cu.uCover.value = cp.cover; cu.uAmb.value = cp.amb; cu.uGain.value = 1.2 / p.skyI;
      const prevTone = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
      cubeCam.update(renderer, skyScene); renderer.toneMapping = prevTone;
      const rt = pm.fromCubemap(cubeRT.texture); if (this.rt) this.rt.dispose(); this.rt = rt; this.envSky = rt.texture;
      return p;
    } };
  atmo.apply('day');
  return atmo;
}
