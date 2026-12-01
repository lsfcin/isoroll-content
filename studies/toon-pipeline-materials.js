// Study #2 pipeline materials: shared uniforms, depth-pack, cached edge G-buffer, beauty surface and hull materials.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { DEPTH_PACK_VERT, DEPTH_PACK_FRAG, EDGE_VERT, EDGE_FRAG, HULL_VERT, HULL_FRAG } from './toon-glsl-gbuffer.js';
import { BEAUTY_VERT, BEAUTY_FRAG } from './toon-glsl-beauty.js';
import { PT_SHADOW_SIZE } from './toon-pipeline-targets.js';

export function createSharedUniforms(shadow) {
  const { shadowRT, ptShadowRTs, shadowSize } = shadow;
  const ptShadowSize = PT_SHADOW_SIZE;
  return {
    tShadow: { value: shadowRT.texture },
    tPtShadow0: { value: ptShadowRTs[0].texture },
    tPtShadow1: { value: ptShadowRTs[1].texture },
    uInkCrush: { value: 0.0 },
    uShadowTexel: { value: new THREE.Vector2(1.15 / shadowSize, 1.15 / shadowSize) },
    uPtShadowTexel: { value: new THREE.Vector2(1.0 / ptShadowSize, 1.0 / ptShadowSize) },
    uLightVP: { value: new THREE.Matrix4() },
    uPtVP0: { value: new THREE.Matrix4() },
    uPtVP1: { value: new THREE.Matrix4() },
    uSunDir: { value: new THREE.Vector3(-0.56, 0.74, 0.36).normalize() },
    uViewDir: { value: new THREE.Vector3(0.6, 0.5, 0.6).normalize() },
    uLitTint: { value: new THREE.Color(PALETTES.orbitals.litTint) },
    uMidTint: { value: new THREE.Color(PALETTES.orbitals.midTint) },
    uShadowTint: { value: new THREE.Color(PALETTES.orbitals.shadowTint) },
    uBounceTint: { value: new THREE.Color(PALETTES.orbitals.bounceTint) },
    uTermColor: { value: new THREE.Color(PALETTES.orbitals.termColor) },
    uRimColor: { value: new THREE.Color(PALETTES.orbitals.rimColor) },
    uRimThresh: { value: PALETTES.orbitals.rimThresh },
    uSpecColor: { value: new THREE.Color(PALETTES.orbitals.specColor) },
    uWaterColor: { value: new THREE.Color(PALETTES.orbitals.water) },
    uWaterFoam: { value: new THREE.Color(PALETTES.orbitals.waterFoam) },
    uInkColor: { value: new THREE.Color(PALETTES.orbitals.ink) },
    uPtPos0: { value: new THREE.Vector3(-1.85, 1.08, -0.68) },
    uPtPos1: { value: new THREE.Vector3(1.85, 1.08, -0.68) },
    uPtCol0: { value: new THREE.Color(PALETTES.orbitals.brazierLight0) },
    uPtCol1: { value: new THREE.Color(PALETTES.orbitals.brazierLight1) },
    uPtRad: { value: 3.2 },
    uPtLightStrength: { value: PALETTES.orbitals.ptLightStrength },
    uNormalOn: { value: 1.0 },
    uBands: { value: PALETTES.orbitals.defaultBands },
    uProxyStrength: { value: 1.0 },
    uTermOn: { value: 0.0 },
    uRimOn: { value: 1.0 },
    uSpecOn: { value: 1.0 },
    uLocalLightsOn: { value: 1.0 },
    uHullWorldWidth: { value: 0.020 },
    uTintStrength: { value: PALETTES.orbitals.defaultTintStrength },
    uTime: { value: 0.0 }
  };
}

export function createDepthMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: DEPTH_PACK_VERT, fragmentShader: DEPTH_PACK_FRAG, side: THREE.BackSide, toneMapped: false
  });
}

export function createEdgeMatCache() {
  const edgeMats = new Map();
  const getEdgeMat = (objId, doubleSide = false) => {
    const key = `${objId}_${doubleSide ? 1 : 0}`;
    let m = edgeMats.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { uObjId: { value: objId } },
        vertexShader: EDGE_VERT, fragmentShader: EDGE_FRAG,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false
      });
      edgeMats.set(key, m);
    }
    return m;
  };
  return { edgeMats, getEdgeMat };
}

export function createSurfaceMaterialFactory(shared, dummyTex) {
  return function createSurfaceMaterial(opts = {}) {
    const isWater = Boolean(opts.isWater);
    const isActor = Boolean(opts.isActor);
    const tex = opts.map || null;
    const normTex = opts.normalMap || null;
    if (tex) {
      tex.colorSpace = THREE.NoColorSpace; // we decode sRGB -> linear explicitly in BEAUTY_FRAG
      tex.needsUpdate = true;
    }
    if (normTex) {
      normTex.colorSpace = THREE.NoColorSpace;
      normTex.needsUpdate = true;
    }
    return new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        tAlbedo: { value: tex || dummyTex },
        uHasAlbedo: { value: tex ? 1.0 : 0.0 },
        tNormal: { value: normTex || dummyTex },
        uHasNormal: { value: normTex ? 1.0 : 0.0 },
        uNormalScale: { value: opts.normalScale ?? 1.0 },
        uParallax: { value: opts.parallax ?? 0.0 },
        uAntiRepeat: { value: opts.antiRepeat ? 1.0 : 0.0 },
        uAlphaCutout: { value: opts.alphaCutout ? 1.0 : 0.0 },
        uFaceLift: { value: opts.faceLift ?? 0.0 },
        uDappledOn: { value: opts.dappledOn ? 1.0 : 0.0 },
        uIsWater: { value: isWater ? 1.0 : 0.0 },
        uIsActor: { value: isActor ? 1.0 : 0.0 },
        uHitFlash: { value: 0.0 }
      },
      vertexShader: BEAUTY_VERT, fragmentShader: BEAUTY_FRAG,
      side: opts.doubleSide || isWater ? THREE.DoubleSide : THREE.FrontSide,
      transparent: isWater, depthWrite: !isWater, toneMapped: false
    });
  };
}

export function createHullMaterialFactory(shared) {
  return function createHullMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uInkColor: shared.uInkColor,
        uTintStrength: shared.uTintStrength,
        uHullWorldWidth: shared.uHullWorldWidth
      },
      vertexShader: HULL_VERT, fragmentShader: HULL_FRAG,
      side: THREE.BackSide, toneMapped: false
    });
  };
}
