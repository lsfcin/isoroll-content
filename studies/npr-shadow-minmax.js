// Dilated min/max depth pyramid for a sun shadow map (RG Float32 targets, NearestFilter, levels 1..L).
import * as THREE from './vendor/index.js';
import { FULLSCREEN_VERT } from './toon-glsl-gbuffer.js';
import { MINMAX_BASE_FRAG, MINMAX_REDUCE_FRAG, MINMAX_DILATE_FRAG } from './npr-shadow-minmax-glsl.js';

export const MAX_MINMAX_LEVEL = 5; // 2^5 = 32 >= uShRad max (24) + 1

export function neededMinMaxLevel(shEdge, shRad) {
  if (shEdge < -0.5) return 0;
  const r = (shEdge > 0.5 ? shRad : 1.15) + 1.0;
  return Math.min(MAX_MINMAX_LEVEL, Math.max(1, Math.ceil(Math.log2(r))));
}

function makeFloatRT(size) {
  return new THREE.WebGLRenderTarget(size, size, {
    format: THREE.RGFormat,
    type: THREE.FloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false
  });
}

function makePassMaterial(fragmentShader) {
  return new THREE.ShaderMaterial({
    uniforms: { tMap: { value: null }, uSrcSize: { value: new THREE.Vector2() } },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });
}

export function createMinMaxPyramid(renderer) {
  const supported = renderer.capabilities.isWebGL2 && renderer.extensions.has('EXT_color_buffer_float');
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const baseMat = makePassMaterial(MINMAX_BASE_FRAG);
  const reduceMat = makePassMaterial(MINMAX_REDUCE_FRAG);
  const dilateMat = makePassMaterial(MINMAX_DILATE_FRAG);
  const quad = new THREE.Mesh(quadGeo, baseMat);
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene().add(quad);

  let baseSize = 0;
  const reduced = []; // 1-indexed: reduced[k] has ceil(N / 2^k) texels
  const dilated = [];

  function clearTargets() {
    for (const rt of reduced) if (rt) rt.dispose();
    for (const rt of dilated) if (rt) rt.dispose();
    reduced.length = 0;
    dilated.length = 0;
  }

  function ensureLevel(n, level) {
    if (n !== baseSize) {
      clearTargets();
      baseSize = n;
    }
    let s = n;
    for (let k = 1; k <= level; k++) {
      s = Math.max(1, Math.ceil(s / 2));
      if (!reduced[k]) reduced[k] = makeFloatRT(s);
    }
    if (!dilated[level]) dilated[level] = makeFloatRT(s);
  }

  function runPass(mat, srcTex, srcSize, dstRT) {
    mat.uniforms.tMap.value = srcTex;
    mat.uniforms.uSrcSize.value.set(srcSize, srcSize);
    quad.material = mat;
    renderer.setRenderTarget(dstRT);
    renderer.render(quadScene, quadCam);
  }

  const pyramid = {
    supported,
    level: 0,
    build(srcRT, srcSize, level) {
      if (!supported || level < 1) return null;
      const L = Math.min(MAX_MINMAX_LEVEL, level);
      ensureLevel(srcSize, L);
      let prevTex = srcRT.texture;
      let prevSize = srcSize;
      for (let k = 1; k <= L; k++) {
        const dst = reduced[k];
        runPass(k === 1 ? baseMat : reduceMat, prevTex, prevSize, dst);
        prevTex = dst.texture;
        prevSize = dst.width;
      }
      const out = dilated[L];
      runPass(dilateMat, prevTex, prevSize, out);
      pyramid.level = L;
      return { texture: out.texture, size: out.width, level: L };
    },
    dispose() {
      clearTargets();
      quadGeo.dispose();
      baseMat.dispose();
      reduceMat.dispose();
      dilateMat.dispose();
    }
  };
  return pyramid;
}
