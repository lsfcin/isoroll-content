// Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change.
import * as THREE from './vendor/index.js';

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
  rig.shadows.resize(cssW);
  rig.compUniforms.uDpr.value = dpr;
  rig.maskUniforms.uDpr.value = dpr;
  const pw = Math.max(1, Math.round(cssW * dpr));
  const ph = Math.max(1, Math.round(cssH * dpr));
  if (rig.targets.w !== pw || rig.targets.h !== ph) {
    rebuildTargets(rig, pw, ph, rig.currentSamples);
  }
}
