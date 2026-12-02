// Study #2 per-frame passes: shadows (npr-shadows.js), beauty, edge G-buffer and mask, composite, then the AA passes of npr-aa.js.
import { Vector3 } from './vendor/index.js';
import { applyAa, renderFinal } from './npr-aa.js';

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

// Pass 3 & 4: Edge G-buffer + 1-pass Roberts Cross Edge Mask
function renderEdgePass(rig, scene, camera, timed) {
  const { renderer, targets } = rig;
  try {
    scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      edgeMeshes.push(o);
      if (o.userData.noOutline) {
        edgeMaterials.push(HIDDEN_EDGE);
        o.visible = false;
      } else {
        edgeMaterials.push(o.material);
        o.material = rig.getEdgeMat(o);
      }
    });
    timed('edge', () => {
      renderer.setRenderTarget(targets.edge);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
    });
  } finally {
    for (let i = 0; i < edgeMeshes.length; i++) {
      const mesh = edgeMeshes[i], material = edgeMaterials[i];
      if (material === HIDDEN_EDGE) mesh.visible = true;
      else mesh.material = material;
    }
    edgeMeshes.length = 0;
    edgeMaterials.length = 0;
  }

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

  const outlineOn = opts.outlineMode !== 'off';
  syncFrameUniforms(rig, camera, opts, outlineOn);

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

  if (outlineOn) renderEdgePass(rig, scene, camera, timed);

  // Pass 5: Composite + sub-pixel continuous outline -> compRT
  timed('comp', () => {
    renderer.setRenderTarget(rig.targets.comp);
    renderer.render(rig.compScene, rig.orthoCam);
  });

  // Pass 6: FXAA, plain copy or ss15c resolve -> screen
  timed('final', () => renderFinal(rig, aa));
  return sceneDraws;
}
