// Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change.
import * as THREE from './vendor/index.js';

// w x h: beauty (MSAA); iw x ih: edge, mask and composite (ink resolution; the same unless ssink)
export function makeTargets(w, h, msaaSamples, iw = w, ih = h) {
  const beauty = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: msaaSamples
  });
  // preink: the beauty after FXAA, read by the composite instead of `beauty`
  const beautyAA = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  const depth = new THREE.DepthTexture(iw, ih);
  depth.type = THREE.UnsignedIntType;
  depth.minFilter = THREE.NearestFilter;
  depth.magFilter = THREE.NearestFilter;
  const edge = new THREE.WebGLRenderTarget(iw, ih, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depth
  });
  // LinearFilter on edgeMask enables continuous sub-pixel float dilation without coarse jumps
  const edgeMask = new THREE.WebGLRenderTarget(iw, ih, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  const comp = new THREE.WebGLRenderTarget(iw, ih, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  return { beauty, beautyAA, edge, edgeMask, comp, depth, w, h, iw, ih, samples: msaaSamples };
}

export function disposeTargets(targets) {
  targets.beauty.dispose(); targets.beautyAA.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
}

export function rebuildTargets(rig, pw, ph, iw, ih, samples) {
  disposeTargets(rig.targets);
  rig.targets = makeTargets(pw, ph, samples, iw, ih);
  const { targets, maskUniforms, compUniforms } = rig;
  maskUniforms.tEdge.value = targets.edge.texture;
  maskUniforms.tDepth.value = targets.depth;
  maskUniforms.uTexel.value.set(1 / iw, 1 / ih);
  compUniforms.tBeauty.value = targets.beauty.texture;
  compUniforms.tMask.value = targets.edgeMask.texture;
  compUniforms.uTexel.value.set(1 / iw, 1 / ih);
  const passes = [[rig.preUniforms, targets.beauty.texture, pw, ph], [rig.fxaaUniforms, targets.comp.texture, iw, ih], [rig.resolveUniforms, targets.comp.texture, iw, ih]];
  for (const [u, tex, w, h] of passes) {
    u.tComp.value = tex;
    u.uTexel.value.set(1 / w, 1 / h);
  }
}

export function resizeRig(rig, cssW, cssH, dpr) {
  rig.lastCssW = cssW; rig.lastCssH = cssH; rig.lastDpr = dpr;
  rig.shadows.resize(cssW);
  const px = dpr * (rig.inkSs ?? rig.ss); // ink pixels per CSS pixel (ss15 and rscale scale it); ink width is 1 of these
  rig.px = px;
  rig.compUniforms.uDpr.value = px;
  rig.maskUniforms.uDpr.value = px;
  const size = k => [Math.max(1, Math.round(cssW * dpr * k)), Math.max(1, Math.round(cssH * dpr * k))];
  const [pw, ph] = size(rig.ss), [iw, ih] = size(rig.inkSs ?? rig.ss);
  const t = rig.targets;
  if (t.w !== pw || t.h !== ph || t.iw !== iw || t.ih !== ih || t.samples !== rig.currentSamples) {
    rebuildTargets(rig, pw, ph, iw, ih, rig.currentSamples);
  }
}
