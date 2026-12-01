// Study shadow system: static scenery sun map, fitted texel-snapped dynamic actor map, proxies and the shadow depth passes.
import * as THREE from './vendor/index.js';
import { DEPTH_PACK_VERT, DEPTH_PACK_FRAG } from './toon-glsl-gbuffer.js';
import { createCutoutVariants } from './toon-cutout.js';
import { LAYER_PROXY, actorBounds, ensureCapsules, createBlobs } from './npr-shadow-proxies.js';

export const PT_SHADOW_SIZE = 512;
const LAYER_ACTOR = 1;
const DYN = { size: 1024, margin: 0.4, minSide: 3, quant: 0.5 };
const sunSize = cssW => (cssW < 650 ? 1024 : 1536);

const makeRT = size => new THREE.WebGLRenderTarget(size, size, {
  minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
});

// Depth materials for one cull side: the plain one, plus one cut-out variant per alpha map so cut-out texels cast no shadow.
const depthMaterials = side => createCutoutVariants(map => new THREE.ShaderMaterial({
  uniforms: { tAlbedo: { value: map } }, defines: map ? { ALPHA_CUTOUT: 1 } : {},
  vertexShader: DEPTH_PACK_VERT, fragmentShader: DEPTH_PACK_FRAG, side, toneMapped: false
}));

function drawTo(renderer, rt, scene, cam) {
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0xffffff, 1);
  renderer.clear();
  renderer.render(scene, cam);
}

// A square sun shadow map plus the uniform slots (texture, view-projection, texel, world texel size) the beauty shader reads.
function createMap(size, slots) {
  const map = {
    size, rt: makeRT(size),
    bind() { slots.tex.value = map.rt.texture; slots.texel.value.set(1 / map.size, 1 / map.size); },
    sync(cam) {
      slots.vp.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      slots.world.value = (cam.right - cam.left) / map.size;
    },
    resize(n) { if (n !== map.size) { map.size = n; map.rt.dispose(); map.rt = makeRT(n); map.bind(); } }
  };
  map.bind();
  return map;
}

// Orthographic fit of cam to the world box in sunCam's light space: min side, 0.5 m side steps, centre snapped to the texel grid.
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
  Object.assign(cam, { left: -side / 2, right: side / 2, top: side / 2, bottom: -side / 2, near: sunCam.near, far: sunCam.far });
  cam.quaternion.copy(sunCam.quaternion);
  cam.position.set(0, 0, 0).addScaledVector(axes[0], cx).addScaledVector(axes[1], cy)
    .addScaledVector(axes[2], (lo[2] + hi[2]) / 2 + (sunCam.near + sunCam.far) / 2);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
}

// Swaps depth material (mats.forMesh) and optionally geometry onto casters under swapRoots, runs draw(), then restores everything.
function withDepthSwap(swapRoots, mats, geoFor, draw) {
  const hidden = [], swapped = [];
  for (const root of swapRoots) root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (!o.userData.isShadowProxy && (o.userData.noShadow || o.userData.isHull)) { hidden.push(o); o.visible = false; return; }
    swapped.push([o, o.material, o.geometry]);
    o.material = mats.forMesh(o);
    const g = !o.userData.isShadowProxy && geoFor?.(o);
    if (g) o.geometry = g;
  });
  draw();
  for (const [o, m, g] of swapped) { o.material = m; o.geometry = g; }
  for (const o of hidden) o.visible = true;
}

export function createShadows(renderer) {
  const u = {
    tShadow: { value: null }, tDynShadow: { value: null },
    uLightVP: { value: new THREE.Matrix4() }, uDynVP: { value: new THREE.Matrix4() },
    uSunTexel: { value: new THREE.Vector2() }, uDynTexel: { value: new THREE.Vector2() },
    uSunTexelWorld: { value: 0 }, uDynTexelWorld: { value: 0 },
    uShDyn: { value: 0 }, uShSelf: { value: 1 }, uShPcf: { value: 0 }, uShBias: { value: 0 },
    uShK: { value: new THREE.Vector3(0.002, 0.0008, 0.008) }
  };
  const sun = createMap(sunSize(960), { tex: u.tShadow, vp: u.uLightVP, texel: u.uSunTexel, world: u.uSunTexelWorld });
  const dyn = createMap(DYN.size, { tex: u.tDynShadow, vp: u.uDynVP, texel: u.uDynTexel, world: u.uDynTexelWorld });
  const dynCam = new THREE.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 1, 30);
  const ptRTs = [0, 1].map(() => makeRT(PT_SHADOW_SIZE));
  const ptCams = [0, 1].map(() => new THREE.PerspectiveCamera(150, 1.0, 0.25, 7.2));
  const mats = { back: depthMaterials(THREE.BackSide), front: depthMaterials(THREE.FrontSide) };
  const box = new THREE.Box3();
  let blobs = null, lastKey = '';

  function renderStatic(scene, sunCam, opts, mat) {
    withDepthSwap([scene], mat, null, () => {
      drawTo(renderer, sun.rt, scene, sunCam);
      if (!opts.localLightsOn) return;
      for (let i = 0; i < 2; i++) drawTo(renderer, ptRTs[i], scene, ptCams[i]);
    });
  }

  function renderDynamic(scene, sunCam, roots, proxy, mat) {
    box.makeEmpty();
    roots.forEach(r => actorBounds(r, box));
    if (box.isEmpty()) box.setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3());
    fitDynamicCamera(dynCam, sunCam, box, dyn.size);
    dyn.sync(dynCam);
    dynCam.layers.set(proxy === 'capsules' ? LAYER_PROXY : LAYER_ACTOR);
    if (proxy === 'capsules') ensureCapsules(roots);
    withDepthSwap(roots, mat, null, () => drawTo(renderer, dyn.rt, scene, dynCam));
  }

  return {
    uniforms: u, ptRTs, ptCams, draws: 0,
    resize: cssW => sun.resize(sunSize(cssW)),
    // One frame of shadow work. opts.shadowDirty gates the static pass (legacy: everything, actors included).
    render(scene, sunCam, opts, shadowTint) {
      const split = opts.shmode === 'split', slope = opts.shbias === 'slope';
      const proxy = split ? opts.shproxy : 'full';
      const roots = opts.actorRoots ?? [];
      const calls0 = renderer.info.render.calls;
      for (const r of roots) r.traverse(o => { if (!o.userData.isShadowProxy) o.layers.set(LAYER_ACTOR); });
      for (const cam of [sunCam, ...ptCams]) { cam.layers.set(0); if (!split) cam.layers.enable(LAYER_ACTOR); }
      u.uShDyn.value = split && proxy !== 'blob' ? 1 : 0;
      u.uShSelf.value = opts.selfsh === '0' ? 0 : 1;
      u.uShPcf.value = opts.pcf === 'rot4' ? 1 : 0;
      u.uShBias.value = slope ? 1 : 0;
      const mat = slope ? mats.front : mats.back;
      const key = `${split}${slope}`;
      if (opts.shadowDirty !== false || key !== lastKey) { lastKey = key; renderStatic(scene, sunCam, opts, mat); }
      sun.sync(sunCam);
      if (split && proxy !== 'blob') renderDynamic(scene, sunCam, roots, proxy, mat);
      if (split && proxy === 'blob') blobs ??= createBlobs(scene, shadowTint);
      blobs?.update(roots, opts.groundAt ?? (() => 0), split && proxy === 'blob');
      this.draws = renderer.info.render.calls - calls0;
    },
    dispose() {
      sun.rt.dispose(); dyn.rt.dispose(); ptRTs.forEach(rt => rt.dispose());
      mats.back.dispose(); mats.front.dispose(); blobs?.dispose();
    }
  };
}
