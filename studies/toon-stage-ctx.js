// Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper.
import * as THREE from './vendor/index.js';
import { addSlab, clearTerrain } from './toon-terrain.js';
import { buildToonMesh, allocObjId, reserveObjId, releaseObjId } from './toon-mesh.js';

export function createStageCtx(scene, surfaceMat, waterMat, stageMats) {
  const root = new THREE.Group();
  scene.add(root);
  const slots = [];
  const crystalMeshes = [];

  // objId null: allocate a free one; a number is reserved as given (see the registry in toon-mesh.js).
  const addTagged = (role, objId, buildFn, mat = surfaceMat, cast = true) => {
    const id = objId == null ? allocObjId(role) : reserveObjId(objId, role);
    const m = buildToonMesh(mat, null, id, buildFn, cast);
    m.userData.role = role;
    m.userData.slabs.forEach(addSlab);
    root.add(m);
    slots.push({ mesh: m, role });
    return m;
  };

  // Floating emissive crystal above a brazier; octa = [radius, sx, sy, sz], lift raises it above the light point.
  const addBrazierCrystal = (idx, lp, coreHex, octa, lift) => {
    const crystal = buildToonMesh(surfaceMat, null, allocObjId('brazierCrystal'), ({ octa: o }) => {
      o(octa[0], octa[1], octa[2], octa[3], 0, 0, 0, coreHex, { emissive: 1.0, specMask: 1.0 });
    }, false);
    crystal.position.set(lp.x, lp.y + lift, lp.z);
    root.add(crystal);
    slots.push({ mesh: crystal, role: 'brazierCrystal' });
    crystalMeshes.push({ mesh: crystal, base: crystal.position.clone(), phase: idx * Math.PI });
  };

  function clearSlots() {
    for (const s of slots) {
      root.remove(s.mesh);
      releaseObjId(s.mesh.userData.objId);
      s.mesh.geometry?.dispose();
    }
    slots.length = 0;
    clearTerrain();
    crystalMeshes.length = 0;
  }

  return { root, slots, crystalMeshes, addTagged, addBrazierCrystal, clearSlots, surfaceMat, waterMat, stageMats };
}
