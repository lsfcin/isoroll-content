// Contact shadow under the actors (ctshadow=1): the lowest 0.3 m of each actor seen from above into a 128 px mask, one blur, then a hard cel band
// multiplied onto the floor in the floor's shadow colour. Light-independent, so it is the same in every view rotation.
import * as THREE from './vendor/index.js';
import { createCutoutVariants } from './toon-cutout.js';
import { actorBounds, withDepthSwap, LAYER_ACTOR } from './npr-shadow-proxies.js';
import { MASK_VERT, MASK_FRAG, BLIT_VERT, BLUR_FRAG, DECAL_VERT, DECAL_FRAG } from './npr-contact-shadow-glsl.js';
import { decalParams, STENCIL_SUN } from './npr-shadow-decal.js';
import { PLANE_LIFT } from './npr-actor-shadow-glsl.js';

const MASK_SIZE = 128;
const FEET_M = 0.30; // actor geometry up to this height over the floor casts the contact shadow
const WINDOW = { margin: 0.6, minSide: 2.5, quant: 0.5 }; // the top-down window: the actors' bounds plus margin, min side, side steps (m)
const BAND_FROM = 0.2; // a blurred mask value from this up is shadow: the one hard band
const BLUR_RADIUS_TEXELS = 6;

const makeTarget = () => new THREE.WebGLRenderTarget(MASK_SIZE, MASK_SIZE, {
  minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true
});

// projOn: actsh=proj. Otherwise the actor depth maps are on, and a decal skips what that map already shadows (no double darkening).
export function createContactShadow(renderer, shared, floor, projOn) {
  const maskRT = makeTarget(), blurRT = makeTarget();
  const topCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40);
  topCam.up.set(0, 0, -1);
  topCam.layers.set(LAYER_ACTOR);
  const maskVP = { value: new THREE.Matrix4() };
  const box = new THREE.Box3();

  const maskVariants = createCutoutVariants(map => new THREE.ShaderMaterial({
    uniforms: { tAlbedo: { value: map }, uPlane: { value: 0 }, uFeet: { value: FEET_M } },
    defines: map ? { ALPHA_CUTOUT: 1 } : {}, vertexShader: MASK_VERT, fragmentShader: MASK_FRAG, side: THREE.DoubleSide, toneMapped: false
  }));

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tMask: { value: maskRT.texture }, uRadius: { value: BLUR_RADIUS_TEXELS / MASK_SIZE } },
    vertexShader: BLIT_VERT, fragmentShader: BLUR_FRAG, depthTest: false, depthWrite: false, toneMapped: false
  });
  const blurScene = new THREE.Scene();
  blurScene.add(Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat), { frustumCulled: false }));

  // One flat quad per actor over the window, at that actor's floor level.
  const decalMat = () => new THREE.ShaderMaterial({
    uniforms: {
      ...floor.uniforms, tMask: { value: blurRT.texture }, uMaskVP: maskVP, uPlane: { value: 0 }, uBand: { value: BAND_FROM },
      uLitTint: shared.uLitTint, uShadowTint: shared.uShadowTint, uInkCrush: shared.uInkCrush,
      tDynShadow: shared.tDynShadow, uDynVP: shared.uDynVP, uDynBias: shared.uDynBias
    },
    defines: projOn ? {} : { MAP_SKIP: 1 }, vertexShader: DECAL_VERT, fragmentShader: DECAL_FRAG, ...decalParams('multiply', STENCIL_SUN)
  });
  const decals = [];
  const decalScene = new THREE.Scene();
  const flatQuad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  function fitWindow() {
    const size = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) + 2 * WINDOW.margin;
    const side = Math.max(WINDOW.minSide, Math.ceil(size / WINDOW.quant) * WINDOW.quant);
    const texel = side / MASK_SIZE;
    const cx = Math.round((box.min.x + box.max.x) / 2 / texel) * texel, cz = Math.round((box.min.z + box.max.z) / 2 / texel) * texel;
    Object.assign(topCam, { left: -side / 2, right: side / 2, top: side / 2, bottom: -side / 2 });
    topCam.position.set(cx, box.max.y + 5, cz);
    topCam.lookAt(cx, 0, cz);
    topCam.updateProjectionMatrix();
    topCam.updateMatrixWorld();
    maskVP.value.multiplyMatrices(topCam.projectionMatrix, topCam.matrixWorldInverse);
    return { cx, cz, side };
  }

  let view = null;
  return {
    // Before the beauty pass: the footprint mask and its blur.
    prepare(scene, roots) {
      box.makeEmpty();
      roots.forEach(r => actorBounds(r, box));
      view = box.isEmpty() ? null : fitWindow();
      if (!view) return;
      renderer.setRenderTarget(maskRT);
      renderer.setClearColor(0x000000, 1);
      renderer.clear();
      withDepthSwap(roots, maskVariants, () => renderer.render(scene, topCam));
      renderer.setRenderTarget(blurRT);
      renderer.render(blurScene, quadCam);
    },
    // After the beauty pass, into it: one decal per actor root, on the actors' layer so the camera of drawOver sees it.
    draw(camera, roots) {
      if (!view) return;
      roots.forEach((root, i) => {
        if (!decals[i]) {
          decals[i] = new THREE.Mesh(flatQuad, decalMat());
          decals[i].layers.set(LAYER_ACTOR);
          decalScene.add(decals[i]);
        }
        const d = decals[i], y = root.userData.floorY;
        d.material.uniforms.uPlane.value = y;
        d.position.set(view.cx, y + PLANE_LIFT, view.cz);
        d.scale.set(view.side, 1, view.side);
        d.updateMatrixWorld();
      });
      renderer.render(decalScene, camera);
    },
    dispose() {
      maskRT.dispose(); blurRT.dispose(); maskVariants.dispose(); blurMat.dispose(); flatQuad.dispose();
      decals.forEach(d => d.material.dispose());
    }
  };
}
