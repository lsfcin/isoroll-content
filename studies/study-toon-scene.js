// Study #2 stage facade: builds the reference stage for each preset and animates the brazier crystals.
import * as THREE from './vendor/index.js';
import { lampOffset } from './study-toon-motion.js';
import { PALETTES } from './toon-palettes.js';
import { createStageCtx } from './toon-stage-ctx.js';
import { buildStageS1 } from './toon-stage-s1.js';

export function buildToonScene(scene, surfaceMat, stageMats = {}) {
  const ctx = createStageCtx(scene, surfaceMat, stageMats);

  function setPalette(key) {
    ctx.clearSlots();
    buildStageS1(ctx, PALETTES[key] || PALETTES.orbitals, key);
  }

  setPalette('orbitals');

  // Moves the lamp crystals (orbit: they also circle their rest point). Returns each lamp's offset from rest, in lamp order.
  const lampOffsets = [new THREE.Vector3(), new THREE.Vector3()];
  function update(timeStepped, orbit = false) {
    ctx.crystalMeshes.forEach((c, i) => {
      c.mesh.position.copy(c.base).add(lampOffset(timeStepped, c.phase, orbit, lampOffsets[i]));
      c.mesh.rotation.y = timeStepped * 1.1 + c.phase;
    });
    return lampOffsets.slice(0, ctx.crystalMeshes.length);
  }

  return { setPalette, update };
}
