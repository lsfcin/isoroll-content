// Per-vertex ILM data for GLB actors (aIlm): the GLBs carry no baked AO, so the cavity is measured from the rest-pose geometry once at load.
import * as THREE from './vendor/index.js';

const RADIUS = 0.045; // of the actor's height: wide enough to see the other side of an armpit or a neck, narrow enough to skip the whole body
const GAIN = 3.0; // mean cosine of the neighbours above the surface (concave 90 deg crease ~ 0.3-0.5) to ILM
const CONVEX_GAIN = 0.8; // gentle curvature (c ~ -0.15 on a limb) must stay near neutral: only sharp edges read as protruding
const PROTRUDE = 0.35; // convex parts rise less than creases fall: the sun term must not light away-facing sides

// Writes aIlm (-1 crease .. +1 protruding) on every mesh's geometry, in rest-pose scene space so neighbouring parts (arm and torso) see each other.
export function addIlm(scene, meshes) {
  scene.updateMatrixWorld(true);
  const pts = [], nrm = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3(), box = new THREE.Box3();
  for (const m of meshes) {
    const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal;
    const nm = new THREE.Matrix3().getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      pts.push(v.x, v.y, v.z); nrm.push(n.x, n.y, n.z);
      box.expandByPoint(v);
    }
  }
  const R = RADIUS * Math.max(box.max.y - box.min.y, 0.5), key = (x, y, z) => `${x},${y},${z}`;
  const cell = c => Math.floor(c / R), grid = new Map();
  for (let i = 0; i < pts.length; i += 3) {
    const k = key(cell(pts[i]), cell(pts[i + 1]), cell(pts[i + 2]));
    (grid.get(k) ?? grid.set(k, []).get(k)).push(i);
  }
  const ilm = new Float32Array(pts.length / 3);
  for (let i = 0; i < pts.length; i += 3) {
    let sum = 0, wsum = 0;
    const cx = cell(pts[i]), cy = cell(pts[i + 1]), cz = cell(pts[i + 2]);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of grid.get(key(cx + dx, cy + dy, cz + dz)) ?? []) {
        const x = pts[j] - pts[i], y = pts[j + 1] - pts[i + 1], z = pts[j + 2] - pts[i + 2], d = Math.hypot(x, y, z);
        if (d < 1e-5 || d > R) continue;
        const w = 1 - d / R;
        sum += w * (x * nrm[i] + y * nrm[i + 1] + z * nrm[i + 2]) / d; wsum += w;
      }
    }
    const c = wsum > 0 ? sum / wsum : 0; // > 0: neighbours stand above the surface = a cavity
    ilm[i / 3] = c > 0 ? -Math.min(1, c * GAIN) : Math.min(PROTRUDE, -c * CONVEX_GAIN);
  }
  let at = 0;
  for (const m of meshes) {
    const count = m.geometry.attributes.position.count;
    m.geometry.setAttribute('aIlm', new THREE.BufferAttribute(ilm.slice(at, at + count), 1));
    at += count;
  }
}
