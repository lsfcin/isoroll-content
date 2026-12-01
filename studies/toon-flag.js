// Study #2 animated 12fps pennant flag (stage S0 only, double-sided cloth).
import * as THREE from './vendor/index.js';
import { PALETTES } from './toon-palettes.js';
import { setToonAttributes, reserveObjId } from './toon-mesh.js';

export function createToonFlag(scene, material) {
  const geo = new THREE.PlaneGeometry(0.78, 0.38, 8, 2);
  geo.translate(0.39, 0, 0);
  const count = geo.attributes.position.count;
  const col = [], ao = [], prx = [], sm = [], sp = [], em = [];
  const fc = new THREE.Color(PALETTES.orbitals.vfxAccent);
  for (let i = 0; i < count; i++) {
    col.push(fc.r, fc.g, fc.b); ao.push(1.0);
    prx.push(0, 0, 1); sm.push(0, 0, 1); sp.push(0.2); em.push(0);
  }
  setToonAttributes(geo, col, ao, prx, sm, sp, em);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(-2.58, 2.34, -1.55);
  mesh.userData.objId = reserveObjId(95, 'flag');
  mesh.userData.noShadow = true;
  scene.add(mesh);

  let lastStep = null; // the wave only changes when the stepped time does (12 fps), so positions and normals are redone then
  return {
    mesh,
    setAccent(hex) {
      const attr = geo.attributes.color;
      fc.set(hex);
      for (let i = 0; i < attr.count; i++) attr.setXYZ(i, fc.r, fc.g, fc.b);
      attr.needsUpdate = true;
    },
    update(timeStepped) {
      if (!mesh.visible || timeStepped === lastStep) return;
      lastStep = timeStepped;
      const attr = geo.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const x = attr.getX(i);
        const wave = Math.sin(x * 5.5 - timeStepped * 4.4) * 0.09 * (x / 0.78);
        attr.setZ(i, wave);
      }
      attr.needsUpdate = true;
      geo.computeVertexNormals();
    }
  };
}
