// Study #2 16x16 ink-tile classification and 3x3 dilation pass, gated by ?inktile=1 and EXT_color_buffer_float.
import * as THREE from './vendor/index.js';
import { FULLSCREEN_VERT } from './toon-glsl-gbuffer.js';
import { INK_TILE_SIZE, INK_TILE_CLASSIFY_FRAG, INK_TILE_DILATE_FRAG } from './toon-glsl-ink-tiles.js';

export function parseInkTileEnabled() {
  return typeof location !== 'undefined' && new URLSearchParams(location.search).get('inktile') === '1';
}

function makeFloatTileTarget(tw, th) {
  return new THREE.WebGLRenderTarget(tw, th, {
    type: THREE.FloatType,
    format: THREE.RGBAFormat,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthBuffer: false,
    stencilBuffer: false
  });
}

function makeTilePass(quadGeo, uniforms, fragmentShader) {
  const scene = new THREE.Scene();
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FULLSCREEN_VERT,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false
  });
  scene.add(new THREE.Mesh(quadGeo, mat));
  return { scene, mat };
}

export function createInkTilesPass(quadGeo, compUniforms) {
  const enabled = parseInkTileEnabled();
  let unsupported = false;
  let extChecked = false;
  let fboChecked = false;
  let lastIw = 0;
  let lastIh = 0;
  let rawTarget = null;
  let dilatedTarget = null;

  const classifyUniforms = {
    tMask: { value: null },
    tDepth: { value: null },
    uInkSize: { value: new THREE.Vector2(1, 1) }
  };
  const dilateUniforms = {
    tTiles: { value: null },
    uTileSize: { value: new THREE.Vector2(1, 1) }
  };

  let classify = null;
  let dilate = null;

  function disposeTargets() {
    if (rawTarget) { rawTarget.dispose(); rawTarget = null; }
    if (dilatedTarget) { dilatedTarget.dispose(); dilatedTarget = null; }
  }

  function ensureResources(renderer, iw, ih) {
    if (!extChecked) {
      extChecked = true;
      const gl = renderer.getContext();
      if (!gl.getExtension('EXT_color_buffer_float')) {
        unsupported = true;
        return false;
      }
    }
    if (unsupported) return false;

    if (!classify) {
      classify = makeTilePass(quadGeo, classifyUniforms, INK_TILE_CLASSIFY_FRAG);
      dilate = makeTilePass(quadGeo, dilateUniforms, INK_TILE_DILATE_FRAG);
    }

    if (lastIw !== iw || lastIh !== ih) {
      lastIw = iw;
      lastIh = ih;
      const tw = Math.max(1, Math.ceil(iw / INK_TILE_SIZE));
      const th = Math.max(1, Math.ceil(ih / INK_TILE_SIZE));
      disposeTargets();
      rawTarget = makeFloatTileTarget(tw, th);
      dilatedTarget = makeFloatTileTarget(tw, th);
      fboChecked = false;
      classifyUniforms.uInkSize.value.set(iw, ih);
      dilateUniforms.uTileSize.value.set(tw, th);
      compUniforms.uTileGrid.value.set(tw, th);
      compUniforms.tInkTiles.value = dilatedTarget.texture;
    }
    return true;
  }

  function renderToCheckedTarget(renderer, target, scene, orthoCam) {
    renderer.setRenderTarget(target);
    if (!fboChecked) {
      const gl = renderer.getContext();
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        unsupported = true;
        disposeTargets();
        compUniforms.uInkTiles.value = 0.0;
        return false;
      }
    }
    renderer.render(scene, orthoCam);
    return true;
  }

  function render(rig, timed, outlineOn) {
    if (!enabled || !outlineOn || unsupported) {
      compUniforms.uInkTiles.value = 0.0;
      return false;
    }
    const { renderer, targets, orthoCam } = rig;
    if (!ensureResources(renderer, targets.iw, targets.ih)) {
      compUniforms.uInkTiles.value = 0.0;
      return false;
    }

    classifyUniforms.tMask.value = targets.edgeMask.texture;
    classifyUniforms.tDepth.value = targets.depth;
    dilateUniforms.tTiles.value = rawTarget.texture;

    let ok = true;
    timed('inktile', () => {
      ok = renderToCheckedTarget(renderer, rawTarget, classify.scene, orthoCam)
        && renderToCheckedTarget(renderer, dilatedTarget, dilate.scene, orthoCam);
      fboChecked = true;
    });
    compUniforms.uInkTiles.value = ok ? 1.0 : 0.0;
    return ok;
  }

  function dispose() {
    disposeTargets();
    if (classify) { classify.mat.dispose(); classify = null; }
    if (dilate) { dilate.mat.dispose(); dilate = null; }
  }

  return { enabled, render, dispose };
}
