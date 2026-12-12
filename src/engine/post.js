import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

/**
 * Desktop post stack: MSAA HDR render -> ground-truth ambient occlusion (rooms only) -> soft bloom on lamps and sun glints -> tone map.
 * AO is what grounds furniture and corners; bloom makes lights and bright glass read as light. Both can be shed if the frame rate drops.
 */
export function createPost(renderer, scene, camera) {
  const size = renderer.getSize(new THREE.Vector2()), pr = renderer.getPixelRatio();
  const target = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target); composer.setPixelRatio(pr); composer.setSize(size.x, size.y);
  const renderPass = new RenderPass(scene, camera);
  const ao = new GTAOPass(scene, camera, size.x, size.y);
  ao.output = GTAOPass.OUTPUT.Default; ao.blendIntensity = 1.0;
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.22, 0.65, 0.9);
  composer.addPass(renderPass); composer.addPass(ao); composer.addPass(bloom); composer.addPass(new OutputPass());
  const state = { aoAllowed: true, bloomAllowed: true, mode: '' };
  const interior = new Set(['plan', 'inside']);
  function tune(actId) {
    const indoors = interior.has(actId), key = actId === 'plan' ? 'plan' : indoors ? 'in' : 'out';
    ao.enabled = state.aoAllowed && indoors; bloom.enabled = state.bloomAllowed;
    if (key !== state.mode) {
      state.mode = key;
      if (indoors) { ao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 12, distanceFallOff: 1, screenSpaceRadius: false }); ao.blendIntensity = 1.0; bloom.strength = 0.28; bloom.threshold = 0.85; }
      if (key === 'plan') { ao.updateGtaoMaterial({ radius: 0.9, distanceExponent: 1.6, thickness: 1.5, scale: 1.5, samples: 16, distanceFallOff: 1, screenSpaceRadius: false }); ao.blendIntensity = 1.0; bloom.strength = 0.05; bloom.threshold = 1.2; }
      else if (!indoors) { bloom.strength = 0.16; bloom.threshold = 0.95; }
    }
  }
  return {
    render(actId) { tune(actId); composer.render(); },
    setSize(w, h) { composer.setSize(w, h); },
    setPixelRatio(v) { composer.setPixelRatio(v); },
    /** Shed cost: first AO, then bloom. Returns what is still on. */
    degrade() { if (state.aoAllowed) { state.aoAllowed = false; return 'no-ao'; } if (state.bloomAllowed) { state.bloomAllowed = false; return 'no-bloom'; } return 'minimal'; },
    get state() { return state; }
  };
}
