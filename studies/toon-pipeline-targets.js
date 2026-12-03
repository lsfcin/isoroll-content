// Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or scale change.
import * as THREE from './vendor/index.js';

// w x h: beauty; iw x ih: edge, mask and composite (ink resolution; larger under inkss)
export function makeTargets(w, h, iw = w, ih = h) {
  const depth = new THREE.DepthTexture(iw, ih);
  depth.type = THREE.UnsignedIntType;
  depth.minFilter = THREE.NearestFilter;
  depth.magFilter = THREE.NearestFilter;
  // Share the DepthTexture between beauty and edge when both targets have the same size (depth prepass).
  const beauty = new THREE.WebGLRenderTarget(w, h, {
    minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true,
    ...(w === iw && h === ih ? { depthTexture: depth } : {})
  });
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
  return { beauty, edge, edgeMask, comp, depth, w, h, iw, ih };
}

export function disposeTargets(targets) {
  targets.beauty.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
}

export function rebuildTargets(rig, pw, ph, iw, ih) {
  disposeTargets(rig.targets);
  rig.targets = makeTargets(pw, ph, iw, ih);
  const { targets, maskUniforms, compUniforms } = rig;
  maskUniforms.tEdge.value = targets.edge.texture;
  maskUniforms.tDepth.value = targets.depth;
  maskUniforms.uTexel.value.set(1 / iw, 1 / ih);
  compUniforms.tBeauty.value = targets.beauty.texture;
  compUniforms.tMask.value = targets.edgeMask.texture;
  compUniforms.uTexel.value.set(1 / iw, 1 / ih);
  for (const u of [rig.fxaaUniforms, rig.resolveUniforms]) {
    u.tComp.value = targets.comp.texture;
    u.uTexel.value.set(1 / iw, 1 / ih);
  }
}

export function resizeRig(rig, cssW, cssH, dpr) {
  rig.lastCssW = cssW; rig.lastCssH = cssH; rig.lastDpr = dpr;
  rig.shadows.resize(cssW);
  const px = dpr * (rig.inkSs ?? rig.ss); // ink pixels per CSS pixel (ss15c and rscale scale it); ink width is 1 of these
  rig.compUniforms.uDpr.value = px;
  rig.maskUniforms.uDpr.value = px;
  const size = k => [Math.max(1, Math.round(cssW * dpr * k)), Math.max(1, Math.round(cssH * dpr * k))];
  const [pw, ph] = size(rig.ss), [iw, ih] = size(rig.inkSs ?? rig.ss);
  const t = rig.targets;
  if (t.w !== pw || t.h !== ph || t.iw !== iw || t.ih !== ih) {
    rebuildTargets(rig, pw, ph, iw, ih);
  }
}
