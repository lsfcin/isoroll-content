// Actor shadow casters: the visible world bounds that fit the dynamic sun map, and the material swap that draws only the casters
import * as THREE from './vendor/index.js';

export const LAYER_ACTOR = 1; // actors live on this layer so shadow cameras can include or skip them
const meshBounds = new THREE.Box3();
const rootBounds = new THREE.Box3();
const hiddenMeshes = [];
const swappedMeshes = [];
const originalMaterials = [];

const isCaster = o => o.isMesh && !o.userData.noShadow;

function includeCasterBounds(o) {
  if (!isCaster(o)) return;
  if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
  rootBounds.union(meshBounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
}

// World bounds of the visible casting meshes under root, accumulated into box.
export function actorBounds(root, box) {
  root.updateMatrixWorld(true);
  rootBounds.makeEmpty();
  root.traverseVisible(includeCasterBounds);
  return box.union(rootBounds);
}

// Swaps the depth material (mats.forMesh) onto casters under swapRoots, runs draw(), then restores everything.
export function withDepthSwap(swapRoots, mats, draw) {
  const hiddenStart = hiddenMeshes.length, swappedStart = swappedMeshes.length;
  const swapMesh = o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noShadow) { hiddenMeshes.push(o); o.visible = false; return; }
    swappedMeshes.push(o);
    originalMaterials.push(o.material);
    o.material = mats.forMesh(o);
  };
  try {
    for (const root of swapRoots) root.traverse(swapMesh);
    draw();
  } finally {
    for (let i = swappedStart; i < swappedMeshes.length; i++) swappedMeshes[i].material = originalMaterials[i];
    for (let i = hiddenStart; i < hiddenMeshes.length; i++) hiddenMeshes[i].visible = true;
    swappedMeshes.length = originalMaterials.length = swappedStart;
    hiddenMeshes.length = hiddenStart;
  }
}
