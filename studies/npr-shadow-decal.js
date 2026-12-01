// Flat shadows drawn over the beauty target (actsh=proj, ctshadow=1): the floor slabs they are clipped to, the per-mesh floor level, and the blend/stencil/depth state.
import * as THREE from './vendor/index.js';
import { FLOOR_MAX } from './npr-actor-shadow-glsl.js';

const DEPTH_LIFT_M = 0.06; // a decal passes the depth test over anything this low (a 5 cm floor inlay), measured along the view
const DEPTH_UNIT_M = 59.5 / 2 ** 24; // one depth-buffer step of the 0.5-60 m orthographic camera, in metres
export const STENCIL_SUN = 1; // one stencil bit per darkening: a pixel takes it once per frame, so overlaps never double-darken
export const STENCIL_PT = [2, 4];
const STENCIL_ADDED = 8; // 'add' draws mark this bit: they put light back only where the multiply of the same bit went, once

// The floor slabs of the scene (toon-terrain records them on each stage mesh's userData.slabs) as the uniforms of FLOOR_CLIP.
export function createFloorClip() {
  const uniforms = {
    uFloor: { value: Array.from({ length: FLOOR_MAX }, () => new THREE.Vector4()) },
    uFloorTop: { value: new Array(FLOOR_MAX).fill(0) },
    uFloorN: { value: 0 }
  };
  return {
    uniforms,
    collect(scene) {
      let n = 0;
      scene.traverse(o => o.userData.slabs?.forEach(s => {
        if (s.kind !== 'floor' || n >= FLOOR_MAX) return;
        uniforms.uFloor.value[n].set(s.cx, s.cz, s.r ?? s.hx, s.r === undefined ? s.hz : -1);
        uniforms.uFloorTop.value[n++] = s.top;
      }));
      uniforms.uFloorN.value = n;
    }
  };
}

// Set on every actor mesh: its material (if it has a uPlane) is told which floor level this mesh stands on, just before the mesh is drawn.
function floorHook(renderer, scene, camera, geometry, material) {
  const plane = material.uniforms?.uPlane;
  if (!plane) return;
  plane.value = this.userData.floorY;
  material.uniformsNeedUpdate = true;
}

// groundAt(x, z) at each actor root's feet is the floor level of every mesh under it.
export function tagFloorLevels(roots, groundAt) {
  for (const root of roots) {
    const y = groundAt ? groundAt(root.position.x, root.position.z) : root.position.y;
    root.userData.floorY = y;
    root.traverse(o => {
      if (!o.isMesh) return;
      o.userData.floorY = y;
      o.onBeforeRender = floorHook;
    });
  }
}

// Material parameters of a decal: 'multiply' darkens the floor colour by the shader output, 'subtract' removes it (a brazier's light), 'add' puts it back
// (only where the same bit was taken by a multiply).
export function decalParams(blend, bit) {
  const multiply = blend === 'multiply', add = blend === 'add';
  return {
    side: THREE.DoubleSide, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: blend === 'subtract' ? THREE.ReverseSubtractEquation : THREE.AddEquation,
    blendSrc: multiply ? THREE.ZeroFactor : THREE.OneFactor, blendDst: multiply ? THREE.SrcColorFactor : THREE.OneFactor,
    blendEquationAlpha: THREE.AddEquation, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // the alpha of the beauty target stays
    polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -DEPTH_LIFT_M / DEPTH_UNIT_M,
    stencilWrite: true, stencilZPass: add ? THREE.InvertStencilOp : THREE.ReplaceStencilOp, // add: flips its own bit 0 -> 1, since the test passed on 0
    ...(add
      ? { stencilFunc: THREE.EqualStencilFunc, stencilFuncMask: bit | STENCIL_ADDED, stencilRef: bit, stencilWriteMask: STENCIL_ADDED }
      : { stencilFunc: THREE.NotEqualStencilFunc, stencilFuncMask: bit, stencilRef: bit, stencilWriteMask: bit })
  };
}

// The beauty target needs a stencil buffer for the once-per-pixel rule; three builds it at the first use, so a target without one is rebuilt.
export function ensureStencil(target) {
  if (target.stencilBuffer) return;
  target.stencilBuffer = true;
  target.dispose();
}

// Draws with the renderer's autoClear off (the beauty target must keep its colour, depth and stencil) and the camera seeing only `layer`.
export function drawOver(renderer, camera, layer, draw) {
  const { autoClear } = renderer, mask = camera.layers.mask;
  renderer.autoClear = false;
  camera.layers.set(layer);
  draw();
  camera.layers.mask = mask;
  renderer.autoClear = autoClear;
}

// Runs draw() with the casters under roots never frustum-culled: a shadow can reach the screen when its caster does not.
export function unculled(roots, draw) {
  const meshes = [];
  for (const root of roots) root.traverse(o => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; meshes.push(o); } });
  draw();
  for (const o of meshes) o.frustumCulled = true;
}
