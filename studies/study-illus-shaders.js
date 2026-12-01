// Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR.
import * as THREE from './vendor/index.js';
import { PALETTES } from './study-illus-palettes.js';
import { BEAUTY_VERT, BEAUTY_FRAG } from './study-illus-glsl-beauty.js';
import { SUN_DEPTH_VERT, SUN_DEPTH_FRAG, EDGE_VERT, EDGE_FRAG, COMP_VERT, COMP_FRAG } from './study-illus-glsl-post.js';

export function createIllustrativePipeline(renderer) {
  const shadowRT = new THREE.WebGLRenderTarget(2048, 2048, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
  });
  const shared = {
    tShadow: { value: shadowRT.texture },
    uShadowTexel: { value: new THREE.Vector2(1.15 / 2048, 1.15 / 2048) },
    uLightVP: { value: new THREE.Matrix4() },
    uSunDir: { value: new THREE.Vector3(-0.52, 0.78, 0.35).normalize() },
    uLitTint: { value: new THREE.Color(PALETTES.sable.litTint) },
    uMidTint: { value: new THREE.Color(PALETTES.sable.midTint) },
    uShadowTint: { value: new THREE.Color(PALETTES.sable.shadowTint) },
    uShadowDeep: { value: new THREE.Color(PALETTES.sable.shadowDeep) },
    uWaterColor: { value: new THREE.Color(PALETTES.sable.water) },
    uWaterFoam: { value: new THREE.Color(PALETTES.sable.waterFoam) },
    uBandMode: { value: 2.0 },
    uLightSoft: { value: 0.0 },
    uBandSoft: { value: 0.22 },
    uShadowSoft: { value: 1.0 },
    uShadowRadius: { value: 16.0 },
    uHatchK: { value: 0.0 },
    uScreenW: { value: 1280.0 },
    uTime: { value: 0.0 }
  };

  const sunMat = new THREE.ShaderMaterial({
    vertexShader: SUN_DEPTH_VERT, fragmentShader: SUN_DEPTH_FRAG, side: THREE.FrontSide, toneMapped: false
  });
  const edgeMats = new Map();
  const getEdgeMat = objId => {
    let m = edgeMats.get(objId);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { uObjId: { value: objId } },
        vertexShader: EDGE_VERT, fragmentShader: EDGE_FRAG, side: THREE.DoubleSide, toneMapped: false
      });
      edgeMats.set(objId, m);
    }
    return m;
  };

  function createSurfaceMaterial(isWater = false) {
    return new THREE.ShaderMaterial({
      uniforms: { ...shared, uIsWater: { value: isWater ? 1.0 : 0.0 } },
      vertexShader: BEAUTY_VERT, fragmentShader: BEAUTY_FRAG,
      side: THREE.DoubleSide, transparent: isWater, depthWrite: !isWater, toneMapped: false
    });
  }

  function makeTargets(w, h) {
    const beauty = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true
    });
    const depth = new THREE.DepthTexture(w, h);
    depth.type = THREE.UnsignedIntType;
    depth.minFilter = THREE.NearestFilter;
    depth.magFilter = THREE.NearestFilter;
    const edge = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depth
    });
    return { beauty, edge, depth, w, h };
  }

  let targets = makeTargets(960, 600);
  const compUniforms = {
    tBeauty: { value: targets.beauty.texture },
    tEdge: { value: targets.edge.texture },
    tDepth: { value: targets.depth },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uSkyTop: { value: new THREE.Color(PALETTES.sable.skyTop) },
    uSkyBot: { value: new THREE.Color(PALETTES.sable.skyBot) },
    uInkColor: { value: new THREE.Color(PALETTES.sable.ink) },
    uLineScale: { value: 1.0 },
    uPureBlack: { value: 1.0 },
    uDpr: { value: 1.0 }
  };
  const postScene = new THREE.Scene();
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const compMat = new THREE.ShaderMaterial({
    uniforms: compUniforms, vertexShader: COMP_VERT, fragmentShader: COMP_FRAG,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat));

  function resize(cssW, cssH, dpr) {
    shared.uScreenW.value = cssW;
    compUniforms.uDpr.value = dpr;
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (targets.w !== pw || targets.h !== ph) {
      targets.beauty.dispose(); targets.edge.dispose();
      targets = makeTargets(pw, ph);
      compUniforms.tBeauty.value = targets.beauty.texture;
      compUniforms.tEdge.value = targets.edge.texture;
      compUniforms.tDepth.value = targets.depth;
      compUniforms.uTexel.value.set(1 / pw, 1 / ph);
    }
  }

  function applyPalette(key) {
    const p = PALETTES[key] || PALETTES.sable;
    shared.uLitTint.value.set(p.litTint);
    shared.uMidTint.value.set(p.midTint);
    shared.uShadowTint.value.set(p.shadowTint);
    shared.uShadowDeep.value.set(p.shadowDeep);
    shared.uWaterColor.value.set(p.water);
    shared.uWaterFoam.value.set(p.waterFoam);
    compUniforms.uSkyTop.value.set(p.skyTop);
    compUniforms.uSkyBot.value.set(p.skyBot);
    compUniforms.uInkColor.value.set(p.ink);
  }

  let lastSceneDraws = 0;
  function render(scene, camera, sunCam, opts) {
    shared.uBandMode.value = opts.bands;
    shared.uHatchK.value = opts.hatch ? opts.hatchK : 0.0;
    shared.uLightSoft.value = opts.lightSoft ? 1.0 : 0.0;
    shared.uBandSoft.value = opts.bandSoft;
    shared.uShadowSoft.value = opts.shadowSoft ? 1.0 : 0.0;
    shared.uShadowRadius.value = opts.shadowRadius;
    shared.uTime.value = opts.time;
    shared.uLightVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
    compUniforms.uLineScale.value = opts.lineScale;
    compUniforms.uPureBlack.value = opts.pureBlack ? 1.0 : 0.0;

    const hidden = [];
    const swapped = [];
    scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      if (o.userData.noShadow) { hidden.push(o); o.visible = false; }
      else { swapped.push([o, o.material]); o.material = sunMat; }
    });
    renderer.setRenderTarget(shadowRT);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear();
    renderer.render(scene, sunCam);
    for (const [o, m] of swapped) o.material = m;
    for (const o of hidden) o.visible = true;

    renderer.setRenderTarget(targets.beauty);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    lastSceneDraws = renderer.info.render.calls;

    const hiddenEdge = [];
    const swappedEdge = [];
    scene.traverse(o => {
      if (!o.isMesh || !o.visible) return;
      if (o.userData.noOutline) { hiddenEdge.push(o); o.visible = false; }
      else { swappedEdge.push([o, o.material]); o.material = getEdgeMat(o.userData.objId ?? 50); }
    });
    renderer.setRenderTarget(targets.edge);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    for (const [o, m] of swappedEdge) o.material = m;
    for (const o of hiddenEdge) o.visible = true;

    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(postScene, postCam);
    return lastSceneDraws;
  }

  function dispose() {
    shadowRT.dispose(); targets.beauty.dispose(); targets.edge.dispose();
    sunMat.dispose(); compMat.dispose();
    for (const m of edgeMats.values()) m.dispose();
  }

  return { createSurfaceMaterial, resize, applyPalette, render, dispose };
}
