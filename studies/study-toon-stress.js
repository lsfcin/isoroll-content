// Study #2 actor stress copies: clones hero/Sentinel GLBs onto a walkable grid and poses them per frame.
import * as THREE from './vendor/index.js';
import { LAYER_ACTOR } from './npr-shadow-proxies.js';
import { poseHeroParts, poseSentinelParts } from './study-toon-actors.js';
import { clamp } from './study-toon-motion.js';

const GRID_STEP = 1.2;
const PHASE_STEP = 0.37;
const MAX_COPIES = 200;
const PART_KEYS = ['Torso', 'Head', 'ArmL', 'ArmR', 'LegL', 'LegR', 'Cape', 'Gear', 'Hips'];

function collectParts(root) {
  const parts = {};
  root.traverse(o => {
    for (const key of PART_KEYS) {
      if ((o.name === key || o.name.startsWith(key + '.')) && !parts[key]) parts[key] = o;
    }
  });
  return parts;
}

function spiralCells(isWalkableAt, startPos, maxRadius, step = GRID_STEP) {
  const cells = [];
  const maxRing = Math.max(1, Math.ceil(maxRadius / step));
  const pushIfValid = (ix, iz) => {
    const x = ix * step, z = iz * step;
    if (Math.hypot(x - startPos[0], z - startPos[1]) < step * 0.5) return;
    if (isWalkableAt(x, z)) cells.push([x, z]);
  };
  pushIfValid(0, 0);
  for (let r = 1; r <= maxRing; r++) {
    for (let ix = -r; ix <= r; ix++) pushIfValid(ix, -r);
    for (let iz = -r + 1; iz <= r; iz++) pushIfValid(r, iz);
    for (let ix = r - 1; ix >= -r; ix--) pushIfValid(ix, r);
    for (let iz = r - 1; iz >= -r + 1; iz--) pushIfValid(-r, iz);
  }
  return cells;
}

function pickCell(cells, index, isWalkableAt) {
  if (!cells.length) return [0, 0];
  const base = cells[index % cells.length];
  const lap = Math.floor(index / cells.length);
  if (lap === 0) return base;
  const ang = lap * 2.39996;
  const rad = 0.18 + 0.06 * Math.min(lap, 6);
  const x = base[0] + Math.cos(ang) * rad;
  const z = base[1] + Math.sin(ang) * rad;
  return isWalkableAt(x, z) ? [x, z] : base;
}

export function createToonStress({ scene, getTemplates, isWalkableAt, groundHeightAt, startPos, maxRadius }) {
  const group = new THREE.Group();
  scene.add(group);
  const copies = [];
  let builtCount = 0;
  let builtPreset = null;

  function rebuild(targetCount, preset) {
    group.clear();
    copies.length = 0;
    if (targetCount === 0) {
      builtCount = 0;
      builtPreset = preset;
      return;
    }
    const { hero, sentinel } = getTemplates(preset);
    if (!hero || !sentinel) return;

    const cells = spiralCells(isWalkableAt, startPos, maxRadius);
    for (let i = 0; i < targetCount; i++) {
      const isSentinel = (i & 1) === 1;
      const root = (isSentinel ? sentinel : hero).clone();
      root.visible = true;
      root.traverse(o => { o.layers.set(LAYER_ACTOR); });
      const [x, z] = pickCell(cells, i, isWalkableAt);
      const y = groundHeightAt(x, z);
      root.position.set(x, y, z);
      root.rotation.y = Math.atan2(-x, -z);
      group.add(root);
      copies.push({ root, parts: collectParts(root), isSentinel, baseY: y });
    }
    builtCount = targetCount;
    builtPreset = preset;
  }

  return {
    update(count, preset, timeStepped) {
      const targetCount = Math.round(clamp(Number(count) || 0, 0, MAX_COPIES));
      if (targetCount !== builtCount || preset !== builtPreset) rebuild(targetCount, preset);
      for (let i = 0; i < copies.length; i++) {
        const c = copies[i];
        const t = timeStepped + i * PHASE_STEP;
        if (c.isSentinel) {
          c.root.position.y = c.baseY + 0.06 + Math.sin(t * 2.2) * 0.04;
          c.root.rotation.z = Math.sin(t * 1.2) * 0.03;
          poseSentinelParts(c.parts, t);
        } else {
          poseHeroParts(c.parts, builtPreset, t * 7.2, 1, t, 0);
        }
      }
    },
    getRoots: () => (copies.length ? [group] : []),
    getCount: () => copies.length
  };
}
