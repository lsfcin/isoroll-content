// Study #2 stage facade: builds the S0 sanctuary or an S1 reference stage per preset, plus the pennant flag and brazier crystals.
import { PALETTES } from './toon-palettes.js';
import { createStageCtx } from './toon-stage-ctx.js';
import { createToonFlag } from './toon-flag.js';
import { buildStageS0 } from './toon-stage-s0.js';
import { buildStageS1 } from './toon-stage-s1.js';

export function buildToonScene(scene, surfaceMat, waterMat, stageMats = {}) {
  const ctx = createStageCtx(scene, surfaceMat, waterMat, stageMats);
  const flag = createToonFlag(scene, stageMats.flagMat || surfaceMat);
  let currentPalette = 'orbitals';
  let currentStage = 's1';

  function populate() {
    ctx.clearSlots();
    const pal = PALETTES[currentPalette] || PALETTES.orbitals;
    flag.mesh.visible = currentStage === 's0';
    if (currentStage === 's0') buildStageS0(ctx, pal);
    else buildStageS1(ctx, pal, currentPalette);
    flag.setAccent(pal.vfxAccent);
  }

  populate();

  function setPalette(key) {
    currentPalette = key;
    populate();
  }

  function setStageMode(mode) {
    currentStage = mode === 's0' ? 's0' : 's1';
    populate();
  }

  function update(timeStepped) {
    flag.update(timeStepped);
    for (const c of ctx.crystalMeshes) {
      c.mesh.position.y = c.baseY + Math.sin(timeStepped * 2.6 + c.phase) * 0.08;
      c.mesh.rotation.y = timeStepped * 1.1 + c.phase;
    }
  }

  return { setPalette, setStageMode, update };
}
