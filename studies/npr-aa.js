// Study #2 anti-aliasing variants: mode table, URL parsing, the preink/FXAA/resolve passes and the render-target scale.
import * as THREE from './vendor/index.js';
import { createPass } from './toon-pipeline-post.js';
import { resizeRig } from './toon-pipeline-targets.js';
import { fxaaFrag, RESOLVE_FRAG } from './npr-aa-glsl.js';

// First value = default (today's behaviour); the dock buttons and the URL share these. `aa=1|0` still work (legacy|off).
export const AA_MODES = ['legacy', 'off', 'msaa', 'fxaa', 'preink', 'analytic', 'ss15', 'ss15n', 'ss15c', 'ssink'];
// rscale: internal resolution (a fraction of the canvas, on top of the aa mode's own scale); rsup: how the final pass upscales it
export const AA_PARAMS = { aa: AA_MODES, bandaa: ['0', '1'], rscale: ['1', '0.75', '0.5'], rsup: ['linear', 'nearest'] };
const PHONE_CSS_W = 650;

// msaa: beauty MSAA; fxaa: '' | 'post' (after composite) | 'pre' (beauty only, before ink); inkCov: coverage ink; bandAA: fwidth cel bands;
// scale: ss = beauty target scale, ink = edge/mask/composite scale (default ss), cap = max dpr * scale (default none)
const mode = (msaa, fxaa = '', inkCov = 0, bandAA = 0, scale = {}) => ({ msaa, fxaa, inkCov, bandAA, ss: 1, ink: scale.ss ?? 1, cap: Infinity, ...scale });
const TABLE = {
  legacy: mode(1, 'post'), off: mode(0), msaa: mode(1), fxaa: mode(0, 'post'),
  preink: mode(1, 'pre'), analytic: mode(1, '', 1, 1), ss15: mode(1, '', 0, 0, { ss: 1.5 }),
  ss15n: mode(0, '', 0, 0, { ss: 1.5 }), ss15c: mode(0, '', 0, 0, { ss: 1.5, cap: 2 }), ssink: mode(1, '', 0, 0, { ss: 1, ink: 1.5 })
};

export const parseAa = v => (v === '1' ? 'legacy' : v === '0' ? 'off' : AA_MODES.includes(v) ? v : null);

let warnedPhone = false;
export function resolveAa(aa, bandaa, cssW, dpr = 1) {
  let m = TABLE[aa] ?? TABLE.legacy;
  if ((m.ss > 1 || m.ink > 1) && cssW < PHONE_CSS_W) {
    if (!warnedPhone) { warnedPhone = true; console.info(`aa=${aa} needs a wider screen; using msaa on phones`); }
    m = TABLE.msaa;
  }
  const capped = s => Math.min(s, Math.max(1, m.cap / dpr)); // dpr * scale <= cap
  return { ...m, ss: capped(m.ss), ink: capped(m.ink), bandAA: m.bandAA || bandaa === '1' ? 1 : 0 };
}

// preScene: FXAA on the beauty (preink). fxaaScene: FXAA/copy of the composite. resolveScene: downsample (ss15) or upscale (rscale) to the canvas.
export function createAaPasses(quadGeo, targets) {
  const make = (tex, frag, extra = {}) => {
    const uniforms = { tComp: { value: tex }, uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) }, ...extra };
    return { uniforms, ...createPass(quadGeo, uniforms, frag) };
  };
  const pre = make(targets.beauty.texture, fxaaFrag(true), { uAaOn: { value: 1.0 } });
  const fxaa = make(targets.comp.texture, fxaaFrag(false), { uAaOn: { value: 1.0 } });
  const resolve = make(targets.comp.texture, RESOLVE_FRAG, { uScale: { value: 1.0 }, uNearest: { value: 0.0 } });
  return {
    preUniforms: pre.uniforms, preScene: pre.scene,
    fxaaUniforms: fxaa.uniforms, fxaaScene: fxaa.scene,
    resolveUniforms: resolve.uniforms, resolveScene: resolve.scene,
    aaMats: [pre.mat, fxaa.mat, resolve.mat]
  };
}

// Reads opts.aa/bandaa/rscale/rsup: resizes the targets when MSAA or a scale changes, sets the AA uniforms, returns the mode
// (cfg.ink = composite pixels per canvas pixel, which decides the last pass).
export function applyAa(rig, opts) {
  const cfg = resolveAa(opts.aa, opts.bandaa, rig.lastCssW, rig.lastDpr);
  const rs = Number(opts.rscale) || 1;
  cfg.ss *= rs; cfg.ink *= rs;
  const caps = rig.renderer.capabilities;
  const samples = cfg.msaa && caps.isWebGL2 ? Math.min(caps.maxSamples || 0, rig.lastCssW < PHONE_CSS_W ? 2 : 4) : 0;
  if (samples !== rig.currentSamples || cfg.ss !== rig.ss || cfg.ink !== rig.inkSs) {
    rig.currentSamples = samples;
    rig.ss = cfg.ss; rig.inkSs = cfg.ink;
    resizeRig(rig, rig.lastCssW, rig.lastCssH, rig.lastDpr);
  }
  rig.resolveUniforms.uScale.value = cfg.ink;
  rig.resolveUniforms.uNearest.value = opts.rsup === 'nearest' && cfg.ink < 1 ? 1.0 : 0.0;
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

// Last pass, to the canvas: resample when the composite is not canvas-sized (ss15 down, rscale up; FXAA is skipped then), otherwise FXAA (legacy, fxaa) or a plain copy.
export function renderFinal(rig, cfg) {
  rig.renderer.setRenderTarget(null);
  rig.renderer.clear();
  rig.renderer.render(cfg.ink !== 1 ? rig.resolveScene : rig.fxaaScene, rig.orthoCam);
}
