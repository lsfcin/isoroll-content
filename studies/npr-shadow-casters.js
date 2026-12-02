// Study #2 static shadow casters (shcast): which scenery faces the sun and brazier maps hold, and the depth bias that goes with each choice.
import * as THREE from './vendor/index.js';
import { withDepthSwap } from './npr-shadow-proxies.js';

// back: today's maps, the faces where light leaves an object; near its base they sit a few cm off the floor, so the floor there and under
// the object reads lit (the shadow starts away from the object). front: the faces where light enters, so the footprint is in shadow.
// mid: the mean depth of both (Woo's midpoint map): two depth draws per map, merged by one full-screen pass.
const BACK_BIAS = { sunM: 0.064, noffM: 0.025, ptM: -1 }; // today's constants, kept as the reference; ptM < 0 = the brazier maps' fixed 0.004

// Packed depth of the light-entry and light-exit faces -> their mean. A texel no back face reached (cleared to white) keeps the front depth.
const MERGE_FRAG = `
  precision highp float;
  uniform sampler2D tFront;
  uniform sampler2D tBack;
  varying vec2 vUv;
  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }
  void main() {
    float f = unpackDepth16(texture2D(tFront, vUv).rg);
    float b = unpackDepth16(texture2D(tBack, vUv).rg);
    float d = b >= 1.0 ? f : 0.5 * (f + b);
    float v = clamp(d, 0.0, 1.0) * 255.0;
    gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0);
  }
`;
const MERGE_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// mats: { back, front } depth material sets; makeRT(size): a target like the maps'; drawTo(rt, scene, cam): clear, then draw.
export function createStaticCasters(renderer, mats, makeRT, drawTo) {
  const merge = new THREE.ShaderMaterial({
    uniforms: { tFront: { value: null }, tBack: { value: null } }, vertexShader: MERGE_VERT, fragmentShader: MERGE_FRAG,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), merge);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Per light camera (stable, unlike a job's index: a moving brazier redraws without the sun job): { front, back } targets the size of
  // that camera's map, made on the first mid draw.
  const scratch = new Map();

  function scratchFor(cam, size) {
    const s = scratch.get(cam);
    if (s && s.front.width === size) return s;
    if (s) { s.front.dispose(); s.back.dispose(); }
    const made = { front: makeRT(size), back: makeRT(size) };
    scratch.set(cam, made);
    return made;
  }

  // One material swap, every job drawn into targetOf(its map, its index).
  function drawAll(scene, jobs, set, targetOf) {
    withDepthSwap([scene], set, () => jobs.forEach(([rt, cam], i) => drawTo(targetOf(rt, i), scene, cam)));
  }

  function drawMid(scene, jobs) {
    const pairs = jobs.map(([rt, cam]) => scratchFor(cam, rt.width));
    drawAll(scene, jobs, mats.front, (rt, i) => pairs[i].front);
    drawAll(scene, jobs, mats.back, (rt, i) => pairs[i].back);
    jobs.forEach(([rt], i) => {
      merge.uniforms.tFront.value = pairs[i].front.texture;
      merge.uniforms.tBack.value = pairs[i].back.texture;
      renderer.setRenderTarget(rt);
      renderer.render(quadScene, quadCam);
    });
  }

  return {
    // Draws the scenery casters into each [target, camera] job the way mode (shcast) says.
    draw(mode, scene, jobs) {
      if (!jobs.length) return;
      if (mode === 'mid') drawMid(scene, jobs);
      else drawAll(scene, jobs, mode === 'back' ? mats.back : mats.front, rt => rt);
    },
    // Metres for the static maps: sun depth bias, receiver normal offset, brazier depth bias (front and mid: the dock sliders, in cm).
    bias(opts) {
      if (opts.shcast === 'back') return BACK_BIAS;
      const sunM = (opts.shbias ?? 1.5) / 100;
      return { sunM, noffM: (opts.shnoff ?? 2.5) / 100, ptM: sunM };
    },
    dispose() {
      merge.dispose();
      quad.geometry.dispose();
      for (const s of scratch.values()) { s.front.dispose(); s.back.dispose(); }
    }
  };
}
