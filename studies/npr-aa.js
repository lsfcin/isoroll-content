// Study #2 anti-aliasing variants: mode table, URL parsing, the preink/FXAA/resolve passes and the render-target scale.
import * as THREE from './vendor/index.js';
import { createPass } from './toon-pipeline-post.js';
import { resizeRig } from './toon-pipeline-targets.js';
import { fxaaFrag, RESOLVE_FRAG } from './npr-aa-glsl.js';

// First value = default (today's behaviour); the dock buttons and the URL share these. `aa=1|0` still work (legacy|off).
export const AA_MODES = ['legacy', 'off', 'msaa', 'fxaa', 'preink', 'analytic', 'ss15'];
export const AA_PARAMS = { aa: AA_MODES, bandaa: ['0', '1'] };
const PHONE_CSS_W = 650;

// msaa: beauty MSAA; fxaa: '' | 'post' (after composite) | 'pre' (beauty only, before ink); inkCov: coverage ink; bandAA: fwidth cel bands; ss: target scale
const mode = (msaa, fxaa = '', inkCov = 0, bandAA = 0, ss = 1) => ({ msaa, fxaa, inkCov, bandAA, ss });
const TABLE = {
  legacy: mode(1, 'post'), off: mode(0), msaa: mode(1), fxaa: mode(0, 'post'),
  preink: mode(1, 'pre'), analytic: mode(1, '', 1, 1), ss15: mode(1, '', 0, 0, 1.5)
};

export const parseAa = v => (v === '1' ? 'legacy' : v === '0' ? 'off' : AA_MODES.includes(v) ? v : null);

let warnedPhone = false;
export function resolveAa(aa, bandaa, cssW) {
  let m = TABLE[aa] ?? TABLE.legacy;
  if (m.ss > 1 && cssW < PHONE_CSS_W) {
    if (!warnedPhone) { warnedPhone = true; console.info('aa=ss15 needs a wider screen; using msaa on phones'); }
    m = TABLE.msaa;
  }
  return { ...m, bandAA: m.bandAA || bandaa === '1' ? 1 : 0 };
}

// preScene: FXAA on the beauty (preink). fxaaScene: FXAA/copy of the composite. resolveScene: ss15 downsample.
export function createAaPasses(quadGeo, targets) {
  const make = (tex, frag, extra = {}) => {
    const uniforms = { tComp: { value: tex }, uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) }, ...extra };
    return { uniforms, ...createPass(quadGeo, uniforms, frag) };
  };
  const pre = make(targets.beauty.texture, fxaaFrag(true), { uAaOn: { value: 1.0 } });
  const fxaa = make(targets.comp.texture, fxaaFrag(false), { uAaOn: { value: 1.0 } });
  const resolve = make(targets.comp.texture, RESOLVE_FRAG);
  return {
    preUniforms: pre.uniforms, preScene: pre.scene,
    fxaaUniforms: fxaa.uniforms, fxaaScene: fxaa.scene,
    resolveUniforms: resolve.uniforms, resolveScene: resolve.scene,
    aaMats: [pre.mat, fxaa.mat, resolve.mat]
  };
}

// Reads opts.aa/bandaa: resizes the targets when MSAA or scale change, sets the AA uniforms, returns the mode.
export function applyAa(rig, opts) {
  const cfg = resolveAa(opts.aa, opts.bandaa, rig.lastCssW);
  const caps = rig.renderer.capabilities;
  const samples = cfg.msaa && caps.isWebGL2 ? Math.min(caps.maxSamples || 0, rig.lastCssW < PHONE_CSS_W ? 2 : 4) : 0;
  if (samples !== rig.currentSamples || cfg.ss !== rig.ss) {
    rig.currentSamples = samples;
    rig.ss = cfg.ss;
    resizeRig(rig, rig.lastCssW, rig.lastCssH, rig.lastDpr);
  }
  rig.compUniforms.uInkCov.value = cfg.inkCov;
  rig.shared.uBandAA.value = cfg.bandAA;
  rig.fxaaUniforms.uAaOn.value = cfg.fxaa === 'post' ? 1.0 : 0.0;
  return cfg;
}

// preink: FXAA the beauty target (ink is composited afterwards, untouched); points the composite at the right beauty.
export function renderBeautyAa(rig, cfg) {
  const pre = cfg.fxaa === 'pre';
  if (pre) {
    rig.renderer.setRenderTarget(rig.targets.beautyAA);
    rig.renderer.render(rig.preScene, rig.orthoCam);
  }
  rig.compUniforms.tBeauty.value = (pre ? rig.targets.beautyAA : rig.targets.beauty).texture;
}

// Last pass, to the canvas: ss15 downsample, otherwise FXAA (legacy, fxaa) or a plain copy.
export function renderFinal(rig, cfg) {
  rig.renderer.setRenderTarget(null);
  rig.renderer.clear();
  rig.renderer.render(cfg.ss > 1 ? rig.resolveScene : rig.fxaaScene, rig.orthoCam);
}
