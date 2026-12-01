// Clean 0-UV diorama builder for Isolated Study #1: stepped terrace, ruin arch, smooth trees, pier & water.
import * as THREE from './vendor/three.module.min.js';
import { PALETTES } from './study-illus-shaders.js';

const TAU = Math.PI * 2;

// Merge geometries with per-vertex color & contact AO while assigning a discrete Object-ID.
export function buildPartMesh(material, objId, buildFn, isShadowCaster = true) {
  const pos = [], nrm = [], col = [], ao = [];
  const c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3();

  function pushGeo(geo, hex, aoBot = 1.0, aoTop = 1.0, tr = null) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    let minY = Infinity, maxY = -Infinity;
    const nMat = tr ? new THREE.Matrix3().getNormalMatrix(tr) : null;
    const pts = [];
    for (let i = 0; i < pAttr.count; i++) {
      v.fromBufferAttribute(pAttr, i);
      if (tr) v.applyMatrix4(tr);
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
      pts.push(v.x, v.y, v.z);
    }
    const span = Math.max(0.001, maxY - minY);
    c.set(hex);
    for (let i = 0; i < pAttr.count; i++) {
      const y = pts[i * 3 + 1];
      pos.push(pts[i * 3], y, pts[i * 3 + 2]);
      n.fromBufferAttribute(nAttr, i);
      if (nMat) n.applyMatrix3(nMat).normalize();
      nrm.push(n.x, n.y, n.z);
      col.push(c.r, c.g, c.b);
      ao.push(aoBot + (aoTop - aoBot) * ((y - minY) / span));
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }

  function box(w, h, d, x, y, z, hex, aoBot = 0.65, aoTop = 1.0, ry = 0) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)),
      new THREE.Vector3(1, 1, 1)
    );
    pushGeo(new THREE.BoxGeometry(w, h, d), hex, aoBot, aoTop, m);
  }

  function cyl(rt, rb, h, seg, x, y, z, hex, aoBot = 0.65, aoTop = 1.0, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
      new THREE.Vector3(1, 1, 1)
    );
    pushGeo(new THREE.CylinderGeometry(rt, rb, h, seg), hex, aoBot, aoTop, m);
  }

  function sphere(r, sx, sy, sz, x, y, z, hex, aoBot = 0.68, aoTop = 1.0) {
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion(),
      new THREE.Vector3(sx, sy, sz)
    );
    pushGeo(new THREE.SphereGeometry(r, 18, 12), hex, aoBot, aoTop, m);
  }

  buildFn({ box, cyl, sphere, pushGeo });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.objId = objId;
  mesh.userData.noShadow = !isShadowCaster;
  return mesh;
}

export function groundHeightAt(x, z) {
  if (x >= -1.6 && x <= 1.6 && z >= -3.65 && z <= -1.0) return 0.56;
  if (x >= -1.1 && x <= 1.1 && z > -1.0 && z <= 0.0) {
    const t = 1 - (z + 1.0) / 1.0;
    return Math.ceil(t * 4) * 0.14;
  }
  return 0.0;
}

export function isWaterAt(x, z) { return Math.hypot(x, z) > 4.25; }
export function isWalkableAt(x, z) {
  if (Math.hypot(x, z) > 3.95) return false;
  if (Math.abs(x - 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.abs(x + 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.hypot(x - 2.85, z - 0.55) < 0.55 || Math.hypot(x + 2.85, z - 0.15) < 0.55) return false;
  if (Math.hypot(x - 2.15, z - 1.65) < 0.55) return false;
  return true;
}

export function buildIllustrativeScene(scene, surfaceMat, waterMat) {
  const root = new THREE.Group();
  scene.add(root);
  const slots = [];
  const addTagged = (role, objId, buildFn, mat = surfaceMat, cast = true) => {
    const m = buildPartMesh(mat, objId, buildFn, cast);
    m.userData.role = role;
    root.add(m);
    slots.push({ mesh: m, role, buildFn });
    return m;
  };

  function populate(pal) {
    for (const s of slots) {
      root.remove(s.mesh);
      s.mesh.geometry?.dispose();
    }
    slots.length = 0;

    // 1..39: Ground, plinth, steps & circular shore + calm sea disk (low edge weight 0.28)
    addTagged('ground', 10, ({ cyl }) => {
      cyl(4.35, 4.28, 0.24, 42, 0, -0.12, 0, pal.ground, 0.52, 1.0);
    });
    addTagged('terrace', 14, ({ box }) => {
      box(3.4, 0.56, 2.7, 0, 0.28, -2.35, pal.stoneTrim, 0.62, 1.0);
      for (let i = 0; i < 4; i++) {
        box(2.2, 0.14, 0.28, 0, 0.07 + i * 0.14, -0.15 - i * 0.25, pal.stone, 0.68, 1.0);
      }
    });
    // Circular surrounding sea basin (ID 18, shoreline foam around island radius 4.35, fades seamlessly to horizon)
    (() => {
      const geo = new THREE.CircleGeometry(15.5, 64);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const col = [], ao = [];
      const c = new THREE.Color(pal.water);
      for (let i = 0; i < pos.count; i++) {
        const r = Math.hypot(pos.getX(i), pos.getZ(i));
        const shoreDist = Math.max(0, (r - 4.22) / 0.95);
        col.push(c.r, c.g, c.b);
        ao.push(Math.min(1, shoreDist));
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
      const m = new THREE.Mesh(geo, waterMat);
      m.position.y = -0.22;
      m.userData.objId = 18;
      m.userData.noShadow = true;
      m.userData.noOutline = true;
      root.add(m);
      slots.push({ mesh: m, role: 'water' });
    })();

    // 40..119: Architecture, pillars, arch, pier, boulders & trees (weight 0.78)
    let id = 42;
    for (const sx of [-1.55, 1.55]) {
      addTagged('pillar', id++, ({ box }) => {
        box(0.84, 0.26, 0.84, sx, 0.69, -2.35, pal.stoneTrim, 0.62, 1.0);
        box(0.64, 1.95, 0.64, sx, 1.79, -2.35, pal.stone, 0.72, 1.0);
        box(0.82, 0.22, 0.82, sx, 2.86, -2.35, pal.stoneTrim, 0.74, 1.0);
      });
    }
    addTagged('arch', id++, ({ box, cyl }) => {
      box(4.1, 0.42, 0.68, 0, 3.18, -2.35, pal.stone, 0.74, 1.0);
      box(2.4, 0.26, 0.56, 0, 3.52, -2.35, pal.stoneTrim, 0.78, 1.0);
      cyl(0.55, 0.55, 0.16, 20, 0, 4.18, -2.35, pal.stoneTrim, 0.82, 1.0, Math.PI / 2);
    });
    addTagged('parapet', id++, ({ box }) => {
      box(1.75, 0.46, 0.34, -2.65, 0.23, -1.45, pal.stoneTrim, 0.60, 1.0, 0.26);
      box(1.55, 0.46, 0.34, 2.65, 0.23, -1.35, pal.stoneTrim, 0.60, 1.0, -0.24);
    });
    addTagged('pier', id++, ({ box, cyl }) => {
      for (let i = 0; i < 6; i++) box(1.26, 0.08, 0.28, 0, 0.05, 4.18 + i * 0.32, pal.wood, 0.75, 1.0);
      for (const px of [-0.52, 0.52]) {
        cyl(0.08, 0.09, 0.56, 8, px, -0.14, 4.45, pal.wood, 0.5, 1.0);
        cyl(0.08, 0.09, 0.56, 8, px, -0.14, 5.75, pal.wood, 0.5, 1.0);
      }
    });
    // Smooth boulders (no faceted noise!)
    addTagged('rock', id++, ({ sphere }) => {
      sphere(0.40, 1.2, 0.75, 1.0, -1.75, 0.14, 2.55, pal.stoneTrim, 0.62, 1.0);
      sphere(0.26, 1.0, 0.8, 0.9, -1.35, 0.10, 2.75, pal.stone, 0.65, 1.0);
      sphere(0.36, 1.15, 0.72, 1.0, 1.85, 0.12, 2.75, pal.stoneTrim, 0.62, 1.0);
    });
    // Stylized smooth trees (clean cloud spheres, zero triangle crease artifacts)
    const trees = [[-2.85, 0.15, 1.05], [2.85, 0.55, 1.12], [2.15, 1.65, 0.85]];
    for (const [tx, tz, sc] of trees) {
      addTagged('trunk', id++, ({ cyl }) => {
        cyl(0.11 * sc, 0.18 * sc, 1.45 * sc, 10, tx, 0.72 * sc, tz, pal.wood, 0.55, 1.0);
      });
      addTagged('canopy', id++, ({ sphere }) => {
        sphere(0.74 * sc, 1.25, 0.82, 1.18, tx, 1.68 * sc, tz, pal.foliage, 0.68, 1.0);
        sphere(0.54 * sc, 1.18, 0.76, 1.12, tx + 0.34 * sc, 1.88 * sc, tz - 0.14 * sc, pal.foliageHi, 0.78, 1.0);
        sphere(0.46 * sc, 1.12, 0.72, 1.08, tx - 0.32 * sc, 1.56 * sc, tz + 0.22 * sc, pal.foliage, 0.65, 1.0);
      });
    }
    // Banner pole + animated pennant flag
    addTagged('pole', id++, ({ cyl }) => {
      cyl(0.04, 0.05, 2.5, 8, -2.55, 1.25, -1.55, pal.wood, 0.65, 1.0);
    });
  }

  // Animated 12fps pennant flag mesh
  const flagGeo = new THREE.PlaneGeometry(0.76, 0.36, 8, 2);
  flagGeo.translate(0.38, 0, 0);
  const fPos = flagGeo.attributes.position;
  const fCol = [], fAo = [];
  const fc = new THREE.Color(PALETTES.sable.vfxAccent);
  for (let i = 0; i < fPos.count; i++) { fCol.push(fc.r, fc.g, fc.b); fAo.push(1.0); }
  flagGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
  flagGeo.setAttribute('aAo', new THREE.Float32BufferAttribute(fAo, 1));
  const flagMesh = new THREE.Mesh(flagGeo, surfaceMat);
  flagMesh.position.set(-2.55, 2.28, -1.55);
  flagMesh.userData.objId = 95;
  scene.add(flagMesh);

  populate(PALETTES.sable);

  function setPalette(key) {
    const pal = PALETTES[key] || PALETTES.sable;
    populate(pal);
    const attr = flagMesh.geometry.attributes.color;
    fc.set(pal.vfxAccent);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, fc.r, fc.g, fc.b);
    attr.needsUpdate = true;
  }

  function update(timeStepped) {
    const attr = flagMesh.geometry.attributes.position;
    for (let i = 0; i < attr.count; i++) {
      const x = attr.getX(i);
      const wave = Math.sin(x * 5.5 - timeStepped * 4.2) * 0.09 * (x / 0.76);
      attr.setZ(i, wave);
    }
    attr.needsUpdate = true;
    flagMesh.geometry.computeVertexNormals();
  }

  return { setPalette, update };
}
