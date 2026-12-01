// Study shadow system: static scenery sun and brazier maps, per-frame actor sun and brazier maps, and the depth passes
import * as THREE from './vendor/index.js';
import { DEPTH_PACK_VERT, DEPTH_PACK_FRAG } from './toon-glsl-gbuffer.js';
import { createCutoutVariants } from './toon-cutout.js';
import { actorBounds, withDepthSwap, LAYER_ACTOR } from './npr-shadow-proxies.js';
import { parseActorShadow } from './npr-actor-shadow.js';
import { createGroundShadow, GROUND_SIZE } from './npr-ground-shadow.js';

export const PT_SHADOW_SIZE = 512;
export const PT_LIGHT_RADIUS = 3.2; // brazier light reach (m): a caster farther than this shades nothing the light reaches
const EDGE_MODES = { hard: 0, aa: 1, soft: 2, ch: 3, pcss: 4 }; // shedge URL param -> uShEdge
export const SH_FLOOR_DEFAULT = 0.2; // shfloor: faintest brazier shadow opacity once faded (never 0: a shadow never vanishes)
export const SH_FADE_K_DEFAULT = 0.35; // shfadek: opacity lost per e-fold of the blocker-receiver gap (a 1 m gap is about half opacity)
export const SUN_FLOOR_DEFAULT = 0.4; // sunfloor: faintest sun shadow opacity once faded; sun gaps are metres (a 3 m pillar's tip is ~4 m along the light), so the floor sits higher and the rate lower than the braziers'
export const SUN_FADE_K_DEFAULT = 0.2; // sunfadek: a 1 m gap is ~0.68 opacity, 3 m (a tree crown) ~0.5, the floor is reached at ~5 m, the tip of a 3 m pillar's shadow
export const SH_SIZE_DEFAULT = 0.8; // light size in m (shsize), picked by eye: a boot stays crisp, a head shadow is 2-3x softer than soft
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

// A square sun shadow map plus the uniform slots (texture, view-projection, texel, geometry) the beauty shader reads.
// geo = (depth range in m, 0, uv per metre, 0): how PCSS_CHAIN turns depth and distance into metres for an orthographic map.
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

// ms for a perspective map (PCSS_CHAIN): metres = x / (y - depth), a metre spans 1 / (w * distance) of uv; x is also the normalised depth per metre x / distance^2.
function setBrazierMapGeometry(ms, cam) {
  const span = cam.far - cam.near;
  ms.set(cam.far * cam.near / span, cam.far / span, 0, 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)));
}

export function createShadows(renderer) {
  const u = {
    tShadow: { value: null }, tDynShadow: { value: null },
    uLightVP: { value: new THREE.Matrix4() }, uDynVP: { value: new THREE.Matrix4() },
    uSunTexel: { value: new THREE.Vector2() }, uDynTexel: { value: new THREE.Vector2() },
    uSunMap: { value: new THREE.Vector4() }, uDynMap: { value: new THREE.Vector4() }, uPtMap: { value: new THREE.Vector4() },
    uShSize: { value: SH_SIZE_DEFAULT }, tGround: { value: null }, uGroundOn: { value: 0 },
    tPtDyn0: { value: null }, tPtDyn1: { value: null },
    uPtDyn: { value: 0 }, uShSelf: { value: 1 }, uShEdge: { value: 0 },
    uShFade: { value: new THREE.Vector3(0, SH_FLOOR_DEFAULT, SH_FADE_K_DEFAULT) }, uSunFade: { value: new THREE.Vector3(0, SUN_FLOOR_DEFAULT, SUN_FADE_K_DEFAULT) }, // shadow fades (on, floor, k): braziers, sun
    uSunBias: { value: 0 }, uDynBias: { value: new THREE.Vector2() }, // normalised depth bias: static sun map; actor sun map (scenery, actor)
    uPtDynBias: { value: new THREE.Vector2(BIAS_M.ptDynScenery, BIAS_M.ptDynActor) } // metres, brazier actor maps (scenery, actor)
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
  const groundMats = depthMaterials(THREE.FrontSide); // the ground bake sees the surfaces seen from above
  const ground = createGroundShadow(renderer, u, makeRT(GROUND_SIZE));
  const box = new THREE.Box3();
  const ptDynFilled = [true, true]; // true until the map is known to be empty (a new target holds black, which reads as shadow)
  const projectedActors = parseActorShadow(location.search).proj; // actsh=proj: the actors' ground shadows are drawn flat by npr-actor-shadow.js, the actor maps stay all lit
  let actorMapsLit = false;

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

  // actsh=proj: no actor depth pass at all; the three actor maps are cleared to "all lit" once, so the shader reads no actor shadow.
  function clearActorMapsOnce() {
    if (actorMapsLit) return;
    for (const rt of [dyn.rt, ...ptDynRTs]) clearTo(renderer, rt);
    actorMapsLit = true;
  }

  function renderDynamic(scene, sunCam, roots, mat, opts) {
    if (projectedActors) return clearActorMapsOnce();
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
      u.uShSize.value = opts.shsize ?? SH_SIZE_DEFAULT;
      u.uShFade.value.set(opts.shfade === '1' ? 1 : 0, opts.shfloor ?? SH_FLOOR_DEFAULT, opts.shfadek ?? SH_FADE_K_DEFAULT);
      u.uSunFade.value.set(opts.sunfade === '1' ? 1 : 0, opts.sunfloor ?? SUN_FLOOR_DEFAULT, opts.sunfadek ?? SUN_FADE_K_DEFAULT);
      if (opts.shadowDirty !== false) renderStatic(scene, sunCam, opts, mats);
      sun.sync(sunCam);
      u.uSunBias.value = orthoBias(sunCam, BIAS_M.sun);
      const drawTop = (cam, rt) => withDepthSwap([scene], groundMats, () => drawTo(renderer, rt, scene, cam));
      u.uGroundOn.value = ground.update(opts.shedge === 'ch', opts.shadowDirty !== false, drawTop);
      renderDynamic(scene, sunCam, roots, mats, opts);
      this.draws = renderer.info.render.calls - calls0;
    },
    dispose() {
      sun.rt.dispose(); dyn.rt.dispose(); ground.dispose(); groundMats.dispose();
      for (const rt of [...ptRTs, ...ptDynRTs]) rt.dispose();
      mats.dispose();
    }
  };
}
