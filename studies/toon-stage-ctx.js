// Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper.
import * as THREE from './vendor/index.js';
import { buildToonMesh } from './toon-mesh.js';

export function createStageCtx(scene, surfaceMat, waterMat, stageMats) {
  const root = new THREE.Group();
  scene.add(root);
  const slots = [];
  const crystalMeshes = [];

  const addTagged = (role, objId, buildFn, mat = surfaceMat, cast = true) => {
    const m = buildToonMesh(mat, null, objId, buildFn, cast);
    m.userData.role = role;
    root.add(m);
    slots.push({ mesh: m, role });
    return m;
  };

  // Floating emissive crystal above a brazier; octa = [radius, sx, sy, sz], lift raises it above the light point.
  const addBrazierCrystal = (idx, lp, coreHex, octa, lift) => {
    const crystal = buildToonMesh(surfaceMat, null, 48 + idx, ({ octa: o }) => {
      o(octa[0], octa[1], octa[2], octa[3], 0, 0, 0, coreHex, { emissive: 1.0, specMask: 1.0 });
    }, false);
    crystal.position.set(lp.x, lp.y + lift, lp.z);
    root.add(crystal);
    slots.push({ mesh: crystal, role: 'brazierCrystal' });
    crystalMeshes.push({ mesh: crystal, baseY: lp.y + lift, phase: idx * Math.PI });
  };

  function clearSlots() {
    for (const s of slots) {
      root.remove(s.mesh);
      s.mesh.geometry?.dispose();
    }
    slots.length = 0;
    crystalMeshes.length = 0;
  }

  return { root, slots, crystalMeshes, addTagged, addBrazierCrystal, clearSlots, surfaceMat, waterMat, stageMats };
}
