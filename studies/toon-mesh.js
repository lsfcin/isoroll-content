// Study #2 stage mesh builder: merges primitives with normals, UVs, AO and emissive masks.
import * as THREE from './vendor/index.js';
import { transformedPoints } from './npr-mesh-points.js';

// Object-id registry for the ink edge pass (toon-glsl-gbuffer.js levels: ids < 40 ground, 40-119 props, >= 120 actors).
// Stage ids are unique: explicit ones are reserved, allocObjId() hands out the next free one from AUTO_FROM, and a duplicate logs
// an error (the verifier fails on console errors). GLB actors use their own IDs.
const AUTO_FROM = 60;
export const UNTAGGED_ID = 119;
const objIds = new Map([[UNTAGGED_ID, 'untagged']]);

export function reserveObjId(id, label = '') {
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

export function buildToonMesh(material, objId, buildFn, isShadowCaster = true) {
  const pos = [], nrm = [], uvs = [], col = [], ao = [], em = [];
  const c = new THREE.Color(), n = new THREE.Vector3();

  function pushGeo(geo, hex, opts = {}) {
    const {
      aoBot = 0.65, aoTop = 1.0, emissive = 0.0, tr = null,
      uvMode = 'mesh', uvScale = 1.0, uvRect = null
    } = opts;
    const { g, pts, count, minY, span, nMat } = transformedPoints(geo, tr);
    const nAttr = g.attributes.normal;
    const uvAttr = g.attributes.uv;
    c.set(hex);

    for (let i = 0; i < count; i++) {
      const px = pts[i * 3], py = pts[i * 3 + 1], pz = pts[i * 3 + 2];
      pos.push(px, py, pz);
      n.fromBufferAttribute(nAttr, i);
      if (nMat) n.applyMatrix3(nMat).normalize();
      nrm.push(n.x, n.y, n.z);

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
  function sphere(r, sx, sy, sz, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0, sx, sy, sz);
    pushGeo(new THREE.SphereGeometry(r, opts.segW || 16, opts.segH || 12), hex, { ...opts, tr });
  }
  function octa(r, sx, sy, sz, x, y, z, hex, opts = {}) {
    const tr = xform(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0, sx, sy, sz);
    pushGeo(new THREE.OctahedronGeometry(r, 0), hex, { ...opts, tr });
  }

  buildFn({ box, cyl, sphere, octa });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aAo', new THREE.Float32BufferAttribute(ao, 1));
  geo.setAttribute('aEmissive', new THREE.Float32BufferAttribute(em, 1));

  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.objId = objId;
  mesh.userData.noShadow = !isShadowCaster;
  mesh.userData.slabs = slabs;

  return mesh;
}
