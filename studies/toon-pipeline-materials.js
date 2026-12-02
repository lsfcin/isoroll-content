// Study #2 pipeline materials: shared uniforms, cached edge G-buffer, beauty surface and hull materials.
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { EDGE_VERT, EDGE_FRAG, HULL_VERT, HULL_FRAG } from './toon-glsl-gbuffer.js';
import { BEAUTY_VERT, BEAUTY_FRAG } from './toon-glsl-beauty.js';
import { withObjectSpace } from './toon-glsl-style.js';
import { PT_SHADOW_SIZE, PT_LIGHT_RADIUS } from './npr-shadows.js';
import { createCutoutVariants } from './toon-cutout.js';
import { UNTAGGED_ID } from './toon-mesh.js';
import { makeCloudTexture } from './toon-skycloud-tex.js';

const BEAUTY_VERT_OBJ = withObjectSpace(BEAUTY_VERT); // + the mesh-space varyings the brush style reads

export function createSharedUniforms(shadows) {
  return {
    ...shadows.uniforms,
    tPtShadow0: { value: shadows.ptRTs[0].texture },
    tPtShadow1: { value: shadows.ptRTs[1].texture },
    uInkCrush: { value: 0.0 },
    uPtShadowTexel: { value: new THREE.Vector2(1.0 / PT_SHADOW_SIZE, 1.0 / PT_SHADOW_SIZE) },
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
    uPtRad: { value: PT_LIGHT_RADIUS },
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
    uTime: { value: 0.0 },
    // shadow edge radius and look options (study-toon-dock.js sets them from the dock rows of study-toon-params.js)
    uOlGap: { value: 0.0 }, uOlK: { value: 0.5 }, // wider ink at depth jumps, read by the mask and composite passes
    uInkBoil: { value: 0.0 }, uInkAmp: { value: 0.8 }, // 12 fps line wobble, read by the composite pass
    uSkyCloud: { value: 0.0 }, uCloudCover: { value: 0.35 }, // read by the composite pass (toon-pipeline-post.js)
    uVignette: { value: 0.0 }, uVigAmt: { value: 0.5 }, // frame darkening, read by the composite pass (toon-glsl-vignette.js)
    tCloud: { value: makeCloudTexture() }, uCloudSh: { value: 0.0 }, uCloudShCover: { value: 0.35 }, // one mask for the sky pass and the ground shadows (toon-glsl-cloudsh.js)
    uTerrace: { value: 0.0 }, uTerraceN: { value: 4 }, // terraced shade normals (toon-glsl-terrace.js)
    uSunRim: { value: 0.0 }, uSunRimW: { value: 4 }, // sun-side silhouette rim (toon-glsl-sunrim.js)
    uIlmOn: { value: 0.0 }, uIlmAmt: { value: 0.3 }, // per-vertex threshold bias on the sun N.L (toon-glsl-ilm.js)
    uShRad: { value: 16 }, uShStyle: { value: 0.0 }, uStylePitch: { value: 0.1 }, uShWarm: { value: 0.0 }, uShWarmAmt: { value: 0.35 }
  };
}

// Edge G-buffer materials: one cut-out variant set per (object id, side); getEdgeMat(mesh) reads id, side and alpha map off the mesh.
export function createEdgeMatCache() {
  const edgeMats = new Map();
  const getEdgeMat = mesh => {
    const objId = mesh.userData.objId ?? UNTAGGED_ID;
    const doubleSide = mesh.material?.side === THREE.DoubleSide;
    const key = `${objId}_${doubleSide ? 1 : 0}`;
    let variants = edgeMats.get(key);
    if (!variants) {
      variants = createCutoutVariants(map => new THREE.ShaderMaterial({
        uniforms: { uObjId: { value: objId }, tAlbedo: { value: map } },
        defines: map ? { ALPHA_CUTOUT: 1 } : {},
        vertexShader: EDGE_VERT, fragmentShader: EDGE_FRAG,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false
      }));
      edgeMats.set(key, variants);
    }
    return variants.forMesh(mesh);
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
      tex.colorSpace = THREE.SRGBColorSpace; // the GPU decodes to linear before filtering; the shader reads linear
      if (tex.image) tex.needsUpdate = true; // still loading: the TextureLoader flags the upload itself on load
    }
    if (normTex) {
      normTex.colorSpace = THREE.NoColorSpace;
      if (normTex.image) normTex.needsUpdate = true;
    }
    const cutout = Boolean(opts.alphaCutout && tex); // only meshes with an alpha map compile the discard
    const mat = new THREE.ShaderMaterial({
      defines: cutout ? { ALPHA_CUTOUT: 1 } : {},
      uniforms: {
        ...shared,
        tAlbedo: { value: tex || dummyTex },
        uHasAlbedo: { value: tex ? 1.0 : 0.0 },
        tNormal: { value: normTex || dummyTex },
        uHasNormal: { value: normTex ? 1.0 : 0.0 },
        uNormalScale: { value: opts.normalScale ?? 1.0 },
        uParallax: { value: opts.parallax ?? 0.0 },
        uAntiRepeat: { value: opts.antiRepeat ? 1.0 : 0.0 },
        uFaceLift: { value: opts.faceLift ?? 0.0 },
        uDappledOn: { value: opts.dappledOn ? 1.0 : 0.0 },
        uIsWater: { value: isWater ? 1.0 : 0.0 },
        uIsActor: { value: isActor ? 1.0 : 0.0 },
        uHitFlash: { value: 0.0 }
      },
      vertexShader: BEAUTY_VERT_OBJ, fragmentShader: BEAUTY_FRAG,
      side: opts.doubleSide || isWater ? THREE.DoubleSide : THREE.FrontSide,
      transparent: isWater, depthWrite: !isWater, toneMapped: false
    });
    mat.defaultAttributeValues.aIlm = [0]; // meshes without the measured cavity (scenery, primitives): only their aAo counts
    if (cutout) mat.userData.cutoutMap = tex; // read by the depth and edge passes (toon-cutout.js)
    return mat;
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
