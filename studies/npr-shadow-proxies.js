// Study shadow proxies for the dynamic actor map: visible bounds and ground blobs.
import * as THREE from './vendor/index.js';

const BLOB_LIFT = 0.02;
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

const BLOB_VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const BLOB_FRAG = `precision highp float; uniform vec3 uShadowTint; varying vec2 vUv;
  void main() { float a = 1.0 - smoothstep(0.72, 1.0, length(vUv * 2.0 - 1.0)); gl_FragColor = vec4(mix(vec3(1.0), uShadowTint, 0.9 * a), 1.0); }`;

// A multiplicative, soft-edged ellipse on the ground under each actor root (palette shadowTint).
export function createBlobs(scene, shadowTint) {
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uShadowTint: shadowTint }, vertexShader: BLOB_VERT, fragmentShader: BLOB_FRAG,
    transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending,
    blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  });
  const meshes = [];
  const box = new THREE.Box3(), ctr = new THREE.Vector3(), size = new THREE.Vector3();
  const blobFor = i => {
    if (!meshes[i]) {
      meshes[i] = new THREE.Mesh(geo, mat);
      Object.assign(meshes[i].userData, { noShadow: true, noOutline: true });
      meshes[i].frustumCulled = false;
      scene.add(meshes[i]);
    }
    return meshes[i];
  };
  return {
    update(roots, groundAt, on) {
      meshes.forEach(m => { m.visible = false; });
      if (!on) return;
      roots.forEach((root, i) => {
        box.makeEmpty();
        if (!root.visible || actorBounds(root, box).isEmpty()) return;
        box.getCenter(ctr).setY(groundAt(ctr.x, ctr.z) + BLOB_LIFT);
        box.getSize(size);
        const blob = blobFor(i);
        blob.position.copy(ctr);
        blob.scale.set(Math.max(0.7, size.x * 1.25), 1, Math.max(0.7, size.z * 1.25));
        blob.visible = true;
      });
    },
    dispose() { geo.dispose(); mat.dispose(); meshes.forEach(m => scene.remove(m)); }
  };
}
