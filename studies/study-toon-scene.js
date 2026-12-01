// Custom 0-UV sanctuary (S0) + reference-matched low-detail stages (S1), welded smooth normals, and 60fps motes for Study #2 Phase 2.
import * as THREE from './vendor/three.module.min.js';
import { PALETTES } from './study-toon-shaders.js';

export const LIGHT_POSITIONS = [
  new THREE.Vector3(-1.85, 1.08, -0.68),
  new THREE.Vector3(1.85, 1.08, -0.68)
];

// Merge primitives with per-part proxy normals, welded smooth normals, UVs, spec & emissive masks.
export function buildToonMesh(material, hullMaterial, objId, buildFn, isShadowCaster = true) {
  const pos = [], nrm = [], proxy = [], uvs = [], col = [], ao = [], spec = [], em = [];
  const c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), pn = new THREE.Vector3();

  function pushGeo(geo, hex, opts = {}) {
    const {
      aoBot = 0.65, aoTop = 1.0, specMask = 0.0, emissive = 0.0,
      proxyMode = 'none', proxyCenter = null, proxyBlend = 0.0, tr = null,
      uvMode = 'mesh', uvScale = 1.0, uvRect = null
    } = opts;
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const uvAttr = g.attributes.uv;
    let minY = Infinity, maxY = -Infinity;
    let cx = 0, cy = 0, cz = 0;
    const nMat = tr ? new THREE.Matrix3().getNormalMatrix(tr) : null;
    const pts = [];
    for (let i = 0; i < pAttr.count; i++) {
      v.fromBufferAttribute(pAttr, i);
      if (tr) v.applyMatrix4(tr);
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
      cx += v.x; cy += v.y; cz += v.z;
      pts.push(v.x, v.y, v.z);
    }
    const count = Math.max(1, pAttr.count);
    const pcx = proxyCenter ? proxyCenter[0] : cx / count;
    const pcy = proxyCenter ? proxyCenter[1] : cy / count;
    const pcz = proxyCenter ? proxyCenter[2] : cz / count;
    const span = Math.max(0.001, maxY - minY);
    c.set(hex);

    for (let i = 0; i < pAttr.count; i++) {
      const px = pts[i * 3], py = pts[i * 3 + 1], pz = pts[i * 3 + 2];
      pos.push(px, py, pz);
      n.fromBufferAttribute(nAttr, i);
      if (nMat) n.applyMatrix3(nMat).normalize();
      nrm.push(n.x, n.y, n.z);

      if (proxyMode === 'sphere' && proxyBlend > 0.001) {
        pn.set(px - pcx, py - pcy, pz - pcz);
        if (pn.lengthSq() < 1e-5) pn.copy(n); else pn.normalize();
        pn.lerpVectors(n, pn, proxyBlend).normalize();
      } else if (proxyMode === 'up' && proxyBlend > 0.001) {
        pn.set(0, 1, 0).lerpVectors(n, pn, proxyBlend).normalize();
      } else {
        pn.copy(n);
      }
      proxy.push(pn.x, pn.y, pn.z);

      if (uvMode === 'planarXZ' && uvRect) {
        uvs.push(((px - uvRect[0]) / uvRect[2]) * uvRect[4], ((pz - uvRect[1]) / uvRect[3]) * uvRect[5]);
      } else if (uvMode === 'planarXZ') {
        uvs.push(px * uvScale + 0.5, pz * uvScale + 0.5);
      } else if (uvAttr) {
        uvs.push(uvAttr.getX(i) * uvScale, uvAttr.getY(i) * uvScale);
      } else {
        uvs.push(0, 0);
      }

      col.push(c.r, c.g, c.b);
      ao.push(aoBot + (aoTop - aoBot) * ((py - minY) / span));
      spec.push(specMask);
      em.push(emissive);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
  }

  function xform(x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    return new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz)
    );
  }

  function box(w, h, d, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0);
    pushGeo(new THREE.BoxGeometry(w, h, d), hex, { ...opts, tr });
  }
  function cyl(rt, rb, h, seg, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0);
    pushGeo(new THREE.CylinderGeometry(rt, rb, h, seg), hex, { ...opts, tr });
  }
  function cone(r, h, seg, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0);
    pushGeo(new THREE.ConeGeometry(r, h, seg), hex, { ...opts, tr });
  }
  function sphere(r, sx, sy, sz, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0, sx, sy, sz);
    pushGeo(new THREE.SphereGeometry(r, opts.segW || 16, opts.segH || 12), hex, { ...opts, tr });
  }
  function octa(r, sx, sy, sz, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0, sx, sy, sz);
    pushGeo(new THREE.OctahedronGeometry(r, 0), hex, { ...opts, tr });
  }

  buildFn({ box, cyl, cone, sphere, octa, pushGeo });

  const smooth = new Float32Array(pos.length);
  const accum = new Map();
  for (let i = 0; i < pos.length; i += 3) {
    const key = `${Math.round(pos[i] * 400)},${Math.round(pos[i + 1] * 400)},${Math.round(pos[i + 2] * 400)}`;
    let acc = accum.get(key);
    if (!acc) { acc = [0, 0, 0]; accum.set(key, acc); }
    acc[0] += nrm[i]; acc[1] += nrm[i + 1]; acc[2] += nrm[i + 2];
  }
  for (let i = 0; i < pos.length; i += 3) {
    const key = `${Math.round(pos[i] * 400)},${Math.round(pos[i + 1] * 400)},${Math.round(pos[i + 2] * 400)}`;
    const acc = accum.get(key);
    const len = Math.hypot(acc[0], acc[1], acc[2]) || 1;
    smooth[i] = acc[0] / len; smooth[i + 1] = acc[1] / len; smooth[i + 2] = acc[2] / len;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('aProxyNormal', new THREE.Float32BufferAttribute(proxy, 3));
  geo.setAttribute('aSmoothNormal', new THREE.BufferAttribute(smooth, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
  geo.setAttribute('aSpecMask', new THREE.Float32BufferAttribute(spec, 1));
  geo.setAttribute('aEmissive', new THREE.Float32BufferAttribute(em, 1));

  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.objId = objId;
  mesh.userData.noShadow = !isShadowCaster;

  if (hullMaterial) {
    const hull = new THREE.Mesh(geo, hullMaterial);
    hull.userData.isHull = true;
    hull.userData.noShadow = true;
    hull.userData.noOutline = true;
    hull.visible = false;
    mesh.add(hull);
  }
  return mesh;
}

export function groundHeightAt(x, z, stageMode = 's1', preset = 'orbitals') {
  if (stageMode === 's1') {
    if (preset === 'orbitals') {
      if (z < -1.8) return 0.36;
      if (z < 0.3) return 0.18;
      return 0.0;
    }
    if (preset === 'hades') {
      return z < -1.9 ? 0.36 : 0.0;
    }
    return 0.0;
  }
  if (x >= -1.75 && x <= 1.75 && z >= -3.65 && z <= -1.0) return 0.56;
  if (x >= -1.15 && x <= 1.15 && z > -1.0 && z <= 0.05) {
    const t = 1 - (z + 1.0) / 1.05;
    return Math.ceil(t * 4) * 0.14;
  }
  return 0.0;
}

export function isWaterAt(x, z, stageMode = 's1') {
  if (stageMode === 's1') return false;
  return Math.hypot(x, z) > 4.30;
}

export function isWalkableAt(x, z, stageMode = 's1', preset = 'orbitals') {
  if (stageMode === 's1') {
    if (preset === 'orbitals') {
      if (Math.abs(x) > 1.75 || z > 3.6 || z < -2.2) return false;
      return true;
    }
    if (preset === 'hades') {
      if (Math.abs(x) > 3.4 || z > 3.2 || z < -2.3) return false;
      if (Math.hypot(x - 1.85, z + 0.68) < 0.50 || Math.hypot(x + 1.85, z + 0.68) < 0.50) return false;
      return true;
    }
    // frieren clearing
    if (Math.hypot(x, z) > 3.6) return false;
    if (Math.hypot(x + 2.5, z + 0.5) < 0.65 || Math.hypot(x - 2.6, z - 0.6) < 0.65) return false;
    return true;
  }
  if (Math.hypot(x, z) > 3.92) return false;
  if (Math.abs(x - 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.abs(x + 1.55) < 0.65 && Math.abs(z + 2.35) < 0.65) return false;
  if (Math.hypot(x - 1.85, z + 0.68) < 0.52 || Math.hypot(x + 1.85, z + 0.68) < 0.52) return false;
  if (Math.hypot(x - 2.90, z - 0.95) < 0.58 || Math.hypot(x + 2.85, z - 0.25) < 0.58) return false;
  if (Math.hypot(x - 2.15, z - 1.85) < 0.52) return false;
  return true;
}

export function buildToonScene(scene, surfaceMat, waterMat, stageMats = {}) {
  const root = new THREE.Group();
  scene.add(root);
  const slots = [];
  const crystalMeshes = [];
  let currentPalette = 'orbitals';
  let currentStage = 's1';

  const addTagged = (role, objId, buildFn, mat = surfaceMat, cast = true) => {
    const m = buildToonMesh(mat, null, objId, buildFn, cast);
    m.userData.role = role;
    root.add(m);
    slots.push({ mesh: m, role });
    return m;
  };

  // Animated 12fps pennant flag (used in S0 only, double-sided cloth)
  const flagGeo = new THREE.PlaneGeometry(0.78, 0.38, 8, 2);
  flagGeo.translate(0.39, 0, 0);
  const fCount = flagGeo.attributes.position.count;
  const fCol = [], fAo = [], fPrx = [], fSm = [], fSp = [], fEm = [];
  const fc = new THREE.Color(PALETTES.orbitals.vfxAccent);
  for (let i = 0; i < fCount; i++) {
    fCol.push(fc.r, fc.g, fc.b); fAo.push(1.0);
    fPrx.push(0, 0, 1); fSm.push(0, 0, 1); fSp.push(0.2); fEm.push(0);
  }
  flagGeo.setAttribute('color', new THREE.Float32BufferAttribute(fCol, 3));
  flagGeo.setAttribute('aAo', new THREE.Float32BufferAttribute(fAo, 1));
  flagGeo.setAttribute('aProxyNormal', new THREE.Float32BufferAttribute(fPrx, 3));
  flagGeo.setAttribute('aSmoothNormal', new THREE.Float32BufferAttribute(fSm, 3));
  flagGeo.setAttribute('aSpecMask', new THREE.Float32BufferAttribute(fSp, 1));
  flagGeo.setAttribute('aEmissive', new THREE.Float32BufferAttribute(fEm, 1));
  const flagMesh = new THREE.Mesh(flagGeo, stageMats.flagMat || surfaceMat);
  flagMesh.position.set(-2.58, 2.34, -1.55);
  flagMesh.userData.objId = 95;
  flagMesh.userData.noShadow = true;
  scene.add(flagMesh);

  function clearSlots() {
    for (const s of slots) {
      root.remove(s.mesh);
      s.mesh.geometry?.dispose();
    }
    slots.length = 0;
    crystalMeshes.length = 0;
  }

  function buildS0(pal) {
    flagMesh.visible = true;
    addTagged('ground', 10, ({ cyl }) => {
      cyl(4.40, 4.30, 0.24, 16, 0, -0.12, 0, pal.ground, { aoBot: 0.28, aoTop: 1.0 });
      cyl(1.75, 1.82, 0.04, 16, 0, 0.01, 1.05, pal.groundAlt, { aoBot: 1.0, aoTop: 1.0 });
      cyl(1.10, 1.15, 0.05, 16, 0, 0.015, 1.05, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0, specMask: 0.2 });
    });

    addTagged('terrace', 14, ({ box }) => {
      box(3.6, 0.56, 2.7, 0, 0.28, -2.35, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0 });
      box(3.1, 0.04, 2.2, 0, 0.57, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
      for (let i = 0; i < 4; i++) {
        box(2.3, 0.14, 0.28, 0, 0.07 + i * 0.14, -0.12 - i * 0.25, pal.stone, { aoBot: 0.95, aoTop: 1.0 });
      }
    });

    (() => {
      const geo = new THREE.CircleGeometry(15.5, 64);
      geo.rotateX(-Math.PI / 2);
      const pAttr = geo.attributes.position;
      const nAttr = geo.attributes.normal;
      const nCount = pAttr.count;
      const col = [], ao = [], prx = [], sm = [], sp = [], em = [];
      const c = new THREE.Color(pal.water);
      for (let i = 0; i < nCount; i++) {
        const r = Math.hypot(pAttr.getX(i), pAttr.getZ(i));
        const nx = nAttr.getX(i), ny = nAttr.getY(i), nz = nAttr.getZ(i);
        col.push(c.r, c.g, c.b);
        ao.push(Math.min(1, Math.max(0, (r - 4.26) / 0.95)));
        prx.push(nx, ny, nz); sm.push(nx, ny, nz); sp.push(0); em.push(0);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
      geo.setAttribute('aProxyNormal', new THREE.Float32BufferAttribute(prx, 3));
      geo.setAttribute('aSmoothNormal', new THREE.Float32BufferAttribute(sm, 3));
      geo.setAttribute('aSpecMask', new THREE.Float32BufferAttribute(sp, 1));
      geo.setAttribute('aEmissive', new THREE.Float32BufferAttribute(em, 1));
      const m = new THREE.Mesh(geo, waterMat);
      m.position.y = -0.22;
      m.userData.objId = 18;
      m.userData.noShadow = true;
      m.userData.noOutline = true;
      root.add(m);
      slots.push({ mesh: m, role: 'water' });
    })();

    let id = 42;
    for (const sx of [-1.55, 1.55]) {
      addTagged('pillar', id++, ({ box }) => {
        box(0.88, 0.28, 0.88, sx, 0.70, -2.35, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0 });
        box(0.66, 2.02, 0.66, sx, 1.84, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
        box(0.86, 0.24, 0.86, sx, 2.94, -2.35, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
      });
    }

    addTagged('arch', id++, ({ box, cyl, octa }) => {
      box(4.2, 0.42, 0.70, 0, 3.26, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
      box(2.5, 0.26, 0.56, 0, 3.60, -2.35, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
      cyl(0.56, 0.56, 0.16, 18, 0, 4.24, -2.35, pal.stoneTrim, { rx: Math.PI / 2, aoBot: 1.0, aoTop: 1.0 });
      octa(0.24, 0.85, 1.15, 0.65, 0, 4.24, -2.35, pal.brazierCore0, { emissive: 1.0, specMask: 1.0 });
    });

    for (const [idx, lp] of LIGHT_POSITIONS.entries()) {
      const coreHex = idx === 0 ? pal.brazierCore0 : pal.brazierCore1;
      addTagged('brazierPedestal', 46 + idx, ({ cyl, box }) => {
        box(0.58, 0.18, 0.58, lp.x, 0.09, lp.z, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0 });
        cyl(0.20, 0.26, 0.62, 8, lp.x, 0.49, lp.z, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
        box(0.42, 0.12, 0.42, lp.x, 0.84, lp.z, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0, specMask: 0.5 });
      });
      const crystal = buildToonMesh(surfaceMat, null, 48 + idx, ({ octa }) => {
        octa(0.18, 0.85, 1.45, 0.85, 0, 0, 0, coreHex, { emissive: 1.0, specMask: 1.0 });
      }, false);
      crystal.position.set(lp.x, lp.y + 0.12, lp.z);
      root.add(crystal);
      slots.push({ mesh: crystal, role: 'brazierCrystal' });
      crystalMeshes.push({ mesh: crystal, baseY: lp.y + 0.12, phase: idx * Math.PI });
    }

    addTagged('parapet', id++, ({ box }) => {
      box(1.65, 0.42, 0.32, -2.68, 0.21, -1.45, pal.stoneTrim, { ry: 0.28, aoBot: 0.95, aoTop: 1.0 });
      box(1.55, 0.42, 0.32, 2.68, 0.21, -1.35, pal.stoneTrim, { ry: -0.26, aoBot: 0.95, aoTop: 1.0 });
    });

    addTagged('pier', id++, ({ box, cyl }) => {
      for (let i = 0; i < 6; i++) box(1.26, 0.08, 0.28, 0, 0.05, 4.22 + i * 0.32, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
      for (const px of [-0.52, 0.52]) {
        cyl(0.08, 0.09, 0.56, 8, px, -0.14, 4.48, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
        cyl(0.08, 0.09, 0.56, 8, px, -0.14, 5.78, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
      }
    });

    addTagged('rock', id++, ({ sphere }) => {
      sphere(0.38, 1.25, 0.74, 1.0, -1.78, 0.14, 2.60, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
      sphere(0.24, 1.0, 0.80, 0.92, -1.38, 0.10, 2.80, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
      sphere(0.34, 1.15, 0.72, 1.0, 1.82, 0.12, 2.82, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
    });

    const trees = [[-2.85, 0.25, 1.08], [2.90, 0.95, 1.12], [2.15, 1.85, 0.78]];
    for (const [tx, tz, sc] of trees) {
      addTagged('trunk', id++, ({ cyl }) => {
        cyl(0.11 * sc, 0.19 * sc, 1.48 * sc, 10, tx, 0.74 * sc, tz, pal.wood, { aoBot: 0.95, aoTop: 1.0 });
      });
      const pc = [tx, 1.72 * sc, tz];
      addTagged('canopy', id++, ({ sphere }) => {
        const pOpts = { proxyMode: 'sphere', proxyCenter: pc, proxyBlend: 0.76, aoBot: 1.0, aoTop: 1.0 };
        sphere(0.76 * sc, 1.25, 0.82, 1.18, tx, 1.70 * sc, tz, pal.foliage, pOpts);
        sphere(0.56 * sc, 1.18, 0.78, 1.12, tx + 0.34 * sc, 1.92 * sc, tz - 0.14 * sc, pal.foliageHi, pOpts);
        sphere(0.48 * sc, 1.12, 0.74, 1.08, tx - 0.32 * sc, 1.56 * sc, tz + 0.22 * sc, pal.foliage, pOpts);
      });
    }

    addTagged('pole', id++, ({ cyl }) => {
      cyl(0.04, 0.05, 2.55, 8, -2.58, 1.27, -1.55, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
    });
  }

  function buildS1(pal, key) {
    flagMesh.visible = false;

    if (key === 'orbitals') {
      const floorMat = stageMats.orbitalsFloor || surfaceMat;
      // Stepped sci-fi walkway slabs with UVs aligned cleanly to step edges
      addTagged('deckWalkway', 10, ({ box }) => {
        box(3.8, 0.28, 3.6, 0, -0.14, 2.0, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.9, 0.2, 3.8, 3.6, 2, 1], aoBot: 0.85, aoTop: 1.0 });
        box(3.5, 0.36, 2.3, 0, 0.0, -0.8, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.75, -1.95, 3.5, 2.3, 2, 0.75], aoBot: 0.85, aoTop: 1.0 });
        box(3.2, 0.44, 2.0, 0, 0.14, -2.7, '#ffffff', { uvMode: 'planarXZ', uvRect: [-1.6, -3.7, 3.2, 2.0, 2, 0.5], aoBot: 0.85, aoTop: 1.0 });
      }, floorMat);

      // Reactor gate archway at back + glowing amber brazier pillars & dark cavern ribs
      addTagged('reactorGate', 42, ({ box, cyl, octa }) => {
        for (const sx of [-1.35, 1.35]) {
          box(0.56, 2.2, 0.56, sx, 1.46, -2.95, '#b87654', { aoBot: 0.9, aoTop: 1.0 });
          box(0.72, 0.32, 0.72, sx, 0.52, -2.95, '#685e7c', { aoBot: 0.9, aoTop: 1.0 });
          box(0.24, 1.3, 0.16, sx, 1.45, -2.64, '#ff9852', { emissive: 1.0 });
        }
        box(3.4, 0.44, 0.68, 0, 2.66, -2.95, '#c98862', { aoBot: 1.0, aoTop: 1.0 });
        cyl(0.46, 0.46, 0.18, 16, 0, 3.04, -2.95, '#76698c', { rx: Math.PI / 2 });
        octa(0.20, 1.0, 1.0, 0.6, 0, 3.04, -2.95, '#ffab5e', { emissive: 1.0 });
      });

      // Low-detail terraced cavern ledges + faceted crimson energy crystal formations (shifted out so radial braziers clear cliff edge)
      addTagged('cliffWalls', 50, ({ box, octa }) => {
        for (const sx of [-1, 1]) {
          box(1.1, 1.35, 4.2, sx * 2.80, 0.55, -1.3, '#3a345c', { rz: sx * -0.22, ry: sx * 0.12 });
          box(0.85, 0.72, 2.6, sx * 2.50, 0.25, 1.7, '#2b2847', { rz: sx * -0.15 });
          octa(0.32, 0.9, 1.55, 0.85, sx * 2.35, 1.18, -0.6, '#ff4252', { emissive: 1.0, rz: sx * -0.25 });
          octa(0.22, 0.9, 1.3, 0.85, sx * 2.55, 0.82, 0.3, '#ff6870', { emissive: 1.0, rz: sx * -0.35 });
        }
      });
      return;
    }

    if (key === 'hades') {
      const floorMat = stageMats.hadesFloor || surfaceMat;
      // Dark Greek courtyard slabs with bold inked joints
      addTagged('hadesFloor', 10, ({ box }) => {
        box(7.4, 0.28, 5.4, 0, -0.14, 0.6, '#ffffff', { uvMode: 'planarXZ', uvScale: 0.36, aoBot: 0.75, aoTop: 1.0 });
        box(7.2, 0.36, 1.6, 0, 0.18, -2.7, '#ffffff', { uvMode: 'planarXZ', uvScale: 0.36, aoBot: 0.75, aoTop: 1.0 });
      }, floorMat);

      // Gold recessed weapon-pedestal squares along the back courtyard edge (echoing hades-test.png)
      addTagged('weaponTrim', 40, ({ box }) => {
        for (const px of [-2.15, -0.75, 0.75, 2.15]) {
          box(1.02, 0.05, 0.88, px, 0.02, -1.62, '#c97b2c', { aoBot: 1.0, aoTop: 1.0, specMask: 0.6 });
          box(0.82, 0.06, 0.68, px, 0.025, -1.62, '#592334', { aoBot: 1.0, aoTop: 1.0 });
        }
      });

      const stoneMat = stageMats.hadesStone || surfaceMat;
      // Low-detail broken Greek pillars + beams with Hades baked comic-ink texture + crimson frieze
      addTagged('greekRuins', 44, ({ cyl, box }) => {
        for (const px of [-2.95, 2.95]) {
          cyl(0.30, 0.34, 1.95, 10, px, 1.32, -2.85, '#c7b8d4', { aoBot: 0.85, aoTop: 1.0 });
          box(0.80, 0.22, 0.80, px, 0.45, -2.85, '#a896b8');
        }
        box(6.6, 0.24, 0.56, 0, 2.38, -2.85, '#a896b8');
        box(2.2, 0.38, 0.34, -2.5, 0.19, 2.9, '#a896b8', { ry: 0.2 });
        box(2.2, 0.38, 0.34, 2.5, 0.19, 2.9, '#a896b8', { ry: -0.2 });
      }, stoneMat);
      addTagged('greekFrieze', 45, ({ box }) => {
        box(6.2, 0.10, 0.58, 0, 2.22, -2.85, '#992234');
      });

      // Twin Hades braziers (warm amber left + bright green Tartarus flame right)
      for (const [idx, lp] of LIGHT_POSITIONS.entries()) {
        const coreHex = idx === 0 ? pal.brazierCore0 : pal.brazierCore1;
        addTagged('brazierPedestal', 46 + idx, ({ cyl, box }) => {
          box(0.58, 0.18, 0.58, lp.x, 0.09, lp.z, '#a896b8');
          cyl(0.20, 0.26, 0.62, 8, lp.x, 0.49, lp.z, '#c7b8d4');
        }, stoneMat);
        addTagged('brazierTrim', 48 + idx, ({ box }) => {
          box(0.44, 0.12, 0.44, lp.x, 0.84, lp.z, '#b88238', { specMask: 0.7 });
        });
        const crystal = buildToonMesh(surfaceMat, null, 48 + idx, ({ octa }) => {
          octa(0.22, 0.9, 1.55, 0.9, 0, 0, 0, coreHex, { emissive: 1.0, specMask: 1.0 });
        }, false);
        crystal.position.set(lp.x, lp.y + 0.14, lp.z);
        root.add(crystal);
        slots.push({ mesh: crystal, role: 'brazierCrystal' });
        crystalMeshes.push({ mesh: crystal, baseY: lp.y + 0.14, phase: idx * Math.PI });
      }
      return;
    }

    // frieren S1: soft grassy clearing mound + mossy low ruin + sunlit trees (no phantom brazier lights)
    const grassMat = stageMats.frierenFloor || surfaceMat;
    addTagged('frierenGrass', 10, ({ cyl }) => {
      cyl(4.5, 5.1, 0.22, 32, 0, -0.11, 0.2, '#ffffff', { uvMode: 'planarXZ', uvScale: 0.24, aoBot: 0.55, aoTop: 1.0 });
    }, grassMat);

    addTagged('mossRuin', 42, ({ box }) => {
      box(0.92, 0.64, 0.68, -2.55, 0.30, -1.65, '#8b8578', { ry: 0.24, aoBot: 0.8, aoTop: 1.0 });
      box(1.04, 0.14, 0.78, -2.55, 0.66, -1.65, '#a8a194', { ry: 0.24 });
    });

    for (const [idx, [tx, tz, sc]] of [[-2.65, -0.35, 1.15], [2.75, 0.65, 0.95]].entries()) {
      addTagged('trunk', 50 + idx * 2, ({ cyl }) => {
        cyl(0.16 * sc, 0.26 * sc, 2.1 * sc, 10, tx, 1.0 * sc, tz, pal.wood, { aoBot: 0.85, aoTop: 1.0 });
      });
      const pc = [tx, 2.35 * sc, tz];
      addTagged('canopy', 51 + idx * 2, ({ sphere }) => {
        const pOpts = { proxyMode: 'sphere', proxyCenter: pc, proxyBlend: 0.82, aoBot: 1.0, aoTop: 1.0 };
        sphere(0.88 * sc, 1.25, 0.85, 1.15, tx, 2.35 * sc, tz, pal.foliage, pOpts);
        sphere(0.62 * sc, 1.15, 0.80, 1.10, tx + 0.35 * sc, 2.55 * sc, tz - 0.12 * sc, pal.foliageHi, pOpts);
      });
    }
  }

  function populate() {
    clearSlots();
    const pal = PALETTES[currentPalette] || PALETTES.orbitals;
    if (currentStage === 's0') buildS0(pal);
    else buildS1(pal, currentPalette);

    const attr = flagMesh.geometry.attributes.color;
    fc.set(pal.vfxAccent);
    for (let i = 0; i < attr.count; i++) attr.setXYZ(i, fc.r, fc.g, fc.b);
    attr.needsUpdate = true;
  }

  populate();

  function setPalette(key) {
    currentPalette = key;
    populate();
  }

  function setStageMode(mode) {
    currentStage = mode === 's0' ? 's0' : 's1';
    populate();
  }

  function update(timeStepped) {
    if (flagMesh.visible) {
      const attr = flagMesh.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        const x = attr.getX(i);
        const wave = Math.sin(x * 5.5 - timeStepped * 4.4) * 0.09 * (x / 0.78);
        attr.setZ(i, wave);
      }
      attr.needsUpdate = true;
      flagMesh.geometry.computeVertexNormals();
    }
    for (const c of crystalMeshes) {
      c.mesh.position.y = c.baseY + Math.sin(timeStepped * 2.6 + c.phase) * 0.08;
      c.mesh.rotation.y = timeStepped * 1.1 + c.phase;
    }
  }

  return { setPalette, setStageMode, update };
}

// Optional 1-draw-call 60fps atmospheric dust/ember motes (OFF by default)
export function createAmbientParticles(scene) {
  const COUNT = 28;
  const geo = new THREE.OctahedronGeometry(0.028, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(PALETTES.orbitals.particleCol) } },
    vertexShader: `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      precision highp float;
      uniform vec3 uCol;
      void main() { gl_FragColor = vec4(uCol * 1.18, 1.0); }
    `,
    toneMapped: false
  });

  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.visible = false;
  mesh.userData.noOutline = true;
  mesh.userData.noShadow = true;
  scene.add(mesh);

  const seeds = Array.from({ length: COUNT }, (_, i) => ({
    ang: (i / COUNT) * Math.PI * 2 + (i % 5) * 0.37,
    rad: 0.75 + ((i * 29) % 34) * 0.11,
    speed: 0.24 + (i % 7) * 0.06,
    phase: (i * 0.618) % 1.0,
    spin: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 4) * 0.4)
  }));
  const dummy = new THREE.Object3D();

  return {
    setPalette(key) {
      const p = PALETTES[key] || PALETTES.orbitals;
      mat.uniforms.uCol.value.set(p.particleCol);
    },
    setVisible(v) { mesh.visible = v; },
    update(time60) {
      if (!mesh.visible) return;
      for (let i = 0; i < COUNT; i++) {
        const s = seeds[i];
        const cycle = (s.phase + time60 * s.speed * 0.28) % 1.0;
        const y = 0.25 + cycle * 3.1;
        const drift = Math.sin(time60 * 0.8 + s.ang * 2.0) * 0.22;
        const x = Math.cos(s.ang + time60 * 0.08) * s.rad + drift;
        const z = Math.sin(s.ang + time60 * 0.08) * s.rad;
        const scale = Math.sin(cycle * Math.PI) * 1.05;
        dummy.position.set(x, y, z);
        dummy.rotation.set(time60 * s.spin, time60 * s.spin * 0.7, 0);
        dummy.scale.setScalar(Math.max(0.01, scale));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}
