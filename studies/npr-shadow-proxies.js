// Actor shadow casters: the visible world bounds that fit the dynamic sun map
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
