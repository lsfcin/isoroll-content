// Study #2 per-frame passes: shadows (npr-shadows.js), edge G-buffer / inkss depth prepass + mask, beauty, composite, then AA (npr-aa.js).
import { Vector3 } from './vendor/index.js';
import { applyAa, renderFinal } from './npr-aa.js';

const PREPASS = typeof location === 'undefined' || new URLSearchParams(location.search).get('prepass') !== '0';
const SUN_VIEW = new Vector3();
const HIDDEN_EDGE = Symbol();
const edgeMeshes = [];
const edgeMaterials = [];

function syncFrameUniforms(rig, camera, opts, outlineOn) {
  const { shared, maskUniforms, compUniforms } = rig;
  shared.uRimOn.value = opts.rimOn ? 1.0 : 0.0;
  shared.uLocalLightsOn.value = opts.localLightsOn ? 1.0 : 0.0;
  shared.uNormalOn.value = opts.normalOn === false ? 0.0 : 1.0;

  camera.getWorldDirection(shared.uViewDir.value).negate().normalize();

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
  compUniforms.uOutlineOn.value = outlineOn ? 1.0 : 0.0;
  compUniforms.uTintStrength.value = opts.tintStrength;
}

function writesDepth(material) {
  return Array.isArray(material)
    ? material.some(m => m.depthWrite !== false)
    : material?.depthWrite !== false;
}

function setupEdgeMeshes(rig, scene) {
  let noOutlineWritesDepth = false;
  scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    edgeMeshes.push(o);
    if (o.userData.noOutline) {
      edgeMaterials.push(HIDDEN_EDGE);
      o.visible = false;
      if (writesDepth(o.material)) noOutlineWritesDepth = true;
    } else {
      edgeMaterials.push(o.material);
      o.material = rig.getEdgeMat(o);
    }
  });
  return noOutlineWritesDepth;
}

function restoreEdgeMeshes() {
  for (let i = 0; i < edgeMeshes.length; i++) {
    const mesh = edgeMeshes[i], material = edgeMaterials[i];
    if (material === HIDDEN_EDGE) mesh.visible = true;
    else mesh.material = material;
  }
  edgeMeshes.length = 0;
  edgeMaterials.length = 0;
}

function renderEdgeTarget(rig, scene, camera, timed, target = rig.targets.edge, clearColor = true, label = 'edge') {
  const { renderer } = rig;
  timed(label, () => {
    renderer.setRenderTarget(target);
    if (clearColor) {
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
    } else {
      renderer.clear(false, true, false);
    }
    renderer.render(scene, camera);
  });
}

function renderDepthPrepass(rig, scene, camera, timed) {
  const { color } = rig.renderer.state.buffers;
  color.setMask(false);
  color.setLocked(true);
  try {
    renderEdgeTarget(rig, scene, camera, timed, rig.targets.beauty, false, 'depth');
  } finally {
    color.setLocked(false);
    color.setMask(true);
  }
}

function renderMaskPass(rig, timed) {
  const { renderer, targets } = rig;
  timed('mask', () => {
    renderer.setRenderTarget(targets.edgeMask);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(rig.maskScene, rig.orthoCam);
  });
}

function renderEdgePass(rig, scene, camera, timed) {
  try {
    setupEdgeMeshes(rig, scene);
    renderEdgeTarget(rig, scene, camera, timed);
  } finally {
    restoreEdgeMeshes();
  }
  renderMaskPass(rig, timed);
}

function renderBeautyPass(rig, scene, camera, timed, reuseDepth) {
  const { renderer, targets } = rig;
  let sceneDraws = 0;
  timed('beauty', () => {
    const prevAutoClearDepth = renderer.autoClearDepth;
    renderer.setRenderTarget(targets.beauty);
    renderer.setClearColor(0x000000, 0);
    if (reuseDepth) {
      renderer.clear(true, false, false);
      renderer.autoClearDepth = false;
    } else {
      renderer.clear();
    }
    try {
      renderer.render(scene, camera);
    } finally {
      renderer.autoClearDepth = prevAutoClearDepth;
    }
    sceneDraws = renderer.info.render.calls;
  });
  return sceneDraws;
}

export function renderFrame(rig, scene, camera, sunCam, opts) {
  const { renderer } = rig;
  const aa = applyAa(rig, opts);
  const { targets } = rig;

  const outlineOn = opts.outlineMode !== 'off';
  syncFrameUniforms(rig, camera, opts, outlineOn);

  camera.layers.enable(1); // actors live on layer 1 so shadow cameras can include or skip them
  const timed = opts.timePass ?? ((name, fn) => fn()); // GPU timing per pass, only with ?prof=1
  timed('shadows', () => rig.shadows.render(scene, sunCam, opts));

  const sameSize = targets.w === targets.iw && targets.h === targets.ih;
  let prepassDone = false;
  if (PREPASS && outlineOn) {
    try {
      if (!setupEdgeMeshes(rig, scene)) {
        if (!sameSize) renderDepthPrepass(rig, scene, camera, timed);
        renderEdgeTarget(rig, scene, camera, timed);
        prepassDone = true;
      }
    } finally {
      restoreEdgeMeshes();
    }
  }

  let sceneDraws;
  if (prepassDone) {
    renderMaskPass(rig, timed);
    sceneDraws = renderBeautyPass(rig, scene, camera, timed, true);
  } else {
    sceneDraws = renderBeautyPass(rig, scene, camera, timed, false);
    if (outlineOn) renderEdgePass(rig, scene, camera, timed);
  }

  // Pass 5: Composite + sub-pixel continuous outline -> compRT
  timed('comp', () => {
    renderer.setRenderTarget(rig.targets.comp);
    renderer.render(rig.compScene, rig.orthoCam);
  });

  // Pass 6: FXAA, plain copy or ss15c resolve -> screen
  timed('final', () => renderFinal(rig, aa));
  return sceneDraws;
}
