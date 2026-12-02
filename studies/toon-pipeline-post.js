// Study #2 full-screen passes: edge mask and composite, each a quad scene with its own uniforms.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { FULLSCREEN_VERT, MASK_FRAG } from './toon-glsl-gbuffer.js';
import { COMP_FRAG } from './toon-glsl-post.js';

export function createPass(quadGeo, uniforms, fragmentShader) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: FULLSCREEN_VERT, fragmentShader,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  scene.add(new THREE.Mesh(quadGeo, mat));
  return { scene, mat };
}

export function createPostPasses(targets, shared) {
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const maskUniforms = {
    tEdge: { value: targets.edge.texture },
    tDepth: { value: targets.depth },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uDpr: { value: 1.0 },
    uOutlineMode: { value: 2.0 },
    uWorldOutline: { value: PALETTES.orbitals.defaultWorldOutline },
    uHierarchyOn: { value: 1.0 },
    uSilBoost: { value: 0.0 },
    uOlGap: shared.uOlGap
  };
  const mask = createPass(quadGeo, maskUniforms, MASK_FRAG);

  const compUniforms = {
    tBeauty: { value: targets.beauty.texture },
    tMask: { value: targets.edgeMask.texture },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uSkyTop: { value: new THREE.Color(PALETTES.orbitals.skyTop) },
    uSkyBot: { value: new THREE.Color(PALETTES.orbitals.skyBot) },
    uInkColor: shared.uInkColor,
    uLineScale: { value: PALETTES.orbitals.defaultLineScale },
    uOutlineMode: { value: 2.0 },
    uTintStrength: shared.uTintStrength,
    uWorldOutline: { value: PALETTES.orbitals.defaultWorldOutline },
    uDpr: { value: 1.0 },
    uOlGap: shared.uOlGap, uOlK: shared.uOlK, uInkBoil: shared.uInkBoil, uInkAmp: shared.uInkAmp, uVignette: shared.uVignette, uVigAmt: shared.uVigAmt,
    tDepth: maskUniforms.tDepth, uSpecColor: shared.uSpecColor, uSunRim: shared.uSunRim, uSunRimW: shared.uSunRimW, uSunScr: { value: new THREE.Vector2(-1, 0) }, // sun-side rim (toon-glsl-sunrim.js); the depth texture is swapped on resize through the shared uniform object
    tCloud: shared.tCloud, uSkyCloud: shared.uSkyCloud, uCloudCover: shared.uCloudCover, uTime: shared.uTime
  };
  const comp = createPass(quadGeo, compUniforms, COMP_FRAG);

  return {
    quadGeo, orthoCam,
    maskUniforms, maskScene: mask.scene, maskMat: mask.mat,
    compUniforms, compScene: comp.scene, compMat: comp.mat
  };
}
