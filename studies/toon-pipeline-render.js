// Study #2 per-frame passes: shadow depth, beauty, edge G-buffer and mask, composite, FXAA.
import * as THREE from './vendor/index.js';
import { rebuildTargets } from './toon-pipeline-targets.js';

const OUTLINE_CODE = { tinted: 0.0, hull: 1.0, dark: 2.0, off: 3.0 };

function syncFrameUniforms(rig, camera, sunCam, opts, modeCode) {
  const { shared, maskUniforms, compUniforms, fxaaUniforms } = rig;
  shared.uBands.value = opts.bands;
  shared.uProxyStrength.value = opts.proxyOn ? opts.proxyStrength : 0.0;
  shared.uTermOn.value = opts.termOn ? 1.0 : 0.0;
  shared.uRimOn.value = opts.rimOn ? 1.0 : 0.0;
  shared.uSpecOn.value = opts.specOn ? 1.0 : 0.0;
  shared.uLocalLightsOn.value = opts.localLightsOn ? 1.0 : 0.0;
  shared.uNormalOn.value = opts.normalOn === false ? 0.0 : 1.0;
  shared.uTintStrength.value = opts.tintStrength;
  shared.uTime.value = opts.time;
  shared.uLightVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);

  camera.getWorldDirection(shared.uViewDir.value).negate().normalize();

  const orthoSpan = Math.max(1.0, camera.top - camera.bottom);
  const pxH = Math.max(1.0, rig.targets.h / Math.max(1.0, rig.lastDpr));
  shared.uHullWorldWidth.value = opts.lineScale * 1.10 * (orthoSpan / pxH);

  maskUniforms.uOutlineMode.value = modeCode;
  maskUniforms.uWorldOutline.value = opts.worldOutline;
  maskUniforms.uHierarchyOn.value = opts.hierarchyOn ? 1.0 : 0.0;
  maskUniforms.uSilBoost.value = opts.silBoost ?? 0.0;

  shared.uInkCrush.value = opts.inkCrush ?? 0.0;

  compUniforms.uLineScale.value = opts.lineScale;
  compUniforms.uOutlineMode.value = modeCode;
  compUniforms.uWorldOutline.value = opts.worldOutline;
  compUniforms.uHasBackdrop.value = 0.0;
  compUniforms.uGrainOn.value = 0.0;
  compUniforms.uTime.value = opts.time;

  fxaaUniforms.uAaOn.value = opts.aaOn ? 1.0 : 0.0;
}

// Pass 1: Sun + local brazier shadow depth maps (throttled to 12fps/dirty when shadowDirty is provided)
function renderShadowPass(rig, scene, sunCam, opts) {
  const { renderer } = rig;
  const hiddenSh = [];
  const swappedSh = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noShadow || o.userData.isHull) { hiddenSh.push(o); o.visible = false; }
    else { swappedSh.push([o, o.material]); o.material = rig.depthMat; }
  });
  renderer.setRenderTarget(rig.shadowRT);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.render(scene, sunCam);

  if (opts.localLightsOn) {
    for (let i = 0; i < 2; i++) {
      renderer.setRenderTarget(rig.ptShadowRTs[i]);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      renderer.render(scene, rig.ptCams[i]);
    }
  }
  for (const [o, m] of swappedSh) o.material = m;
  for (const o of hiddenSh) o.visible = true;
}

// Pass 3 & 4: Edge G-buffer + 1-pass Roberts Cross Edge Mask
function renderEdgePass(rig, scene, camera) {
  const { renderer, targets } = rig;
  const hiddenEdge = [];
  const swappedEdge = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noOutline || o.userData.isHull) { hiddenEdge.push(o); o.visible = false; }
    else {
      swappedEdge.push([o, o.material]);
      o.material = rig.getEdgeMat(o.userData.objId ?? 50, o.material?.side === THREE.DoubleSide);
    }
  });
  renderer.setRenderTarget(targets.edge);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  for (const [o, m] of swappedEdge) o.material = m;
  for (const o of hiddenEdge) o.visible = true;

  renderer.setRenderTarget(targets.edgeMask);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(rig.maskScene, rig.orthoCam);
}

export function renderFrame(rig, scene, camera, sunCam, opts) {
  const { renderer } = rig;
  const wantSamples = opts.aaOn && renderer.capabilities.isWebGL2
    ? Math.min(renderer.capabilities.maxSamples || 0, rig.lastCssW < 650 ? 2 : 4)
    : 0;
  if (wantSamples !== rig.currentSamples) {
    rig.currentSamples = wantSamples;
    rebuildTargets(rig, rig.targets.w, rig.targets.h, rig.currentSamples);
  }

  const modeCode = OUTLINE_CODE[opts.outlineMode] ?? 2.0;
  const useHull = modeCode === 1.0;

  syncFrameUniforms(rig, camera, sunCam, opts, modeCode);

  scene.traverse(o => {
    if (o.isMesh && o.userData.isHull) o.visible = useHull && (o.parent?.visible ?? true);
  });

  if (opts.shadowDirty !== false) renderShadowPass(rig, scene, sunCam, opts);

  // Pass 2: Beauty Toon pass (with MSAA when enabled)
  renderer.setRenderTarget(rig.targets.beauty);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, camera);
  const sceneDraws = renderer.info.render.calls;

  const needEdgePass = modeCode === 0.0 || modeCode === 2.0 || (modeCode === 1.0 && opts.worldOutline > 0.015);
  if (needEdgePass) renderEdgePass(rig, scene, camera);

  // Pass 5: Composite + sub-pixel continuous outline -> compRT
  renderer.setRenderTarget(rig.targets.comp);
  renderer.clear();
  renderer.render(rig.compScene, rig.orthoCam);

  // Pass 6: Final lightweight FXAA pass -> screen
  renderer.setRenderTarget(null);
  renderer.clear();
  renderer.render(rig.fxaaScene, rig.orthoCam);
  return sceneDraws;
}
