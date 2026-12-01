// Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR.
import * as THREE from './vendor/three.module.min.js';

export const PALETTES = {
  sable: {
    id: 'sable',
    name: 'Sable · Deserto & Índigo',
    skyTop: '#7cc6c9',
    skyBot: '#f0dcb9',
    ground: '#df9a64',
    groundAlt: '#c97b49',
    stone: '#f2e4c9',
    stoneTrim: '#d8b78c',
    wood: '#8b4e38',
    foliage: '#628e7b',
    foliageHi: '#98baa0',
    water: '#3d999e',
    waterFoam: '#f5ebd6',
    litTint: '#fff5e0',
    midTint: '#d8a68a',
    shadowTint: '#4f4678',
    shadowDeep: '#352f59',
    ink: '#1d1626',
    vfxCore: '#fff6d1',
    vfxAccent: '#f06449'
  },
  moebius: {
    id: 'moebius',
    name: 'Moebius · Costa & Cobalto',
    skyTop: '#5b8ec9',
    skyBot: '#f3e5c8',
    ground: '#e8d7b2',
    groundAlt: '#d4bc8e',
    stone: '#f6efe0',
    stoneTrim: '#c9b498',
    wood: '#9e5c42',
    foliage: '#4f9c88',
    foliageHi: '#8ed1b6',
    water: '#2b88a8',
    waterFoam: '#faf4e6',
    litTint: '#fffbf0',
    midTint: '#b4c6dc',
    shadowTint: '#3e5c8c',
    shadowDeep: '#273c66',
    ink: '#192238',
    vfxCore: '#fff9dc',
    vfxAccent: '#e65c6c'
  },
  feather: {
    id: 'feather',
    name: 'Feather-3D · Jardim & Pedra',
    skyTop: '#9fc7bd',
    skyBot: '#f5ecd4',
    ground: '#88ab7e',
    groundAlt: '#719468',
    stone: '#efe6cf',
    stoneTrim: '#cfc09e',
    wood: '#9c7248',
    foliage: '#65966a',
    foliageHi: '#a9cc8e',
    water: '#4f9ba3',
    waterFoam: '#f7f2e1',
    litTint: '#fff9e6',
    midTint: '#b7c7b2',
    shadowTint: '#4b6c73',
    shadowDeep: '#324a52',
    ink: '#2d232a',
    vfxCore: '#fff7d4',
    vfxAccent: '#e88b42'
  }
};

const SUN_DEPTH_VERT = `
  varying float vDepth;
  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vDepth = clip.z * 0.5 + 0.5;
    gl_Position = clip;
  }
`;

const SUN_DEPTH_FRAG = `
  precision highp float;
  varying float vDepth;
  void main() {
    float v = clamp(vDepth, 0.0, 1.0) * 255.0;
    gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0);
  }
`;

const EDGE_VERT = `
  varying vec3 vViewNorm;
  void main() {
    vViewNorm = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const EDGE_FRAG = `
  precision highp float;
  uniform float uObjId;
  varying vec3 vViewNorm;
  void main() {
    gl_FragColor = vec4(normalize(vViewNorm) * 0.5 + 0.5, clamp(uObjId / 255.0, 0.0, 1.0));
  }
`;

const BEAUTY_VERT = `
  attribute vec3 color;
  attribute float aAo;
  uniform mat4 uLightVP;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vAo;
  varying vec4 vLightClip;
  void main() {
    vColor = color;
    vAo = aAo;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNorm = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vLightClip = uLightVP * vec4(wp.xyz + vWorldNorm * 0.075, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BEAUTY_FRAG = `
  precision highp float;
  uniform sampler2D tShadow;
  uniform vec2 uShadowTexel;
  uniform vec3 uSunDir;
  uniform vec3 uLitTint;
  uniform vec3 uMidTint;
  uniform vec3 uShadowTint;
  uniform vec3 uShadowDeep;
  uniform vec3 uWaterColor;
  uniform vec3 uWaterFoam;
  uniform vec3 uSkyBot;
  uniform float uBandMode;
  uniform float uHatchOn;
  uniform float uScreenW;
  uniform float uIsWater;
  uniform float uTime;
  varying vec3 vColor;
  varying vec3 vWorldPos;
  varying vec3 vWorldNorm;
  varying float vAo;
  varying vec4 vLightClip;

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float sampleBinaryShadow(vec4 clip) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    float bias = 0.0036;
    float lit = 0.0;
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(0.0, uShadowTexel.y)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(0.0, uShadowTexel.y)).rg));
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  float hatchPattern(vec3 wp, vec3 n) {
    vec3 an = abs(normalize(n));
    vec2 p = an.y > 0.55 ? wp.xz : (an.x > an.z ? wp.zy : wp.xy);
    float phase = (p.x * 1.15 + p.y * 0.85) * 4.2;
    float w = abs(fract(phase) - 0.5) * 2.0;
    float fw = max(fwidth(w) * 1.35, 0.06);
    return 1.0 - smoothstep(0.18 - fw, 0.18 + fw, w);
  }

  void main() {
    float sh = sampleBinaryShadow(vLightClip);
    if (uIsWater > 0.5) {
      vec3 baseW = mix(uWaterColor * uShadowTint * 1.45, uWaterColor * uLitTint, mix(0.40, 1.0, sh));
      float r = length(vWorldPos.xz);
      float wCell = floor(vWorldPos.z * 0.85);
      float wShift = fract(wCell * 0.37) * 3.0;
      float lineX = fract(vWorldPos.x * 0.32 + wShift + uTime * 0.04);
      float lineZ = abs(fract(vWorldPos.z * 0.85) - 0.5);
      float ripple = step(0.18, lineX) * step(lineX, 0.44) * (1.0 - smoothstep(0.025, 0.055, lineZ));
      float shore = 1.0 - smoothstep(0.06, 0.20, vAo);
      vec3 wc = mix(baseW, uWaterFoam, max(shore * 0.90, ripple * 0.36));
      float horizonFade = 1.0 - smoothstep(7.2, 14.5, r);
      gl_FragColor = vec4(wc, horizonFade);
      return;
    }

    vec3 n = normalize(vWorldNorm);
    float ndotl = dot(n, normalize(uSunDir));
    float L = min(ndotl, mix(-0.35, 1.0, sh));
    float fw = clamp(fwidth(L) * 1.35, 0.014, 0.055);
    vec3 col;
    float deepMask;

    if (uBandMode < 2.5) {
      float lit = smoothstep(0.06 - fw, 0.06 + fw, L);
      col = mix(vColor * uShadowTint, vColor * uLitTint, lit);
      deepMask = 1.0 - lit;
    } else {
      float b0 = smoothstep(-0.08 - fw, -0.08 + fw, L);
      float b1 = smoothstep(0.42 - fw, 0.42 + fw, L);
      vec3 shCol = vColor * uShadowTint;
      vec3 midCol = vColor * uMidTint;
      vec3 litCol = vColor * uLitTint;
      col = mix(shCol, mix(midCol, litCol, b1), b0);
      deepMask = 1.0 - b0;
    }

    // Contact / crevice AO as clean graphic step, never noisy grain
    float aoStep = mix(0.76, 1.0, smoothstep(0.28, 0.62, vAo));
    col *= aoStep;

    // Desktop-only pen hatching inside deep shadows
    float desktop = smoothstep(640.0, 740.0, uScreenW);
    float h = hatchPattern(vWorldPos, n);
    col = mix(col, col * (uShadowDeep / max(uShadowTint, vec3(0.08))), deepMask * h * uHatchOn * desktop * 0.42);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const COMP_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tEdge;
  uniform sampler2D tDepth;
  uniform vec2 uTexel;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyBot;
  uniform vec3 uInkColor;
  uniform float uLineScale;
  uniform float uPureBlack;
  uniform float uDpr;
  varying vec2 vUv;

  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }

  float tierFromId(float idNorm) {
    float id = idNorm * 255.0;
    if (id >= 0.5 && id < 39.5) return 0.0;
    if (id < 119.5) return 1.0;
    return 2.0;
  }

  float edgeAt(vec2 uv, vec2 s1, out float tier) {
    vec4 e00 = texture2D(tEdge, uv);
    vec4 e10 = texture2D(tEdge, uv + vec2(s1.x, 0.0));
    vec4 e01 = texture2D(tEdge, uv + vec2(0.0, s1.y));
    vec4 e11 = texture2D(tEdge, uv + s1);

    float d00 = texture2D(tDepth, uv).r;
    float d10 = texture2D(tDepth, uv + vec2(s1.x, 0.0)).r;
    float d01 = texture2D(tDepth, uv + vec2(0.0, s1.y)).r;
    float d11 = texture2D(tDepth, uv + s1).r;

    float idEdge = step(0.002, max(abs(e00.a - e11.a), abs(e01.a - e10.a)));
    float depthEdge = smoothstep(0.011, 0.024, max(abs(d00 - d11), abs(d01 - d10)));
    vec3 n00 = e00.rgb * 2.0 - 1.0, n10 = e10.rgb * 2.0 - 1.0;
    vec3 n01 = e01.rgb * 2.0 - 1.0, n11 = e11.rgb * 2.0 - 1.0;
    float normalEdge = smoothstep(0.46, 0.74, max(length(n00 - n11), length(n01 - n10)));

    float minD = d00;
    float fgId = e00.a;
    if (d10 < minD) { minD = d10; fgId = e10.a; }
    if (d01 < minD) { minD = d01; fgId = e01.a; }
    if (d11 < minD) { fgId = e11.a; }
    tier = tierFromId(fgId);

    if (tier < 0.5) return max(idEdge, depthEdge);
    return max(idEdge, max(depthEdge, normalEdge));
  }

  float sampleRing(vec2 uv, vec2 s1, float r, float centerTier) {
    float m = 0.0;
    for (int i = 0; i < 8; i++) {
      vec2 dir = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) :
                 i == 2 ? vec2(0.0, 1.0) : i == 3 ? vec2(0.0, -1.0) :
                 i == 4 ? vec2(0.7071, 0.7071) : i == 5 ? vec2(-0.7071, 0.7071) :
                 i == 6 ? vec2(0.7071, -0.7071) : vec2(-0.7071, -0.7071);
      float st;
      float e = edgeAt(uv + dir * (r * s1), s1, st);
      // Keep pure ground-to-ground creases thinner without clipping actor/arch contours
      float allow = (centerTier < 0.5 && st < 0.5) ? 0.55 : 1.0;
      m = max(m, e * allow);
    }
    return m;
  }

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.08, 0.92, vUv.y));
    vec3 base = b.rgb + sky * (1.0 - b.a);

    vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
    float tierC;
    float ink = edgeAt(vUv, s1, tierC);

    if (uLineScale <= 1.05) {
      ink *= clamp(uLineScale, 0.5, 1.0);
    } else {
      float rad = (uLineScale - 1.0) * 0.5 * (tierC < 0.5 ? 0.65 : 1.0);
      ink = max(ink, sampleRing(vUv, s1, rad, tierC));
      if (uLineScale > 1.85) {
        ink = max(ink, sampleRing(vUv, s1, rad * 0.5, tierC));
      }
    }

    ink = smoothstep(0.20, 0.55, ink);
    vec3 inkCol = mix(uInkColor, vec3(0.003, 0.002, 0.005), uPureBlack);
    vec3 outCol = mix(base, inkCol, ink * 0.98);
    gl_FragColor = vec4(toSRGB(outCol), 1.0);
  }
`;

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
    uHatchOn: { value: 1.0 },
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
    shared.uHatchOn.value = opts.hatch ? 1.0 : 0.0;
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
