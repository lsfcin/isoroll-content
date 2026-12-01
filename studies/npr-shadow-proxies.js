// Actor shadow casters: the visible world bounds that fit the dynamic sun map, and the coarse (vertex-clustered) caster geometry variants
import * as THREE from './vendor/index.js';

const _bb = new THREE.Box3();

const isCaster = o => o.isMesh && !o.userData.isHull && !o.userData.noShadow;

// World bounds of the visible casting meshes under root, accumulated into box.
export function actorBounds(root, box) {
  root.updateMatrixWorld(true);
  root.traverseVisible(o => {
    if (!isCaster(o)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    box.union(_bb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  });
  return box;
}

// Actor caster variants (shcaster URL param / dock): grid cell in metres, 0 = the full mesh. First value = default.
export const CASTER_CELLS = { full: 0, c2: 0.02, c4: 0.04 };

const cellKey = (p, i, inv) => `${Math.floor(p.getX(i) * inv)},${Math.floor(p.getY(i) * inv)},${Math.floor(p.getZ(i) * inv)}`;

// Vertex clustering: vertices in one grid cell (size `cell`, geometry units) merge into their mean; collapsed triangles vanish.
// Position only: no uv, so the caller casts it through the plain depth material (the hero cut-out alpha changes no caster pixel).
export function coarsen(geo, cell) {
  const pos = geo.attributes.position, idx = geo.index;
  const inv = 1 / cell, cellOf = new Map(), remap = new Int32Array(pos.count);
  const sums = [];
  for (let i = 0; i < pos.count; i++) {
    const key = cellKey(pos, i, inv);
    let c = cellOf.get(key);
    if (c === undefined) { c = sums.length / 4; cellOf.set(key, c); sums.push(0, 0, 0, 0); }
    sums[c * 4] += pos.getX(i); sums[c * 4 + 1] += pos.getY(i); sums[c * 4 + 2] += pos.getZ(i); sums[c * 4 + 3]++;
    remap[i] = c;
  }
  const positions = new Float32Array(sums.length / 4 * 3);
  for (let c = 0; c < sums.length / 4; c++) for (let k = 0; k < 3; k++) positions[c * 3 + k] = sums[c * 4 + k] / sums[c * 4 + 3];
  const tris = [], n = idx ? idx.count : pos.count;
  for (let t = 0; t < n; t += 3) {
    const a = remap[idx ? idx.getX(t) : t], b = remap[idx ? idx.getX(t + 1) : t + 1], c = remap[idx ? idx.getX(t + 2) : t + 2];
    if (a !== b && b !== c && a !== c) tris.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setIndex(tris);
  return out;
}

let coarseCache = new WeakMap(); // source geometry -> Map("variant@worldScale" -> coarse geometry)
const built = new Set(); // every coarse geometry alive, for disposeCasters

const worldScaleX = mesh => Math.max(Math.hypot(...mesh.matrixWorld.elements.slice(0, 3)), 1e-6); // matrixWorld is fresh: actorBounds updated it this frame

// geoFor for withDepthSwap: the coarse caster geometry of a mesh under `variant`, built on first use, or null for the full mesh.
export function casterGeometryFor(variant) {
  const world = CASTER_CELLS[variant] ?? 0;
  if (!world) return null;
  return mesh => {
    const scale = worldScaleX(mesh);
    const key = `${variant}@${scale.toFixed(3)}`;
    let byKey = coarseCache.get(mesh.geometry);
    if (!byKey) coarseCache.set(mesh.geometry, byKey = new Map());
    let g = byKey.get(key);
    if (!g) {
      byKey.set(key, g = coarsen(mesh.geometry, world / scale));
      built.add(g);
    }
    return g;
  };
}

// Frees the GPU buffers of every coarse geometry and forgets them (they are rebuilt on demand).
export function disposeCasters() {
  for (const g of built) g.dispose();
  built.clear();
  coarseCache = new WeakMap();
}
