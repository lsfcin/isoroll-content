// Study #2 reference-matched low-detail stages (S1): orbitals walkway, hades courtyard, frieren clearing.
import { LIGHT_POSITIONS } from './toon-terrain.js';

export function buildStageS1(ctx, pal, key) {
  const { addTagged } = ctx;
  if (key === 'orbitals') {
    const floorMat = ctx.stageMats.orbitalsFloor || ctx.surfaceMat;
    // Stepped sci-fi walkway slabs with UVs aligned cleanly to step edges
    addTagged('deckWalkway', 10, ({ box }) => {
      box(3.8, 0.28, 3.6, 0, -0.14, 2.0, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.9, 0.2, 3.8, 3.6, 2, 1], aoBot: 0.85, aoTop: 1.0, slab: 'floor' });
      box(3.5, 0.36, 2.3, 0, 0.0, -0.8, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.75, -1.95, 3.5, 2.3, 2, 0.75], aoBot: 0.85, aoTop: 1.0, slab: 'floor', walk: 0 });
      box(3.2, 0.44, 2.0, 0, 0.14, -2.7, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.6, -3.7, 3.2, 2.0, 2, 0.5], aoBot: 0.85, aoTop: 1.0,
        slab: 'floor', walk: { x0: -1.6, x1: 1.6, z0: -2.2, z1: -1.7 } });
    }, floorMat);

    // Reactor gate archway at back + glowing amber brazier pillars & dark cavern ribs
    addTagged('reactorGate', 42, ({ box, cyl, octa }) => {
      for (const sx of [-1.35, 1.35]) {
        box(0.56, 2.2, 0.56, sx, 1.46, -2.95, '#b87654', { aoBot: 0.9, aoTop: 1.0 });
        box(0.72, 0.32, 0.72, sx, 0.52, -2.95, '#685e7c', { aoBot: 0.9, aoTop: 1.0 });
        box(0.24, 1.3, 0.16, sx, 1.45, -2.64, '#ff9852', { emissive: 1.0 });
      }
      box(3.4, 0.44, 0.68, 0, 2.66, -2.95, '#c98862', { aoBot: 1.0, aoTop: 1.0 });
      cyl(0.46, 0.46, 0.18, 16, 0, 3.04, -2.95, '#76698c', { rx: Math.PI / 2 });
      octa(0.20, 1.0, 1.0, 0.6, 0, 3.04, -2.95, '#ffab5e', { emissive: 1.0 });
    });

    // Low-detail terraced cavern ledges + faceted crimson energy crystal formations (shifted out so radial braziers clear cliff edge)
    addTagged('cliffWalls', 50, ({ box, octa }) => {
      for (const sx of [-1, 1]) {
        box(1.1, 1.35, 4.2, sx * 2.80, 0.55, -1.3, '#3a345c', { rz: sx * -0.22, ry: sx * 0.12 });
        box(0.85, 0.72, 2.6, sx * 2.50, 0.25, 1.7, '#2b2847', { rz: sx * -0.15 });
        octa(0.32, 0.9, 1.55, 0.85, sx * 2.35, 1.18, -0.6, '#ff4252', { emissive: 1.0, rz: sx * -0.25 });
        octa(0.22, 0.9, 1.3, 0.85, sx * 2.55, 0.82, 0.3, '#ff6870', { emissive: 1.0, rz: sx * -0.35 });
      }
    });
    return;
  }

  if (key === 'hades') {
    const floorMat = ctx.stageMats.hadesFloor || ctx.surfaceMat;
    // Dark Greek courtyard slabs with bold inked joints
    addTagged('hadesFloor', 10, ({ box }) => {
      box(7.4, 0.28, 5.4, 0, -0.14, 0.6, '#ffffff', { uvMode: 'planarXZ', uvScale: 0.36, aoBot: 0.75, aoTop: 1.0, slab: 'floor', walk: 0.3 });
      box(7.2, 0.36, 1.6, 0, 0.18, -2.7, '#ffffff', {
        uvMode: 'planarXZ', uvScale: 0.36, aoBot: 0.75, aoTop: 1.0, slab: 'floor', walk: { x0: -3.4, x1: 3.4, z0: -2.3, z1: -1.9 }
      });
    }, floorMat);

    // Gold recessed weapon-pedestal squares along the back courtyard edge (echoing hades-test.png)
    addTagged('weaponTrim', 40, ({ box }) => {
      for (const px of [-2.15, -0.75, 0.75, 2.15]) {
        box(1.02, 0.05, 0.88, px, 0.02, -1.62, '#c97b2c', { aoBot: 1.0, aoTop: 1.0, specMask: 0.6 });
        box(0.82, 0.06, 0.68, px, 0.025, -1.62, '#592334', { aoBot: 1.0, aoTop: 1.0 });
      }
    });

    const stoneMat = ctx.stageMats.hadesStone || ctx.surfaceMat;
    // Low-detail broken Greek pillars + beams with Hades baked comic-ink texture + crimson frieze
    addTagged('greekRuins', 44, ({ cyl, box }) => {
      for (const px of [-2.95, 2.95]) {
        cyl(0.30, 0.34, 1.95, 10, px, 1.32, -2.85, '#c7b8d4', { aoBot: 0.85, aoTop: 1.0 });
        box(0.80, 0.22, 0.80, px, 0.45, -2.85, '#a896b8');
      }
      box(6.6, 0.24, 0.56, 0, 2.38, -2.85, '#a896b8');
      box(2.2, 0.38, 0.34, -2.5, 0.19, 2.9, '#a896b8', { ry: 0.2 });
      box(2.2, 0.38, 0.34, 2.5, 0.19, 2.9, '#a896b8', { ry: -0.2 });
    }, stoneMat);
    addTagged('greekFrieze', 45, ({ box }) => {
      box(6.2, 0.10, 0.58, 0, 2.22, -2.85, '#992234');
    });

    // Twin Hades braziers (warm amber left + bright green Tartarus flame right)
    for (const [idx, lp] of LIGHT_POSITIONS.entries()) {
      const coreHex = idx === 0 ? pal.brazierCore0 : pal.brazierCore1;
      addTagged('brazierPedestal', 46 + idx, ({ cyl, box }) => {
        box(0.58, 0.18, 0.58, lp.x, 0.09, lp.z, '#a896b8', { slab: 'block' });
        cyl(0.20, 0.26, 0.62, 8, lp.x, 0.49, lp.z, '#c7b8d4');
      }, stoneMat);
      addTagged('brazierTrim', 48 + idx, ({ box }) => {
        box(0.44, 0.12, 0.44, lp.x, 0.84, lp.z, '#b88238', { specMask: 0.7 });
      });
      ctx.addBrazierCrystal(idx, lp, coreHex, [0.22, 0.9, 1.55, 0.9], 0.14);
    }
    return;
  }

  // frieren S1: soft grassy clearing mound + mossy low ruin + sunlit trees (no phantom brazier lights)
  const grassMat = ctx.stageMats.frierenFloor || ctx.surfaceMat;
  addTagged('frierenGrass', 10, ({ cyl }) => {
    cyl(4.5, 5.1, 0.22, 32, 0, -0.11, 0.2, '#ffffff', { uvMode: 'planarXZ', uvScale: 0.24, aoBot: 0.55, aoTop: 1.0, slab: 'floor', walk: 0.9 });
  }, grassMat);

  addTagged('mossRuin', 42, ({ box }) => {
    box(0.92, 0.64, 0.68, -2.55, 0.30, -1.65, '#8b8578', { ry: 0.24, aoBot: 0.8, aoTop: 1.0 });
    box(1.04, 0.14, 0.78, -2.55, 0.66, -1.65, '#a8a194', { ry: 0.24 });
  });

  for (const [idx, [tx, tz, sc]] of [[-2.65, -0.35, 1.15], [2.75, 0.65, 0.95]].entries()) {
    addTagged('trunk', 50 + idx * 2, ({ cyl }) => {
      cyl(0.16 * sc, 0.26 * sc, 2.1 * sc, 10, tx, 1.0 * sc, tz, pal.wood, { aoBot: 0.85, aoTop: 1.0, slab: 'block', margin: 0.35 });
    });
    const pc = [tx, 2.35 * sc, tz];
    addTagged('canopy', 51 + idx * 2, ({ sphere }) => {
      const pOpts = { proxyMode: 'sphere', proxyCenter: pc, proxyBlend: 0.82, aoBot: 1.0, aoTop: 1.0 };
      sphere(0.88 * sc, 1.25, 0.85, 1.15, tx, 2.35 * sc, tz, pal.foliage, pOpts);
      sphere(0.62 * sc, 1.15, 0.80, 1.10, tx + 0.35 * sc, 2.55 * sc, tz - 0.12 * sc, pal.foliageHi, pOpts);
    });
  }
}
