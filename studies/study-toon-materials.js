// Study #2 stage surface materials: repeating floor/stone textures with their normal maps.
import * as THREE from './vendor/index.js';

const TEX = 'study-toon-assets/textures/';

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
  const surface = (name, extra) => pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: albedoTex(name),
    normalMap: normalTex(name),
    ...extra
  });

  // Frieren grass: its normal map is the soft one (broad mounds, tools/generate_floor_textures.py): the tufts read as no per-clump facets.
  const frierenFloor = surface('frieren-grass-iso', { normalScale: 1.0, parallax: 0.008, dappledOn: true });

  return {
    orbitalsFloor: surface('orbitals-deck', { normalScale: 1.15, parallax: 0.008 }),
    hadesFloor: surface('hades-floor', { normalScale: 1.20, parallax: 0.018, antiRepeat: true }),
    hadesStone: surface('hades-stone-ink', { normalScale: 0.95 }),
    frierenFloor,
    flagMat: pipeline.createSurfaceMaterial({ isWater: false, isActor: false, doubleSide: true })
  };
}
