// Study #2 anti-aliasing modes: mode table, URL parsing, the FXAA/resolve passes and the render-target scale.
import * as THREE from './vendor/index.js';
import { createPass } from './toon-pipeline-post.js';
import { resizeRig } from './toon-pipeline-targets.js';
import { FXAA_FRAG, RESOLVE_FRAG } from './npr-aa-glsl.js';

// First value = default; the dock buttons and the URL share these.
export const AA_MODES = ['ss15c', 'ssink', 'inkss', 'fxaa', 'off'];
// rscale: internal resolution (a fraction of the canvas, on top of the aa mode's own scale); rsup: how the final pass upscales it
export const AA_PARAMS = { aa: AA_MODES, rscale: ['1', '0.75', '0.5'], rsup: ['linear', 'nearest'] };
const PHONE_CSS_W = 650; // narrower canvases get 2 MSAA samples instead of 4

// msaa: beauty MSAA; fxaa: FXAA after the composite; ss = beauty target scale, ink = edge/mask/composite scale, cap = max dpr * scale
const mode = (msaa, fxaa, ss, ink, cap = Infinity) => ({ msaa, fxaa, ss, ink, cap });
const TABLE = {
  ss15c: mode(0, false, 1.5, 1.5, 2), ssink: mode(1, false, 1, 1.5),
  inkss: mode(0, false, 1, 1.5, 2), // S3 lever 6: colour at canvas resolution, ink supersampled like ss15c (no MSAA)
  fxaa: mode(0, true, 1, 1), off: mode(0, false, 1, 1)
};

export const parseAa = v => (AA_MODES.includes(v) ? v : null);

export function resolveAa(aa, dpr = 1) {
  const m = TABLE[aa] ?? TABLE[AA_MODES[0]];
  const capped = s => Math.min(s, Math.max(1, m.cap / dpr)); // dpr * scale <= cap
  return { ...m, ss: capped(m.ss), ink: capped(m.ink) };
}

// fxaaScene: FXAA/copy of the composite. resolveScene: downsample (ss15c) or upscale (rscale) to the canvas.
export function createAaPasses(quadGeo, targets) {
  const make = (frag, extra = {}) => {
    const uniforms = { tComp: { value: targets.comp.texture }, uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) }, ...extra };
    return { uniforms, ...createPass(quadGeo, uniforms, frag) };
  };
  const fxaa = make(FXAA_FRAG, { uAaOn: { value: 1.0 } });
  const resolve = make(RESOLVE_FRAG, { uScale: { value: 1.0 }, uNearest: { value: 0.0 } });
  return {
    fxaaUniforms: fxaa.uniforms, fxaaScene: fxaa.scene,
    resolveUniforms: resolve.uniforms, resolveScene: resolve.scene,
    aaMats: [fxaa.mat, resolve.mat]
  };
}

// Reads opts.aa/rscale/rsup: resizes the targets when MSAA or a scale changes, sets the AA uniforms, returns the mode
// (cfg.ink = composite pixels per canvas pixel, which decides the last pass).
export function applyAa(rig, opts) {
  const cfg = resolveAa(opts.aa, rig.lastDpr);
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
  rig.fxaaUniforms.uAaOn.value = cfg.fxaa ? 1.0 : 0.0;
  return cfg;
}

// Last pass, to the canvas: resample when the composite is not canvas-sized (ss15c down, rscale up; FXAA is skipped then), otherwise FXAA or a plain copy.
export function renderFinal(rig, cfg) {
  rig.renderer.setRenderTarget(null);
  rig.renderer.clear();
  rig.renderer.render(cfg.ink !== 1 ? rig.resolveScene : rig.fxaaScene, rig.orthoCam);
}
