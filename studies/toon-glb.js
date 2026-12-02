// Study #2 GLB actors: wires a loaded glTF hierarchy to toon materials, attributes and hulls, and loads the character files.
import * as THREE from './vendor/index.js';
import { addIlm } from './toon-glb-ilm.js';

export function prepGlbHierarchy(gltfScene, pipeline, hullMat, isSentinel, matList) {
  const parts = {};
  const ID_MAP = isSentinel
    ? { Torso: 160, Head: 161, ArmL: 162, ArmR: 163, LegL: 164, LegR: 165 }
    : { Torso: 130, Head: 132, LegL: 135, LegR: 136, ArmL: 137, ArmR: 138, Cape: 134, Gear: 139 };

  const matCache = new Map();
  const meshes = [];

  gltfScene.traverse(o => {
    for (const key of Object.keys(ID_MAP).concat(['Hips'])) {
      if (o.name === key || o.name.startsWith(key + '.')) {
        if (!parts[key]) parts[key] = o;
      }
    }
    if (o.isMesh) meshes.push(o);
  });

  addIlm(gltfScene, meshes); // per-vertex ILM cavity (ilm=1), measured once
  for (const o of meshes) {
    const geo = o.geometry;
    const count = geo.attributes.position.count;
    if (!geo.attributes.color) {
      const col = new Float32Array(count * 3);
      col.fill(1.0);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    if (!geo.attributes.aProxyNormal && geo.attributes.normal) {
      geo.setAttribute('aProxyNormal', geo.attributes.normal.clone());
    }
    if (!geo.attributes.aSmoothNormal && geo.attributes.normal) {
      geo.setAttribute('aSmoothNormal', geo.attributes.normal.clone());
    }
    if (!geo.attributes.aAo) {
      const ao = new Float32Array(count);
      ao.fill(1.0);
      geo.setAttribute('aAo', new THREE.BufferAttribute(ao, 1));
    }
    if (!geo.attributes.aSpecMask) {
      const sp = new Float32Array(count);
      const isHeadPart = o.name === 'Head' || o.name.startsWith('Head.');
      sp.fill(isHeadPart ? 0.0 : isSentinel ? 0.55 : 0.25);
      geo.setAttribute('aSpecMask', new THREE.BufferAttribute(sp, 1));
    }
    if (!geo.attributes.aEmissive) {
      const em = new Float32Array(count);
      geo.setAttribute('aEmissive', new THREE.BufferAttribute(em, 1));
    }

    let objId = isSentinel ? 160 : 130;
    let isHead = false;
    for (const [k, id] of Object.entries(ID_MAP)) {
      if (o.name === k || o.name.startsWith(k + '.')) {
        objId = id;
        if (k === 'Head') isHead = true;
        break;
      }
    }
    o.userData.objId = objId;
    o.userData.noShadow = false;

    const tex = o.material?.map || null;
    const cacheKey = `${tex ? tex.uuid : 'notex'}_${isHead ? 1 : 0}`;
    let mat = matCache.get(cacheKey);
    if (!mat) {
      mat = pipeline.createSurfaceMaterial({
        isActor: true,
        map: tex,
        alphaCutout: true,
        faceLift: isHead && !isSentinel ? 0.80 : 0.0
      });
      matCache.set(cacheKey, mat);
      matList.push(mat);
    }
    o.material = mat;

    if (hullMat) {
      const hull = new THREE.Mesh(geo, hullMat);
      hull.userData.isHull = true;
      hull.userData.noShadow = true;
      hull.userData.noOutline = true;
      hull.visible = false;
      o.add(hull);
    }
  }

  return parts;
}

// Loads the three hero GLBs and the sentinel GLB under their roots; state collects heroes, sent and material lists.
export function loadToonGlbs({ pipeline, hullMat, heroRoot, sentinelRoot, state, onReady }) {
  const loader = new THREE.GLTFLoader();
  for (const key of ['orbitals', 'frieren', 'hades']) {
    loader.load(`study-toon-assets/char-${key}.glb`, gltf => {
      const root = new THREE.Group();
      root.add(gltf.scene);
      const parts = prepGlbHierarchy(gltf.scene, pipeline, hullMat, false, state.heroMats);
      heroRoot.add(root);
      state.heroes[key] = { root, parts };
      onReady();
    });
  }
  loader.load('study-toon-assets/char-sentinel.glb', gltf => {
    const root = new THREE.Group();
    root.add(gltf.scene);
    const parts = prepGlbHierarchy(gltf.scene, pipeline, hullMat, true, state.sentMats);
    sentinelRoot.add(root);
    state.sent = { root, parts };
    onReady();
  });
}
