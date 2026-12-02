// Study #2 per-frame passes: shadows (npr-shadows.js), beauty, edge G-buffer and mask, composite, then the AA passes of npr-aa.js.
import { Vector3 } from './vendor/index.js';
import { applyAa, renderFinal } from './npr-aa.js';

const SUN_VIEW = new Vector3();
const OUTLINE_CODE = { tinted: 0.0, hull: 1.0, dark: 2.0, off: 3.0 };

function syncFrameUniforms(rig, camera, sunCam, opts, modeCode) {
  const { shared, maskUniforms, compUniforms } = rig;
  shared.uBands.value = opts.bands;
  shared.uProxyStrength.value = opts.proxyOn ? opts.proxyStrength : 0.0;
  shared.uTermOn.value = opts.termOn ? 1.0 : 0.0;
  shared.uRimOn.value = opts.rimOn ? 1.0 : 0.0;
  shared.uSpecOn.value = opts.specOn ? 1.0 : 0.0;
  shared.uLocalLightsOn.value = opts.localLightsOn ? 1.0 : 0.0;
  shared.uNormalOn.value = opts.normalOn === false ? 0.0 : 1.0;
  shared.uTintStrength.value = opts.tintStrength;
  shared.uTime.value = opts.time;

  camera.getWorldDirection(shared.uViewDir.value).negate().normalize();

  const orthoSpan = Math.max(1.0, camera.top - camera.bottom);
  const pxH = Math.max(1.0, rig.targets.ih / Math.max(1.0, rig.px));
  shared.uHullWorldWidth.value = opts.lineScale * 1.10 * (orthoSpan / pxH);

  maskUniforms.uOutlineMode.value = modeCode;
  maskUniforms.uWorldOutline.value = opts.worldOutline;
  maskUniforms.uHierarchyOn.value = opts.hierarchyOn ? 1.0 : 0.0;
  maskUniforms.uSilBoost.value = opts.silBoost ?? 0.0;

  shared.uInkCrush.value = opts.inkCrush ?? 0.0;

  if (shared.uSunRim.value > 0.5) { // the sun's screen direction: view-space xy of the world sun (the composite is a flat quad and cannot know it)
    camera.updateMatrixWorld();
    SUN_VIEW.copy(shared.uSunDir.value).transformDirection(camera.matrixWorldInverse);
    compUniforms.uSunScr.value.set(SUN_VIEW.x, SUN_VIEW.y).normalize();
  }
  compUniforms.uLineScale.value = opts.lineScale;
  compUniforms.uOutlineMode.value = modeCode;
  compUniforms.uWorldOutline.value = opts.worldOutline;
}

// Pass 3 & 4: Edge G-buffer + 1-pass Roberts Cross Edge Mask
function renderEdgePass(rig, scene, camera, timed) {
  const { renderer, targets } = rig;
  const hiddenEdge = [];
  const swappedEdge = [];
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noOutline || o.userData.isHull) { hiddenEdge.push(o); o.visible = false; }
    else {
      swappedEdge.push([o, o.material]);
      o.material = rig.getEdgeMat(o);
    }
  });
  timed('edge', () => {
    renderer.setRenderTarget(targets.edge);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
  });
  for (const [o, m] of swappedEdge) o.material = m;
  for (const o of hiddenEdge) o.visible = true;

  timed('mask', () => {
    renderer.setRenderTarget(targets.edgeMask);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(rig.maskScene, rig.orthoCam);
  });
}

export function renderFrame(rig, scene, camera, sunCam, opts) {
  const { renderer } = rig;
  const aa = applyAa(rig, opts);

  const modeCode = OUTLINE_CODE[opts.outlineMode] ?? 2.0;
  const useHull = modeCode === 1.0;

  syncFrameUniforms(rig, camera, sunCam, opts, modeCode);

  scene.traverse(o => {
    if (o.isMesh && o.userData.isHull) o.visible = useHull && (o.parent?.visible ?? true);
  });

  camera.layers.enable(1); // actors live on layer 1 so shadow cameras can include or skip them
  const timed = opts.timePass ?? ((name, fn) => fn()); // GPU timing per pass, only with ?prof=1
  timed('shadows', () => rig.shadows.render(scene, sunCam, opts));

  // Pass 2: Beauty Toon pass (with MSAA when enabled)
  timed('beauty', () => {
    renderer.setRenderTarget(rig.targets.beauty);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
  });
  const sceneDraws = renderer.info.render.calls;

  const needEdgePass = modeCode === 0.0 || modeCode === 2.0 || (modeCode === 1.0 && opts.worldOutline > 0.015);
  if (needEdgePass) renderEdgePass(rig, scene, camera, timed);

  // Pass 5: Composite + sub-pixel continuous outline -> compRT
  timed('comp', () => {
    renderer.setRenderTarget(rig.targets.comp);
    renderer.clear();
    renderer.render(rig.compScene, rig.orthoCam);
  });

  // Pass 6: FXAA, plain copy or ss15c resolve -> screen
  timed('final', () => renderFinal(rig, aa));
  return sceneDraws;
}
