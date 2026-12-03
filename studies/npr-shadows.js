// Study shadow system: static scenery sun and brazier maps, per-frame actor sun and brazier maps, and the depth passes
import * as THREE from './vendor/index.js';
import { DEPTH_PACK_VERT, DEPTH_PACK_FRAG } from './toon-glsl-gbuffer.js';
import { createCutoutVariants } from './toon-cutout.js';
import { actorBounds, withDepthSwap, LAYER_ACTOR } from './npr-shadow-proxies.js';
import { createStaticCasters } from './npr-shadow-casters.js';
import { createMinMaxPyramid, neededMinMaxLevel } from './npr-shadow-minmax.js';

export const PT_SHADOW_SIZE = 512;
export const PT_LIGHT_RADIUS = 3.2; // brazier light reach (m): a caster farther than this shades nothing the light reaches
const EDGE_MODES = { off: -1, hard: 0, soft: 1 }; // shedge URL param -> uShEdge (off: no shadow, to measure their cost)
const DYN = { size: 1024, margin: 0.4, minSide: 3, quant: 0.5, near: 0.1, reach: 8 }; // reach: depth (m) kept behind the actors for their shadow to land
// Depth bias and receiver normal offset in metres per map; scenery never sits in an actor-only map, so it needs only an epsilon there (actors keep a bit for self-shadow).
// Static sun 0/0: the mid-surface maps hold depth inside each object, so the sun needs no bias (Lucas 2026-12-02, no acne on the 3 presets).
// The static brazier map still needs 1.5 cm: at 0 the floor shadows itself and the point light vanishes from it.
const BIAS_M = { staticSun: 0, staticNoff: 0, staticPt: 0.015, dynScenery: 0.008, dynActor: 0.02, ptDynScenery: 0.01, ptDynActor: 0.04 };
const sunSize = cssW => (cssW < 650 ? 1024 : 1536);

const ORIGIN_BOX = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); // stands in for the actors' bounds when there are none
const sunAxes = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const fitCorner = new THREE.Vector3();
const fitProjection = new THREE.Vector3();
const fitMin = new THREE.Vector3();
const fitMax = new THREE.Vector3();
const taggedActorRoots = new WeakSet();

function tagActorTree(root) {
  root.traverse(o => {
    if (o.layers.mask !== (1 << LAYER_ACTOR)) o.layers.set(LAYER_ACTOR);
  });
}

function tagAddedActor({ child }) {
  tagActorTree(child);
}

const makeRT = size => new THREE.WebGLRenderTarget(size, size, {
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
});

// Depth materials for one cull side: the plain one, plus one cut-out variant per alpha map so cut-out texels cast no shadow.
const depthMaterials = side => createCutoutVariants(map => new THREE.ShaderMaterial({
  uniforms: { tAlbedo: { value: map } }, defines: map ? { ALPHA_CUTOUT: 1 } : {},
  vertexShader: DEPTH_PACK_VERT, fragmentShader: DEPTH_PACK_FRAG, side, toneMapped: false
}));

function clearTo(renderer, rt) {
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
}

function drawTo(renderer, rt, scene, cam) {
  clearTo(renderer, rt);
  renderer.render(scene, cam);
}

// A square sun shadow map plus the uniform slots (texture, view-projection, texel, geometry) the beauty shader reads.
// geo = (depth range in m, 0, uv per metre, 0): uv per metre for an orthographic map.
function createMap(size, slots) {
  const map = {
    size, rt: makeRT(size),
    bind() { slots.tex.value = map.rt.texture; slots.texel.value.set(1 / map.size, 1 / map.size); },
    sync(cam) {
      slots.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      slots.geo.value.set(cam.far - cam.near, 0, 1 / (cam.right - cam.left), 0);
    },
    resize(n) { if (n !== map.size) { map.size = n; map.rt.dispose(); map.rt = makeRT(n); map.bind(); } }
  };
  map.bind();
  return map;
}

// Orthographic fit of cam to the world box in sunCam's light space: min side, 0.5 m side steps, centre snapped to the texel grid,
// near/far hugging the box along the light (plus DYN.reach behind it for the shadow to land).
function fitDynamicCamera(cam, sunCam, box, size) {
  const e = sunCam.matrixWorld.elements;
  sunAxes[0].set(e[0], e[1], e[2]);
  sunAxes[1].set(e[4], e[5], e[6]);
  sunAxes[2].set(e[8], e[9], e[10]);
  fitMin.setScalar(Infinity);
  fitMax.setScalar(-Infinity);
  for (let i = 0; i < 8; i++) {
    fitCorner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    fitProjection.set(fitCorner.dot(sunAxes[0]), fitCorner.dot(sunAxes[1]), fitCorner.dot(sunAxes[2]));
    fitMin.min(fitProjection);
    fitMax.max(fitProjection);
  }
  const extent = Math.max(fitMax.x - fitMin.x, fitMax.y - fitMin.y) + 2 * DYN.margin;
  const side = Math.max(DYN.minSide, Math.ceil(extent / DYN.quant) * DYN.quant);
  const texel = side / size;
  const cx = Math.round((fitMin.x + fitMax.x) / 2 / texel) * texel;
  const cy = Math.round((fitMin.y + fitMax.y) / 2 / texel) * texel;
  const depth = fitMax.z - fitMin.z + 2 * DYN.margin + DYN.reach;
  cam.left = -side / 2; cam.right = side / 2;
  cam.top = side / 2; cam.bottom = -side / 2;
  cam.near = DYN.near; cam.far = DYN.near + depth;
  cam.quaternion.copy(sunCam.quaternion);
  cam.position.set(0, 0, 0).addScaledVector(sunAxes[0], cx).addScaledVector(sunAxes[1], cy)
    .addScaledVector(sunAxes[2], fitMax.z + DYN.margin + DYN.near);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

// A world-unit depth bias as the normalised depth of an orthographic map (its depth is linear between near and far).
const orthoBias = (cam, metres) => metres / (cam.far - cam.near);

// ms for a perspective map: x = far * near / (far - near), normalised depth per metre is x / distance^2.
function setBrazierMapGeometry(ms, cam) {
  const span = cam.far - cam.near;
  ms.set(cam.far * cam.near / span, cam.far / span, 0, 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
}

function bindMm(mm, texSlot, infoSlot) {
  if (!mm) return;
  texSlot.value = mm.texture;
  const inv = 1 / mm.size;
  infoSlot.value.set(mm.level, inv, inv, mm.size);
}

export function createShadows(renderer) {
  const u = {
    tShadow: { value: null }, tDynShadow: { value: null },
    tShadowMm: { value: null }, tDynShadowMm: { value: null },
    uLightVP: { value: new THREE.Matrix4() }, uDynVP: { value: new THREE.Matrix4() },
    uSunTexel: { value: new THREE.Vector2() }, uDynTexel: { value: new THREE.Vector2() },
    uSunMap: { value: new THREE.Vector4() }, uDynMap: { value: new THREE.Vector4() }, uPtMap: { value: new THREE.Vector4() },
    uSunMm: { value: new THREE.Vector4() }, uDynMm: { value: new THREE.Vector4() },
    tPtDyn0: { value: null }, tPtDyn1: { value: null },
    uPtDynLive: { value: new THREE.Vector2() }, // per brazier: its actor map holds actors this frame
    uPtDyn: { value: 0 }, uShSelf: { value: 1 }, uShEdge: { value: 0 }, uShMm: { value: 0 },
    uSunBias: { value: 0 }, uDynBias: { value: new THREE.Vector2() }, // normalised depth bias: static sun map; actor sun map (scenery, actor)
    uPtDynBias: { value: new THREE.Vector2(BIAS_M.ptDynScenery, BIAS_M.ptDynActor) }, // metres, brazier actor maps (scenery, actor)
    uShNoff: { value: BIAS_M.staticNoff }, uPtBiasM: { value: BIAS_M.staticPt } // static maps: receiver normal offset in m; brazier depth bias in m
  };
  const sun = createMap(sunSize(960), { tex: u.tShadow, vp: u.uLightVP, texel: u.uSunTexel, geo: u.uSunMap });
  const dyn = createMap(DYN.size, { tex: u.tDynShadow, vp: u.uDynVP, texel: u.uDynTexel, geo: u.uDynMap });
  const dynCam = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 1, 30);
  const ptRTs = [0, 1].map(() => makeRT(PT_SHADOW_SIZE));
  const ptDynRTs = [0, 1].map(() => makeRT(PT_SHADOW_SIZE));
  u.tPtDyn0.value = ptDynRTs[0].texture;
  u.tPtDyn1.value = ptDynRTs[1].texture;
  const ptCams = [0, 1].map(() => new THREE.PerspectiveCamera(150, 1.0, 0.25, 7.2));
  setBrazierMapGeometry(u.uPtMap.value, ptCams[0]);
  const mats = depthMaterials(THREE.BackSide);
  const frontMats = depthMaterials(THREE.FrontSide);
  const box = new THREE.Box3();
  const ptDynFilled = [true, true]; // true until the map is known to be empty (a new target holds black, which reads as shadow)
  const casters = createStaticCasters(renderer, { back: mats, front: frontMats }, makeRT, (rt, scene, cam) => drawTo(renderer, rt, scene, cam));
  const sunMm = createMinMaxPyramid(renderer);
  const dynMm = createMinMaxPyramid(renderer);

  // Static scenery depth: the sun map (`withSun`) and the two brazier maps. A moving brazier light redraws only its own maps.
  function renderStatic(scene, sunCam, opts, withSun) {
    const jobs = withSun ? [[sun.rt, sunCam]] : [];
    if (opts.localLightsOn) for (let i = 0; i < 2; i++) jobs.push([ptRTs[i], ptCams[i]]);
    casters.draw(scene, jobs);
  }

  // Actors-only depth into the two brazier maps: same cameras as ptRTs (same view-projection), actor layer only.
  // A light with no actor in reach gets its map cleared once, then no draw at all.
  function drawActorsToPoints(scene, actorBox) {
    for (let i = 0; i < 2; i++) {
      const near = !actorBox.isEmpty() && actorBox.distanceToPoint(ptCams[i].position) < PT_LIGHT_RADIUS;
      if (near) {
        ptCams[i].layers.set(LAYER_ACTOR);
        drawTo(renderer, ptDynRTs[i], scene, ptCams[i]);
        ptCams[i].layers.set(0);
      } else if (ptDynFilled[i]) {
        clearTo(renderer, ptDynRTs[i]);
      }
      ptDynFilled[i] = near;
    }
  }

  function renderDynamic(scene, sunCam, roots, mat, opts) {
    box.makeEmpty();
    roots.forEach(r => actorBounds(r, box));
    fitDynamicCamera(dynCam, sunCam, box.isEmpty() ? ORIGIN_BOX : box, dyn.size);
    dyn.sync(dynCam);
    const sceneryBias = orthoBias(dynCam, BIAS_M.dynScenery);
    const actorBias = orthoBias(dynCam, BIAS_M.dynActor);
    u.uDynBias.value.set(sceneryBias, actorBias);
    dynCam.layers.set(LAYER_ACTOR);
    withDepthSwap(roots, mat, () => {
      drawTo(renderer, dyn.rt, scene, dynCam);
      if (opts.localLightsOn) drawActorsToPoints(scene, box);
    });
  }

  return {
    uniforms: u, ptRTs, ptDynRTs, ptCams, draws: 0,
    resize: cssW => {
      sun.resize(sunSize(cssW));
      if (u.uShMm.value > 0.5) {
        if (sunMm.level > 0) bindMm(sunMm.build(sun.rt, sun.size, sunMm.level), u.tShadowMm, u.uSunMm);
        if (dynMm.level > 0) bindMm(dynMm.build(dyn.rt, dyn.size, dynMm.level), u.tDynShadowMm, u.uDynMm);
      }
    },
    // One frame of shadow work. opts.shadowDirty gates the static pass, opts.lightsMoved only its brazier maps; actors are redrawn every frame.
    render(scene, sunCam, opts) {
      const roots = opts.actorRoots ?? [];
      const calls0 = renderer.info.render.calls;
      for (const root of roots) {
        if (taggedActorRoots.has(root)) continue;
        tagActorTree(root);
        // GLBs and replacement stress copies attach directly to these roots.
        root.addEventListener('childadded', tagAddedActor);
        taggedActorRoots.add(root);
      }
      for (const cam of [sunCam, ...ptCams]) cam.layers.set(0);
      u.uPtDyn.value = opts.localLightsOn ? 1 : 0;
      u.uShSelf.value = opts.selfsh === '0' ? 0 : 1;
      u.uShEdge.value = EDGE_MODES[opts.shedge] ?? 0;
      const shMm = sunMm.supported && (opts.shmm === '1' || opts.shmm === true);
      u.uShMm.value = shMm ? 1 : 0;
      const mmLevel = shMm && u.uShEdge.value > -0.5 ? neededMinMaxLevel(u.uShEdge.value, opts.shrad ?? 10) : 0;
      const withSun = opts.shadowDirty !== false;
      if (withSun || opts.lightsMoved) renderStatic(scene, sunCam, opts, withSun);
      if (mmLevel > 0 && (withSun || sunMm.level !== mmLevel)) {
        bindMm(sunMm.build(sun.rt, sun.size, mmLevel), u.tShadowMm, u.uSunMm);
      }
      sun.sync(sunCam);
      u.uSunBias.value = orthoBias(sunCam, BIAS_M.staticSun);
      renderDynamic(scene, sunCam, roots, mats, opts);
      if (mmLevel > 0) bindMm(dynMm.build(dyn.rt, dyn.size, mmLevel), u.tDynShadowMm, u.uDynMm);
      if (!opts.localLightsOn) u.uPtDynLive.value.set(0, 0);
      else u.uPtDynLive.value.set(Number(ptDynFilled[0]), Number(ptDynFilled[1]));
      this.draws = renderer.info.render.calls - calls0;
    },
    dispose() {
      sun.rt.dispose(); dyn.rt.dispose(); frontMats.dispose();
      for (const rt of [...ptRTs, ...ptDynRTs]) rt.dispose();
      mats.dispose(); casters.dispose();
      sunMm.dispose(); dynMm.dispose();
    }
  };
}
