// Study #2 stage surface materials: repeating floor/stone textures with their normal maps.
import * as THREE from './vendor/index.js';

const TEX = 'study-toon-assets/textures/';
const GRASS = 'frieren-grass-iso';

// grassnm=now|soft|flat: isotropic relief of the Frieren grass (directional grass flips on rotation).
const GRASS_RELIEF = {
  now: { normal: GRASS, normalScale: 1.15, parallax: 0.020 },
  soft: { normal: `${GRASS}-soft`, normalScale: 1.0, parallax: 0.008 },
  flat: { normal: GRASS, normalScale: 0, parallax: 0 }
};
// floorbake=0|r2|r3|r4 (1 = r3): grass shading + Kuwahara radius baked offline (tools/floor_bake_painted.py).
const BAKE_ALBEDO = { 0: GRASS, r2: `${GRASS}-painted-r2`, r3: `${GRASS}-painted-r3`, r4: `${GRASS}-painted-r4` };
const BAKE_ALIAS = { 1: 'r3' };

/** Resolve raw URL values to a valid {grassnm, floorbake}; unknown values fall back to the defaults. */
export function floorVariantFromParams(params) {
  const grassnm = params.get('grassnm');
  const bake = BAKE_ALIAS[params.get('floorbake')] ?? params.get('floorbake');
  return {
    grassnm: Object.hasOwn(GRASS_RELIEF, grassnm) ? grassnm : 'now',
    floorbake: Object.hasOwn(BAKE_ALBEDO, bake) ? bake : '0'
  };
}

export function createStageMats(pipeline, markShadowDirty) {
  const texLoader = new THREE.TextureLoader();
  const cache = new Map();
  const loadRepeatTex = (url, colorSpace) => {
    if (!cache.has(url)) {
      const t = texLoader.load(url, markShadowDirty);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
      t.colorSpace = colorSpace;
      cache.set(url, t);
    }
    return cache.get(url);
  };
  const albedoTex = name => loadRepeatTex(`${TEX}${name}.png`, THREE.SRGBColorSpace);
  const normalTex = name => loadRepeatTex(`${TEX}${name}-nm.png`, THREE.NoColorSpace);
  const surface = (name, extra, albedo = name, normal = name) => pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: albedoTex(albedo),
    normalMap: normalTex(normal),
    ...extra
  });

  const variant = floorVariantFromParams(new URLSearchParams(location.search));
  const relief = GRASS_RELIEF[variant.grassnm];
  const frierenFloor = surface(GRASS, { normalScale: relief.normalScale, parallax: relief.parallax, dappledOn: true },
    BAKE_ALBEDO[variant.floorbake], relief.normal);

  /** Live swap of the Frieren floor: pass {grassnm}, {floorbake} or both; no reload. Returns the variant now shown. */
  const setFloorVariant = (next = {}) => {
    const wanted = floorVariantFromParams(new URLSearchParams(
      Object.entries({ ...variant, ...next }).map(([k, v]) => [k, String(v)])));
    Object.assign(variant, wanted);
    const r = GRASS_RELIEF[variant.grassnm];
    const u = frierenFloor.uniforms;
    u.tAlbedo.value = albedoTex(BAKE_ALBEDO[variant.floorbake]);
    u.tNormal.value = normalTex(r.normal);
    u.uNormalScale.value = r.normalScale;
    u.uParallax.value = r.parallax;
    markShadowDirty();
    return { ...variant };
  };

  return {
    orbitalsFloor: surface('orbitals-deck', { normalScale: 1.15, parallax: 0.008 }),
    hadesFloor: surface('hades-floor', { normalScale: 1.20, parallax: 0.018, antiRepeat: true }),
    hadesStone: surface('hades-stone-ink', { normalScale: 0.95 }),
    frierenFloor,
    setFloorVariant,
    flagMat: pipeline.createSurfaceMaterial({ isWater: false, isActor: false, doubleSide: true })
  };
}
