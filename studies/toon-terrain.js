// Study #2 stage layout: brazier light positions plus ground height, water and walkability queries read from the registered slabs.
import * as THREE from './vendor/index.js';

export const LIGHT_POSITIONS = [
  new THREE.Vector3(-1.85, 1.08, -0.68),
  new THREE.Vector3(1.85, 1.08, -0.68)
];

// The stage builders register what they build (via box/cyl opts `slab`, see toon-mesh.js), so geometry and queries share one description.
// A slab is {cx, cz, hx, hz} (box) or {cx, cz, r} (disc). Floors add top, walk (inset from the edge, or {x0, x1, z0, z1}, or false);
// blockers add margin (how far an actor keeps off). Water exists when the stage has a water disc: it is everywhere no floor is.
const floors = [], blockers = [];
let hasWater = false;

export function clearTerrain() { floors.length = blockers.length = 0; hasWater = false; }
export function addSlab(s) { (s.kind === 'floor' ? floors : blockers).push(s); }
export function addWater() { hasWater = true; }

// Is (x, z) inside slab s, with its edge moved out by grow (negative: in)?
function inside(s, x, z, grow = 0) {
  if (s.r !== undefined) return Math.hypot(x - s.cx, z - s.cz) <= s.r + grow;
  return Math.abs(x - s.cx) <= s.hx + grow && Math.abs(z - s.cz) <= s.hz + grow;
}

function walkableOn(f, x, z) {
  const w = f.walk;
  if (w === false) return false;
  if (typeof w === 'object') return x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1;
  return inside(f, x, z, -w);
}

export const groundHeightAt = (x, z) => floors.reduce((top, f) => (inside(f, x, z) ? Math.max(top, f.top) : top), 0);

export const isWaterAt = (x, z) => hasWater && !floors.some(f => inside(f, x, z));

export const isWalkableAt = (x, z) =>
  floors.some(f => walkableOn(f, x, z)) && !blockers.some(b => inside(b, x, z, b.margin));
