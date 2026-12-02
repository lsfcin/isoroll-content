// Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper.
import * as THREE from './vendor/index.js';
import { addSlab, clearTerrain } from './toon-terrain.js';
import { buildToonMesh, allocObjId, reserveObjId, releaseObjId } from './toon-mesh.js';

export function createStageCtx(scene, surfaceMat, stageMats) {
  const root = new THREE.Group();
  scene.add(root);
  const slots = [];
  const crystalMeshes = [];

  const addTagged = (role, objId, buildFn, mat = surfaceMat) => {
    const m = buildToonMesh(mat, reserveObjId(objId, role), buildFn);
    m.userData.slabs.forEach(addSlab);
    root.add(m);
    slots.push(m);
  };

  // Floating emissive crystal above a brazier; octa = [radius, sx, sy, sz], lift raises it above the light point.
  const addBrazierCrystal = (idx, lp, coreHex, octa, lift) => {
    const crystal = buildToonMesh(surfaceMat, allocObjId('brazierCrystal'), ({ octa: o }) => {
      o(octa[0], octa[1], octa[2], octa[3], 0, 0, 0, coreHex, { emissive: 1.0 });
    }, false);
    crystal.position.set(lp.x, lp.y + lift, lp.z);
    root.add(crystal);
    slots.push(crystal);
    crystalMeshes.push({ mesh: crystal, base: crystal.position.clone(), phase: idx * Math.PI });
  };

  function clearSlots() {
    for (const mesh of slots) {
      root.remove(mesh);
      releaseObjId(mesh.userData.objId);
      mesh.geometry.dispose();
    }
    slots.length = 0;
    clearTerrain();
    crystalMeshes.length = 0;
  }

  return { crystalMeshes, addTagged, addBrazierCrystal, clearSlots, surfaceMat, stageMats };
}
