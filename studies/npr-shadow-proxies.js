// Actor shadow casters: the visible world bounds that fit the dynamic sun map, and the material swap that draws only the casters
import * as THREE from './vendor/index.js';

export const LAYER_ACTOR = 1; // actors live on this layer so shadow cameras can include or skip them
const _bb = new THREE.Box3();

export const isCaster = o => o.isMesh && !o.userData.isHull && !o.userData.noShadow;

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

// Swaps the depth material (mats.forMesh) onto casters under swapRoots, runs draw(), then restores everything.
export function withDepthSwap(swapRoots, mats, draw) {
  const hidden = [], swapped = [];
  for (const root of swapRoots) root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noShadow || o.userData.isHull) { hidden.push(o); o.visible = false; return; }
    swapped.push([o, o.material]);
    o.material = mats.forMesh(o);
  });
  draw();
  for (const [o, m] of swapped) o.material = m;
  for (const o of hidden) o.visible = true;
}
