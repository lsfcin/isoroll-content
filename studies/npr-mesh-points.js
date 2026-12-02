// Shared by both studies' mesh builders: a primitive's positions moved by its transform, its height span (for contact AO) and normal matrix.
import * as THREE from './vendor/index.js';

const v = new THREE.Vector3();

// g: the non-indexed geometry to read (dispose it when it is not geo); pts: flat xyz; minY/span: the height range, span never 0.
export function transformedPoints(geo, tr) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pAttr = g.attributes.position;
  const pts = [];
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pAttr.count; i++) {
    v.fromBufferAttribute(pAttr, i);
    if (tr) v.applyMatrix4(tr);
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
    pts.push(v.x, v.y, v.z);
  }
  return { g, pts, count: pAttr.count, minY, span: Math.max(0.001, maxY - minY), nMat: tr ? new THREE.Matrix3().getNormalMatrix(tr) : null };
}
