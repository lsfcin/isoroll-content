// Study #2 full-screen passes: edge mask and composite, each a quad scene with its own uniforms.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { FULLSCREEN_VERT, MASK_FRAG } from './toon-glsl-gbuffer.js';
import { COMP_FRAG, COMP_FLAT_FRAG } from './toon-glsl-post.js';
import { createInkTilesPass } from './toon-ink-tiles.js';

function createPostMaterial(uniforms, fragmentShader) {
  return new THREE.ShaderMaterial({
    uniforms, vertexShader: FULLSCREEN_VERT, fragmentShader,
    depthTest: false, depthWrite: false, toneMapped: false
  });
}

export function createPass(quadGeo, uniforms, fragmentShader) {
  const scene = new THREE.Scene();
  const mat = createPostMaterial(uniforms, fragmentShader);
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
    uOutlineOn: { value: 1.0 },
    uTintStrength: { value: PALETTES.orbitals.defaultTintStrength },
    uDpr: { value: 1.0 },
    uOlGap: shared.uOlGap, uOlK: shared.uOlK,uVignette: shared.uVignette, uVigAmt: shared.uVigAmt,
    tDepth: maskUniforms.tDepth, // shared with the mask so the rim reads the resized depth texture
    uSpecColor: { value: new THREE.Color(PALETTES.orbitals.sunRimColor) }, // colour uniform read by toon-glsl-sunrim.js
    uSunRim: shared.uSunRim, uSunRimW: shared.uSunRimW, uSunScr: { value: new THREE.Vector2(-1, 0) },
    tInkTiles: { value: null }, uInkTiles: { value: 0.0 }, uTileGrid: { value: new THREE.Vector2(1, 1) }
  };
  const comp = createPass(quadGeo, compUniforms, COMP_FRAG);
  const inkTiles = createInkTilesPass(quadGeo, compUniforms);
  const compFlatMat = createPostMaterial(compUniforms, COMP_FLAT_FRAG);
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('dbg') === 'compflat') {
    comp.scene.children[0].material = compFlatMat;
  }

  return {
    quadGeo, orthoCam,
    maskUniforms, maskScene: mask.scene, maskMat: mask.mat,
    compUniforms, compScene: comp.scene, compMat: comp.mat, compFlatMat,
    inkTiles
  };
}
