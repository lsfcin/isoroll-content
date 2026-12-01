// Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, MSAA+FXAA, continuous thin hierarchical outlines.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { createShadowTargets, makeTargets, resizeRig, disposeTargets } from './toon-pipeline-targets.js';
import {
  createSharedUniforms, createDepthMaterial, createEdgeMatCache,
  createSurfaceMaterialFactory, createHullMaterialFactory
} from './toon-pipeline-materials.js';
import { createPostPasses } from './toon-pipeline-post.js';
import { renderFrame } from './toon-pipeline-render.js';

export function createToonPipeline(renderer) {
  const shadow = createShadowTargets();
  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  const shared = createSharedUniforms(shadow);
  const depthMat = createDepthMaterial();
  const { edgeMats, getEdgeMat } = createEdgeMatCache();

  const targets = makeTargets(960, 600, 0);
  const post = createPostPasses(targets, dummyTex, shared);
  const { compUniforms } = post;

  const rig = {
    renderer, shared, depthMat, getEdgeMat, ...shadow, ...post,
    targets, currentSamples: 0, lastCssW: 960, lastCssH: 600, lastDpr: 1.0
  };

  function applyPalette(key) {
    const p = PALETTES[key] || PALETTES.orbitals;
    shared.uLitTint.value.set(p.litTint);
    shared.uMidTint.value.set(p.midTint);
    shared.uShadowTint.value.set(p.shadowTint);
    shared.uBounceTint.value.set(p.bounceTint);
    shared.uTermColor.value.set(p.termColor);
    shared.uRimColor.value.set(p.rimColor);
    shared.uRimThresh.value = p.rimThresh;
    shared.uSpecColor.value.set(p.specColor);
    shared.uWaterColor.value.set(p.water);
    shared.uWaterFoam.value.set(p.waterFoam);
    shared.uInkColor.value.set(p.ink);
    shared.uPtCol0.value.set(p.brazierLight0);
    shared.uPtCol1.value.set(p.brazierLight1);
    shared.uPtLightStrength.value = p.ptLightStrength;
    compUniforms.uSkyTop.value.set(p.skyTop);
    compUniforms.uSkyBot.value.set(p.skyBot);
  }

  function setLightPositions(positions) {
    for (let i = 0; i < 2; i++) {
      const p = positions[i];
      if (!p) continue;
      const posU = i === 0 ? shared.uPtPos0 : shared.uPtPos1;
      const vpU = i === 0 ? shared.uPtVP0 : shared.uPtVP1;
      const cam = rig.ptCams[i];
      posU.value.set(p.x, p.y + 0.35, p.z);
      cam.position.set(p.x, p.y + 0.35, p.z);
      cam.up.set(0, 0, -1);
      cam.lookAt(p.x, -4.0, p.z);
      cam.updateMatrixWorld();
      vpU.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    }
  }

  function setBackdropTexture(tex) {
    if (tex) {
      tex.colorSpace = THREE.NoColorSpace;
      tex.needsUpdate = true;
      compUniforms.tBackdrop.value = tex;
    } else {
      compUniforms.tBackdrop.value = dummyTex;
    }
  }

  function dispose() {
    dummyTex.dispose();
    rig.shadowRT.dispose(); rig.ptShadowRTs.forEach(rt => rt.dispose());
    disposeTargets(rig.targets);
    depthMat.dispose(); post.maskMat.dispose(); post.compMat.dispose(); post.fxaaMat.dispose(); post.quadGeo.dispose();
    for (const m of edgeMats.values()) m.dispose();
  }

  return {
    createSurfaceMaterial: createSurfaceMaterialFactory(shared, dummyTex),
    createHullMaterial: createHullMaterialFactory(shared),
    resize: (cssW, cssH, dpr) => resizeRig(rig, cssW, cssH, dpr),
    applyPalette, setLightPositions, setBackdropTexture,
    getSharedUniforms: () => shared,
    render: (scene, camera, sunCam, opts) => renderFrame(rig, scene, camera, sunCam, opts),
    dispose
  };
}
