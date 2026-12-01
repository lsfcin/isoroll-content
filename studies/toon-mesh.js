// Study #2 mesh builder: merges primitives with proxy normals, welded smooth normals, UVs, spec and emissive masks.
import * as THREE from './vendor/index.js';

// Object-id registry for the ink edge pass (toon-glsl-gbuffer.js tiers: ids < 40 ground, 40-119 props, >= 120 actors).
// Stage ids are unique: explicit ones are reserved, allocObjId() hands out the next free one from AUTO_FROM, and a duplicate logs
// an error (the verifier fails on console errors). Actor ids (>= 120) are exempt: the v2 and GLB bodies share them, one visible.
const AUTO_FROM = 60, ACTOR_FROM = 120;
export const UNTAGGED_ID = 119;
const objIds = new Map([[UNTAGGED_ID, 'untagged']]);

export function reserveObjId(id, label = '') {
  if (id >= ACTOR_FROM) return id;
  if (objIds.has(id)) console.error(`objId ${id} is used by both "${objIds.get(id)}" and "${label}"`);
  objIds.set(id, label);
  return id;
}

export function allocObjId(label = '') {
  let id = AUTO_FROM;
  while (objIds.has(id)) id++;
  if (id >= UNTAGGED_ID) console.error(`objId range exhausted at "${label}"`);
  return reserveObjId(id, label);
}

export const releaseObjId = id => { if (id !== UNTAGGED_ID) objIds.delete(id); };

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

  // opts.slab 'floor' | 'block' records the footprint for the terrain queries (toon-terrain.js). Floors take opts.walk (edge inset,
  // {x0, x1, z0, z1} or false; default 0.2), blockers opts.margin (default 0.2). Unrotated shapes only.
  const slabs = [];
  const slab = (opts, shape, top) => {
    if (opts.slab) slabs.push({ kind: opts.slab, ...shape, top, walk: opts.walk ?? 0.2, margin: opts.margin ?? 0.2 });
  };

  function box(w, h, d, x, y, z, hex, opts = {}) {
    slab(opts, { cx: x, cz: z, hx: w / 2, hz: d / 2 }, y + h / 2);
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0);
    pushGeo(new THREE.BoxGeometry(w, h, d), hex, { ...opts, tr });
  }
  function cyl(rt, rb, h, seg, x, y, z, hex, opts = {}) {
    slab(opts, { cx: x, cz: z, r: opts.slab === 'floor' ? Math.min(rt, rb) : Math.max(rt, rb) }, y + h / 2);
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
  mesh.userData.slabs = slabs;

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

// Per-vertex attributes every Study #2 material expects on a hand-built (non-merged) geometry.
export function setToonAttributes(geo, col, ao, prx, sm, sp, em) {
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
  geo.setAttribute('aProxyNormal', new THREE.Float32BufferAttribute(prx, 3));
  geo.setAttribute('aSmoothNormal', new THREE.Float32BufferAttribute(sm, 3));
  geo.setAttribute('aSpecMask', new THREE.Float32BufferAttribute(sp, 1));
  geo.setAttribute('aEmissive', new THREE.Float32BufferAttribute(em, 1));
}
