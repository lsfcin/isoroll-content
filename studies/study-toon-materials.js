// Study #2 stage surface materials: repeating floor/stone textures with their normal maps.
import * as THREE from './vendor/index.js';

const TEX = 'study-toon-assets/textures/';

export function createStageMats(pipeline, markShadowDirty) {
  const texLoader = new THREE.TextureLoader();
  const loadRepeatTex = url => {
    const t = texLoader.load(url, markShadowDirty);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  // floorbake=1: Frieren floor albedo with grass shading + Kuwahara baked offline (tools/floor_bake_painted.py).
  const floorAlbedo = new URLSearchParams(location.search).get('floorbake') === '1'
    ? 'frieren-grass-iso-painted' : 'frieren-grass-iso';
  const surface = (name, extra, albedo = name) => pipeline.createSurfaceMaterial({
    isWater: false, isActor: false,
    map: loadRepeatTex(`${TEX}${albedo}.png`),
    normalMap: loadRepeatTex(`${TEX}${name}-nm.png`),
    ...extra
  });
  return {
    orbitalsFloor: surface('orbitals-deck', { normalScale: 1.15, parallax: 0.008 }),
    hadesFloor: surface('hades-floor', { normalScale: 1.20, parallax: 0.018, antiRepeat: true }),
    hadesStone: surface('hades-stone-ink', { normalScale: 0.95 }),
    frierenFloor: surface('frieren-grass-iso', { normalScale: 1.15, parallax: 0.020, dappledOn: true }, floorAlbedo),
    flagMat: pipeline.createSurfaceMaterial({ isWater: false, isActor: false, doubleSide: true })
  };
}
