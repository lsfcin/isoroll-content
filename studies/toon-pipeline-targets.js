// Study #2 render targets: shadow maps, the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change.
import * as THREE from './vendor/index.js';

export const PT_SHADOW_SIZE = 512;

function makeShadowTarget(size) {
  return new THREE.WebGLRenderTarget(size, size, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
  });
}

// Sun shadow map plus the two perspective point-light shadow maps and their cameras.
export function createShadowTargets() {
  const shadowSize = 1536;
  const shadowRT = makeShadowTarget(shadowSize);
  const ptShadowRTs = [0, 1].map(() => makeShadowTarget(PT_SHADOW_SIZE));
  const ptCams = [0, 1].map(() => new THREE.PerspectiveCamera(150, 1.0, 0.25, 7.2));
  return { shadowSize, shadowRT, ptShadowRTs, ptCams };
}

export function makeTargets(w, h, msaaSamples) {
  const beauty = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: msaaSamples
  });
  const depth = new THREE.DepthTexture(w, h);
  depth.type = THREE.UnsignedIntType;
  depth.minFilter = THREE.NearestFilter;
  depth.magFilter = THREE.NearestFilter;
  const edge = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depth
  });
  // LinearFilter on edgeMask enables continuous sub-pixel float dilation without coarse jumps
  const edgeMask = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  const comp = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  return { beauty, edge, edgeMask, comp, depth, w, h, samples: msaaSamples };
}

export function disposeTargets(targets) {
  targets.beauty.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
}

export function rebuildTargets(rig, pw, ph, samples) {
  disposeTargets(rig.targets);
  rig.targets = makeTargets(pw, ph, samples);
  const { targets, maskUniforms, compUniforms, fxaaUniforms } = rig;
  maskUniforms.tEdge.value = targets.edge.texture;
  maskUniforms.tDepth.value = targets.depth;
  maskUniforms.uTexel.value.set(1 / pw, 1 / ph);
  compUniforms.tBeauty.value = targets.beauty.texture;
  compUniforms.tMask.value = targets.edgeMask.texture;
  compUniforms.uTexel.value.set(1 / pw, 1 / ph);
  fxaaUniforms.tComp.value = targets.comp.texture;
  fxaaUniforms.uTexel.value.set(1 / pw, 1 / ph);
}

export function resizeRig(rig, cssW, cssH, dpr) {
  rig.lastCssW = cssW; rig.lastCssH = cssH; rig.lastDpr = dpr;
  const nextShadow = cssW < 650 ? 1024 : 1536;
  if (nextShadow !== rig.shadowSize) {
    rig.shadowSize = nextShadow;
    rig.shadowRT.dispose();
    rig.shadowRT = makeShadowTarget(rig.shadowSize);
    rig.shared.tShadow.value = rig.shadowRT.texture;
    rig.shared.uShadowTexel.value.set(1.15 / rig.shadowSize, 1.15 / rig.shadowSize);
  }
  rig.compUniforms.uDpr.value = dpr;
  rig.maskUniforms.uDpr.value = dpr;
  const pw = Math.max(1, Math.round(cssW * dpr));
  const ph = Math.max(1, Math.round(cssH * dpr));
  if (rig.targets.w !== pw || rig.targets.h !== ph) {
    rebuildTargets(rig, pw, ph, rig.currentSamples);
  }
}
