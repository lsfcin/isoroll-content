// Study #2 custom 0-UV sanctuary stage (S0): terrace, pillars, arch, braziers, pier, trees and the water disc.
import * as THREE from './vendor/index.js';
import { LIGHT_POSITIONS, addWater } from './toon-terrain.js';
import { setToonAttributes, reserveObjId } from './toon-mesh.js';

function addWaterDisc(ctx, pal) {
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
  setToonAttributes(geo, col, ao, prx, sm, sp, em);
  const m = new THREE.Mesh(geo, ctx.waterMat);
  m.position.y = -0.22;
  m.userData.objId = reserveObjId(18, 'water');
  m.userData.noShadow = true;
  m.userData.noOutline = true;
  ctx.root.add(m);
  ctx.slots.push({ mesh: m, role: 'water' });
  addWater();
}

export function buildStageS0(ctx, pal) {
  const { addTagged } = ctx;
  addTagged('ground', 10, ({ cyl }) => {
    cyl(4.40, 4.30, 0.24, 16, 0, -0.12, 0, pal.ground, { aoBot: 0.28, aoTop: 1.0, slab: 'floor', walk: 0.38 });
    cyl(1.75, 1.82, 0.04, 16, 0, 0.01, 1.05, pal.groundAlt, { aoBot: 1.0, aoTop: 1.0 });
    cyl(1.10, 1.15, 0.05, 16, 0, 0.015, 1.05, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0, specMask: 0.2 });
  });

  addTagged('terrace', 14, ({ box }) => {
    box(3.6, 0.56, 2.7, 0, 0.28, -2.35, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0, slab: 'floor' });
    box(3.1, 0.04, 2.2, 0, 0.57, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
    for (let i = 0; i < 4; i++) {
      box(2.3, 0.14, 0.28, 0, 0.07 + i * 0.14, -0.12 - i * 0.25, pal.stone, { aoBot: 0.95, aoTop: 1.0, slab: 'floor' });
    }
  });

  addWaterDisc(ctx, pal);

  for (const sx of [-1.55, 1.55]) {
    addTagged('pillar', null, ({ box }) => {
      box(0.88, 0.28, 0.88, sx, 0.70, -2.35, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0, slab: 'block', margin: 0.21 });
      box(0.66, 2.02, 0.66, sx, 1.84, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
      box(0.86, 0.24, 0.86, sx, 2.94, -2.35, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
    });
  }

  addTagged('arch', null, ({ box, cyl, octa }) => {
    box(4.2, 0.42, 0.70, 0, 3.26, -2.35, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
    box(2.5, 0.26, 0.56, 0, 3.60, -2.35, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
    cyl(0.56, 0.56, 0.16, 18, 0, 4.24, -2.35, pal.stoneTrim, { rx: Math.PI / 2, aoBot: 1.0, aoTop: 1.0 });
    octa(0.24, 0.85, 1.15, 0.65, 0, 4.24, -2.35, pal.brazierCore0, { emissive: 1.0, specMask: 1.0 });
  });

  for (const [idx, lp] of LIGHT_POSITIONS.entries()) {
    const coreHex = idx === 0 ? pal.brazierCore0 : pal.brazierCore1;
    addTagged('brazierPedestal', 46 + idx, ({ cyl, box }) => {
      box(0.58, 0.18, 0.58, lp.x, 0.09, lp.z, pal.stoneTrim, { aoBot: 0.95, aoTop: 1.0, slab: 'block', margin: 0.23 });
      cyl(0.20, 0.26, 0.62, 8, lp.x, 0.49, lp.z, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
      box(0.42, 0.12, 0.42, lp.x, 0.84, lp.z, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0, specMask: 0.5 });
    });
    ctx.addBrazierCrystal(idx, lp, coreHex, [0.18, 0.85, 1.45, 0.85], 0.12);
  }

  addTagged('parapet', null, ({ box }) => {
    box(1.65, 0.42, 0.32, -2.68, 0.21, -1.45, pal.stoneTrim, { ry: 0.28, aoBot: 0.95, aoTop: 1.0 });
    box(1.55, 0.42, 0.32, 2.68, 0.21, -1.35, pal.stoneTrim, { ry: -0.26, aoBot: 0.95, aoTop: 1.0 });
  });

  addTagged('pier', null, ({ box, cyl }) => {
    for (let i = 0; i < 6; i++) box(1.26, 0.08, 0.28, 0, 0.05, 4.22 + i * 0.32, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
    for (const px of [-0.52, 0.52]) {
      cyl(0.08, 0.09, 0.56, 8, px, -0.14, 4.48, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
      cyl(0.08, 0.09, 0.56, 8, px, -0.14, 5.78, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
    }
  });

  addTagged('rock', null, ({ sphere }) => {
    sphere(0.38, 1.25, 0.74, 1.0, -1.78, 0.14, 2.60, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
    sphere(0.24, 1.0, 0.80, 0.92, -1.38, 0.10, 2.80, pal.stone, { aoBot: 1.0, aoTop: 1.0 });
    sphere(0.34, 1.15, 0.72, 1.0, 1.82, 0.12, 2.82, pal.stoneTrim, { aoBot: 1.0, aoTop: 1.0 });
  });

  const trees = [[-2.85, 0.25, 1.08], [2.90, 0.95, 1.12], [2.15, 1.85, 0.78]];
  for (const [tx, tz, sc] of trees) {
    addTagged('trunk', null, ({ cyl }) => {
      cyl(0.11 * sc, 0.19 * sc, 1.48 * sc, 10, tx, 0.74 * sc, tz, pal.wood, { aoBot: 0.95, aoTop: 1.0, slab: 'block', margin: 0.37 });
    });
    const pc = [tx, 1.72 * sc, tz];
    addTagged('canopy', null, ({ sphere }) => {
      const pOpts = { proxyMode: 'sphere', proxyCenter: pc, proxyBlend: 0.76, aoBot: 1.0, aoTop: 1.0 };
      sphere(0.76 * sc, 1.25, 0.82, 1.18, tx, 1.70 * sc, tz, pal.foliage, pOpts);
      sphere(0.56 * sc, 1.18, 0.78, 1.12, tx + 0.34 * sc, 1.92 * sc, tz - 0.14 * sc, pal.foliageHi, pOpts);
      sphere(0.48 * sc, 1.12, 0.74, 1.08, tx - 0.32 * sc, 1.56 * sc, tz + 0.22 * sc, pal.foliage, pOpts);
    });
  }

  addTagged('pole', null, ({ cyl }) => {
    cyl(0.04, 0.05, 2.55, 8, -2.58, 1.27, -1.55, pal.wood, { aoBot: 1.0, aoTop: 1.0 });
  });
}
