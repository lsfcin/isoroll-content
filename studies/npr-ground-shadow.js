// Ground shadow bake (shedge=ch): static scenery sun shadow on the ground, soft with blocker distance, computed once per static redraw
import * as THREE from './vendor/index.js';
import { GROUND_HALF, GROUND_CAM, GROUND_VERT, GROUND_FRAG } from './toon-glsl-ground.js';

// 1024 squared over 14 m = 1.4 cm texels, near the 1.0 cm of the sun map; RGBA16F = 8 MB, and the bake is ~70 taps per texel, once.
export const GROUND_SIZE = 1024;
const MIN_GAP_MS = 250; // a burst of redraws (zoom easing, texture loads) rebakes once, this long after the last bake

// heightRT: a nearest-filtered target that takes the packed depth seen from above; u: the shadow uniforms (tShadow, uLightVP, uSunTexel, uSunMap, uSunBias, uShSize, uSunFade, tGround).
export function createGroundShadow(renderer, u, heightRT) {
  const bakeRT = new THREE.WebGLRenderTarget(GROUND_SIZE, GROUND_SIZE, {
    type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
  });
  u.tGround.value = bakeRT.texture;
  const topCam = new THREE.OrthographicCamera(-GROUND_HALF, GROUND_HALF, GROUND_HALF, -GROUND_HALF, GROUND_CAM.near, GROUND_CAM.far);
  topCam.up.set(0, 0, -1); // screen right = +x, screen up = -z: the texture's v runs toward -z
  topCam.position.set(0, GROUND_CAM.y, 0);
  topCam.lookAt(0, 0, 0);
  topCam.updateMatrixWorld();
  const bakeMat = new THREE.ShaderMaterial({
    uniforms: {
      tHeight: { value: heightRT.texture }, tShadow: u.tShadow, uLightVP: u.uLightVP, uSunTexel: u.uSunTexel,
      uSunMap: u.uSunMap, uSunBias: u.uSunBias, uShSize: u.uShSize, uSunFade: u.uSunFade
    },
    vertexShader: GROUND_VERT, fragmentShader: GROUND_FRAG, depthTest: false, depthWrite: false, toneMapped: false
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMat);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  let pending = true, baked = false, lastMs = -Infinity, bakedKey = '';
  const bakeKey = () => `${u.uShSize.value}|${u.uSunFade.value.toArray()}`; // what the bake depends on besides the static maps: rebake when it changes

  function bake(drawTop) {
    drawTop(topCam, heightRT);
    renderer.setRenderTarget(bakeRT);
    renderer.render(quadScene, topCam);
    baked = true;
    bakedKey = bakeKey();
    lastMs = performance.now();
    pending = false;
  }

  return {
    // Returns 1 when the baked texture is usable. Inactive (any other edge mode): nothing is drawn and the lookup stays off.
    // dirty = the static maps were redrawn; drawTop(cam, rt) draws the static casters, front faces, into rt.
    update(active, dirty, drawTop) {
      if (!active) return 0;
      if (dirty || bakeKey() !== bakedKey) pending = true;
      if (pending && performance.now() - lastMs >= MIN_GAP_MS) bake(drawTop);
      return baked ? 1 : 0;
    },
    dispose() { bakeRT.dispose(); heightRT.dispose(); bakeMat.dispose(); quad.geometry.dispose(); }
  };
}
