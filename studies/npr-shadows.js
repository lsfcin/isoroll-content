// Study shadow system: static scenery sun and brazier maps, per-frame actor sun and brazier maps, and the depth passes
import * as THREE from './vendor/index.js';
import { DEPTH_PACK_VERT, DEPTH_PACK_FRAG } from './toon-glsl-gbuffer.js';
import { createCutoutVariants } from './toon-cutout.js';
import { actorBounds } from './npr-shadow-proxies.js';

export const PT_SHADOW_SIZE = 512;
export const PT_LIGHT_RADIUS = 3.2; // brazier light reach (m): a caster farther than this shades nothing the light reaches
const LAYER_ACTOR = 1;
const EDGE_MODES = { hard: 0, aa: 1, soft: 2 }; // shedge URL param -> uShEdge
const DYN = { size: 1024, margin: 0.4, minSide: 3, quant: 0.5, near: 0.1, reach: 8 }; // reach: depth (m) kept behind the actors for their shadow to land
// Depth bias in metres per map; scenery never sits in an actor-only map, so it needs only an epsilon there (actors keep a bit for self-shadow).
const BIAS_M = { sun: 0.064, dynScenery: 0.008, dynActor: 0.02, ptDynScenery: 0.01, ptDynActor: 0.04 };
const sunSize = cssW => (cssW < 650 ? 1024 : 1536);

const ORIGIN_BOX = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); // stands in for the actors' bounds when there are none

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

// A square sun shadow map plus the uniform slots (texture, view-projection, texel) the beauty shader reads.
function createMap(size, slots) {
  const map = {
    size, rt: makeRT(size),
    bind() { slots.tex.value = map.rt.texture; slots.texel.value.set(1 / map.size, 1 / map.size); },
    sync(cam) {
      slots.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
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
  const axes = [new THREE.Vector3(e[0], e[1], e[2]), new THREE.Vector3(e[4], e[5], e[6]), new THREE.Vector3(e[8], e[9], e[10])];
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], p = new THREE.Vector3();
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
    axes.forEach((a, k) => { const d = p.dot(a); lo[k] = Math.min(lo[k], d); hi[k] = Math.max(hi[k], d); });
  }
  const extent = Math.max(hi[0] - lo[0], hi[1] - lo[1]) + 2 * DYN.margin;
  const side = Math.max(DYN.minSide, Math.ceil(extent / DYN.quant) * DYN.quant);
  const texel = side / size;
  const cx = Math.round((lo[0] + hi[0]) / 2 / texel) * texel, cy = Math.round((lo[1] + hi[1]) / 2 / texel) * texel;
  const depth = hi[2] - lo[2] + 2 * DYN.margin + DYN.reach;
  Object.assign(cam, { left: -side / 2, right: side / 2, top: side / 2, bottom: -side / 2, near: DYN.near, far: DYN.near + depth });
  cam.quaternion.copy(sunCam.quaternion);
  cam.position.set(0, 0, 0).addScaledVector(axes[0], cx).addScaledVector(axes[1], cy)
    .addScaledVector(axes[2], hi[2] + DYN.margin + DYN.near);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

// A world-unit depth bias as the normalised depth of an orthographic map (its depth is linear between near and far).
const orthoBias = (cam, metres) => metres / (cam.far - cam.near);

// Swaps the depth material (mats.forMesh) onto casters under swapRoots, runs draw(), then restores everything.
function withDepthSwap(swapRoots, mats, draw) {
  const hidden = [], swapped = [];
  for (const root of swapRoots) root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o.userData.noShadow || o.userData.isHull) { hidden.push(o); o.visible = false; return; }
    swapped.push([o, o.material]);
    o.material = mats.forMesh(o);
  });
  draw();
  for (const [o, m] of swapped) o.material = m;
  for (const o of hidden) o.visible = true;
}

export function createShadows(renderer) {
  const u = {
    tShadow: { value: null }, tDynShadow: { value: null },
    uLightVP: { value: new THREE.Matrix4() }, uDynVP: { value: new THREE.Matrix4() },
    uSunTexel: { value: new THREE.Vector2() }, uDynTexel: { value: new THREE.Vector2() },
    tPtDyn0: { value: null }, tPtDyn1: { value: null },
    uPtDyn: { value: 0 }, uShSelf: { value: 1 }, uShEdge: { value: 0 },
    uSunBias: { value: 0 }, uDynBias: { value: new THREE.Vector2() }, // normalised depth bias: static sun map; actor sun map (scenery, actor)
    uPtDynBias: { value: new THREE.Vector2(BIAS_M.ptDynScenery, BIAS_M.ptDynActor) }, // metres, brazier actor maps (scenery, actor)
    uPtDepthK: { value: 0 } // far * near / (far - near) of the brazier cameras: normalised depth per metre is K / distance^2
  };
  const sun = createMap(sunSize(960), { tex: u.tShadow, vp: u.uLightVP, texel: u.uSunTexel });
  const dyn = createMap(DYN.size, { tex: u.tDynShadow, vp: u.uDynVP, texel: u.uDynTexel });
  const dynCam = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 1, 30);
  const ptRTs = [0, 1].map(() => makeRT(PT_SHADOW_SIZE));
  const ptDynRTs = [0, 1].map(() => makeRT(PT_SHADOW_SIZE));
  u.tPtDyn0.value = ptDynRTs[0].texture;
  u.tPtDyn1.value = ptDynRTs[1].texture;
  const ptCams = [0, 1].map(() => new THREE.PerspectiveCamera(150, 1.0, 0.25, 7.2));
  u.uPtDepthK.value = ptCams[0].far * ptCams[0].near / (ptCams[0].far - ptCams[0].near);
  const mats = depthMaterials(THREE.BackSide);
  const box = new THREE.Box3();
  const ptDynFilled = [true, true]; // true until the map is known to be empty (a new target holds black, which reads as shadow)

  function renderStatic(scene, sunCam, opts, mat) {
    withDepthSwap([scene], mat, () => {
      drawTo(renderer, sun.rt, scene, sunCam);
      if (!opts.localLightsOn) return;
      for (let i = 0; i < 2; i++) drawTo(renderer, ptRTs[i], scene, ptCams[i]);
    });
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
    resize: cssW => sun.resize(sunSize(cssW)),
    // One frame of shadow work. opts.shadowDirty gates the static pass; actors are redrawn every frame.
    render(scene, sunCam, opts) {
      const roots = opts.actorRoots ?? [];
      const calls0 = renderer.info.render.calls;
      for (const r of roots) r.traverse(o => o.layers.set(LAYER_ACTOR));
      for (const cam of [sunCam, ...ptCams]) cam.layers.set(0);
      u.uPtDyn.value = opts.localLightsOn ? 1 : 0;
      u.uShSelf.value = opts.selfsh === '0' ? 0 : 1;
      u.uShEdge.value = EDGE_MODES[opts.shedge] ?? 0;
      if (opts.shadowDirty !== false) renderStatic(scene, sunCam, opts, mats);
      sun.sync(sunCam);
      u.uSunBias.value = orthoBias(sunCam, BIAS_M.sun);
      renderDynamic(scene, sunCam, roots, mats, opts);
      this.draws = renderer.info.render.calls - calls0;
    },
    dispose() {
      sun.rt.dispose(); dyn.rt.dispose();
      for (const rt of [...ptRTs, ...ptDynRTs]) rt.dispose();
      mats.dispose();
    }
  };
}
