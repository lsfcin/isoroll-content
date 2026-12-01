// Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change.
import * as THREE from './vendor/index.js';

export function makeTargets(w, h, msaaSamples) {
  const beauty = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: msaaSamples
  });
  // preink: the beauty after FXAA, read by the composite instead of `beauty`
  const beautyAA = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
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
  return { beauty, beautyAA, edge, edgeMask, comp, depth, w, h, samples: msaaSamples };
}

export function disposeTargets(targets) {
  targets.beauty.dispose(); targets.beautyAA.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
}

export function rebuildTargets(rig, pw, ph, samples) {
  disposeTargets(rig.targets);
  rig.targets = makeTargets(pw, ph, samples);
  const { targets, maskUniforms, compUniforms } = rig;
  maskUniforms.tEdge.value = targets.edge.texture;
  maskUniforms.tDepth.value = targets.depth;
  maskUniforms.uTexel.value.set(1 / pw, 1 / ph);
  compUniforms.tBeauty.value = targets.beauty.texture;
  compUniforms.tMask.value = targets.edgeMask.texture;
  compUniforms.uTexel.value.set(1 / pw, 1 / ph);
  for (const [u, tex] of [[rig.preUniforms, targets.beauty.texture], [rig.fxaaUniforms, targets.comp.texture], [rig.resolveUniforms, targets.comp.texture]]) {
    u.tComp.value = tex;
    u.uTexel.value.set(1 / pw, 1 / ph);
  }
}

export function resizeRig(rig, cssW, cssH, dpr) {
  rig.lastCssW = cssW; rig.lastCssH = cssH; rig.lastDpr = dpr;
  rig.shadows.resize(cssW);
  const px = dpr * rig.ss; // device pixels per CSS pixel of the targets (ss15 renders them at 1.5x)
  rig.compUniforms.uDpr.value = px;
  rig.maskUniforms.uDpr.value = px;
  const pw = Math.max(1, Math.round(cssW * px));
  const ph = Math.max(1, Math.round(cssH * px));
  if (rig.targets.w !== pw || rig.targets.h !== ph || rig.targets.samples !== rig.currentSamples) {
    rebuildTargets(rig, pw, ph, rig.currentSamples);
  }
}
