// Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, MSAA+FXAA, continuous thin hierarchical outlines.
import * as THREE from './vendor/three.module.min.js';

export const PALETTES = {
  orbitals: {
    id: 'orbitals',
    name: 'Orbitals · Retro Anime',
    refImg: 'lab-refs-media/orbitals-test.jpg',
    skyTop: '#1c2b59',
    skyBot: '#8b6e94',
    ground: '#7e8aa6',
    groundAlt: '#66718c',
    stone: '#c9b3a3',
    stoneTrim: '#9e857a',
    wood: '#6b474d',
    foliage: '#2f7a78',
    foliageHi: '#57b5a3',
    water: '#244b7a',
    waterFoam: '#c7ecff',
    litTint: '#ffe8d4',
    midTint: '#a6aad6',
    shadowTint: '#50588c',
    bounceTint: '#4d6f94',
    termColor: '#ff704d',
    rimColor: '#a8f4ff',
    rimThresh: 0.74,
    specColor: '#fffbe6',
    ink: '#19142b',
    brazierCore0: '#ff8e47',
    brazierCore1: '#ff5268',
    brazierLight0: '#ff9d5c',
    brazierLight1: '#ff637d',
    ptLightStrength: 0.52,
    particleCol: '#ffe6a3',
    vfxCore: '#ffffff',
    vfxAccent: '#ff5247',
    defaultBands: 2,
    defaultWorldOutline: 0.90,
    defaultLineScale: 1.0,
    defaultTintStrength: 0.35
  },
  hades: {
    id: 'hades',
    name: 'Hades · Tártaro & Brasas',
    refImg: 'lab-refs-media/hades-test.png',
    skyTop: '#050308',
    skyBot: '#0b0614',
    ground: '#4a3d52',
    groundAlt: '#382b40',
    stone: '#5c4e66',
    stoneTrim: '#3d3147',
    wood: '#4d2b36',
    foliage: '#4f1e2e',
    foliageHi: '#8a253d',
    water: '#152e38',
    waterFoam: '#6ef7a7',
    litTint: '#ffe0c4',
    midTint: '#725680',
    shadowTint: '#160f24',
    bounceTint: '#402259',
    termColor: '#ff4252',
    rimColor: '#ffad54',
    rimThresh: 0.72,
    specColor: '#ffd480',
    ink: '#07040c',
    brazierCore0: '#ff9457',
    brazierCore1: '#7cff3b',
    brazierLight0: '#ff8a54',
    brazierLight1: '#6ef736',
    ptLightStrength: 0.92,
    particleCol: '#ff9642',
    vfxCore: '#fff7d6',
    vfxAccent: '#ff3b30',
    defaultBands: 2,
    defaultWorldOutline: 0.95,
    defaultLineScale: 1.0,
    defaultTintStrength: 0.25
  },
  frieren: {
    id: 'frieren',
    name: 'Frieren · Fantasia Clara',
    refImg: 'lab-refs-media/frieren-test.jpg',
    skyTop: '#6ab0d9',
    skyBot: '#fbf2dc',
    ground: '#7fb56e',
    groundAlt: '#64995a',
    stone: '#f5efe2',
    stoneTrim: '#d8ceb8',
    wood: '#7a5946',
    foliage: '#489162',
    foliageHi: '#9ad687',
    water: '#4ea3bd',
    waterFoam: '#fcf8eb',
    litTint: '#fffcf2',
    midTint: '#b9c4de',
    shadowTint: '#7482b8',
    bounceTint: '#8cb89f',
    termColor: '#f7a677',
    rimColor: '#fffbe6',
    rimThresh: 0.76,
    specColor: '#ffffff',
    ink: '#2d2438',
    brazierCore0: '#ffd985',
    brazierCore1: '#8fe8ff',
    brazierLight0: '#ffbe66',
    brazierLight1: '#87dcff',
    ptLightStrength: 0.35,
    particleCol: '#fff7e0',
    vfxCore: '#ffffff',
    vfxAccent: '#63b8ff',
    defaultBands: 2,
    defaultWorldOutline: 0.55,
    defaultLineScale: 0.9,
    defaultTintStrength: 0.78
  }
};

// Shared depth packer that works identically for orthographic sun AND perspective point-light cameras
const DEPTH_PACK_VERT = `
  varying vec2 vClipZW;
  void main() {
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    vClipZW = clip.zw;
    gl_Position = clip;
  }
`;

const DEPTH_PACK_FRAG = `
  precision highp float;
  varying vec2 vClipZW;
  void main() {
    float ndcZ = vClipZW.x / max(vClipZW.y, 0.0001);
    float v = clamp(ndcZ * 0.5 + 0.5, 0.0, 1.0) * 255.0;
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

const HULL_VERT = `
  attribute vec3 aSmoothNormal;
  attribute vec3 color;
  uniform float uHullWorldWidth;
  varying vec3 vColor;
  void main() {
    vColor = color;
    vec3 extrudeN = length(aSmoothNormal) > 0.01 ? normalize(aSmoothNormal) : normalize(normal);
    vec3 displaced = position + extrudeN * uHullWorldWidth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const HULL_FRAG = `
  precision highp float;
  uniform vec3 uInkColor;
  uniform float uTintStrength;
  varying vec3 vColor;
  void main() {
    vec3 satTint = clamp(pow(max(vColor, vec3(0.01)), vec3(1.15)) * 0.52, 0.0, 1.0);
    gl_FragColor = vec4(mix(uInkColor, satTint, uTintStrength), 1.0);
  }
`;

const BEAUTY_VERT = `
  attribute vec3 color;
  attribute vec3 aProxyNormal;
  attribute float aAo;
  attribute float aSpecMask;
  attribute float aEmissive;
  uniform mat4 uLightVP;
  uniform mat4 uPtVP0;
  uniform mat4 uPtVP1;
  uniform float uProxyStrength;
  varying vec3 vColor;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vGeoNorm;
  varying vec3 vShadeNorm;
  varying vec3 vViewShadeNorm;
  varying float vAo;
  varying float vSpecMask;
  varying float vEmissive;
  varying vec4 vLightClip;
  varying vec4 vPtClip0;
  varying vec4 vPtClip1;
  void main() {
    vColor = color;
    vUv = uv;
    vAo = aAo;
    vSpecMask = aSpecMask;
    vEmissive = aEmissive;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vec3 geoWorld = normalize((modelMatrix * vec4(normal, 0.0)).xyz);
    vec3 proxyLocal = length(aProxyNormal) > 0.01 ? normalize(aProxyNormal) : normal;
    vec3 shadeLocal = normalize(mix(normalize(normal), proxyLocal, uProxyStrength));
    vGeoNorm = geoWorld;
    vShadeNorm = normalize((modelMatrix * vec4(shadeLocal, 0.0)).xyz);
    vViewShadeNorm = normalize(normalMatrix * shadeLocal);
    // Reduced normal bias to prevent light leaking while synced 12fps shadows prevent walking flicker
    vec4 biasedWp = vec4(wp.xyz + geoWorld * 0.025, 1.0);
    vLightClip = uLightVP * biasedWp;
    vPtClip0 = uPtVP0 * biasedWp;
    vPtClip1 = uPtVP1 * biasedWp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const BEAUTY_FRAG = `
  precision highp float;
  uniform sampler2D tShadow;
  uniform sampler2D tPtShadow0;
  uniform sampler2D tPtShadow1;
  uniform sampler2D tAlbedo;
  uniform sampler2D tNormal;
  uniform float uHasAlbedo;
  uniform float uHasNormal;
  uniform float uNormalScale;
  uniform float uNormalOn;
  uniform float uParallax;
  uniform float uAntiRepeat;
  uniform float uAlphaCutout;
  uniform float uFaceLift;
  uniform float uInkCrush;
  uniform float uDappledOn;
  uniform vec2 uShadowTexel;
  uniform vec2 uPtShadowTexel;
  uniform vec3 uSunDir;
  uniform vec3 uViewDir;
  uniform vec3 uLitTint;
  uniform vec3 uMidTint;
  uniform vec3 uShadowTint;
  uniform vec3 uBounceTint;
  uniform vec3 uTermColor;
  uniform vec3 uRimColor;
  uniform float uRimThresh;
  uniform vec3 uSpecColor;
  uniform vec3 uWaterColor;
  uniform vec3 uWaterFoam;
  uniform vec3 uPtPos0;
  uniform vec3 uPtPos1;
  uniform vec3 uPtCol0;
  uniform vec3 uPtCol1;
  uniform float uPtRad;
  uniform float uPtLightStrength;
  uniform float uBands;
  uniform float uTermOn;
  uniform float uRimOn;
  uniform float uSpecOn;
  uniform float uLocalLightsOn;
  uniform float uIsWater;
  uniform float uIsActor;
  uniform float uHitFlash;
  uniform float uTime;

  varying vec3 vColor;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vGeoNorm;
  varying vec3 vShadeNorm;
  varying vec3 vViewShadeNorm;
  varying float vAo;
  varying float vSpecMask;
  varying float vEmissive;
  varying vec4 vLightClip;
  varying vec4 vPtClip0;
  varying vec4 vPtClip1;

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (clip.w <= 0.001) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 0.0;
    return step(proj.z - bias, unpackDepth16(texture2D(map, proj.xy).rg));
  }

  float sampleSunShadow(vec4 clip) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    float bias = 0.0022;
    float lit = 0.0;
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(uShadowTexel.x, 0.0)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy + vec2(0.0, uShadowTexel.y)).rg));
    lit += step(proj.z - bias, unpackDepth16(texture2D(tShadow, proj.xy - vec2(0.0, uShadowTexel.y)).rg));
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  vec3 evalOnePointLight(sampler2D ptMap, vec4 ptClip, vec3 ptPos, vec3 ptCol, vec3 geoN, vec3 shadeN, vec3 baseAlb) {
    vec3 delta = ptPos - vWorldPos;
    float dist = length(delta);
    if (dist >= uPtRad) return vec3(0.0);
    vec3 Ldir = delta / max(dist, 0.0001);
    // Strict geometric face-facing check: NEVER illuminates beam roofs or back faces
    if (dot(geoN, Ldir) <= 0.02) return vec3(0.0);
    float ptSh = sampleBinaryShadow(ptMap, uPtShadowTexel, ptClip, 0.0040);
    if (ptSh <= 0.01) return vec3(0.0);

    float att = clamp(1.0 - dist / uPtRad, 0.0, 1.0);
    float smoothAtt = att * att * (3.0 - 2.0 * att);
    float pool = smoothAtt * 0.78 + pow(att, 3.0) * 0.32;
    float ndl = smoothstep(0.0, 0.38, dot(shadeN, Ldir));
    return ptCol * pool * ptSh * ndl * uPtLightStrength * (0.45 + 0.55 * baseAlb);
  }

  void main() {
    vec2 uvEff = vUv;
    vec3 geoN = normalize(vGeoNorm);
    if (uHasNormal > 0.5 && uNormalOn > 0.5 && geoN.y > 0.80 && uParallax > 0.001) {
      float h0 = texture2D(tNormal, vUv).a;
      vec2 vDirXZ = normalize(uViewDir.xz + vec2(1e-4));
      uvEff = vUv + vDirXZ * (h0 - 0.5) * uParallax;
    }

    vec4 albTex = uHasAlbedo > 0.5 ? texture2D(tAlbedo, uvEff) : vec4(1.0);
    if (uAlphaCutout > 0.5 && albTex.a < 0.35) discard;
    vec3 texLin = pow(max(albTex.rgb, vec3(0.0001)), vec3(2.2));
    vec3 baseAlb = vColor * mix(vec3(1.0), texLin, uHasAlbedo);

    if (uAntiRepeat > 0.5) {
      vec2 macroCell = floor(vWorldPos.xz * 0.55);
      float macroHash = fract(sin(dot(macroCell, vec2(127.1, 311.7))) * 43758.5453);
      baseAlb *= mix(0.88, 1.08, macroHash);
    }

    if (vEmissive > 0.5) {
      vec3 em = mix(baseAlb * 1.38, vec3(1.22, 1.18, 1.12), uHitFlash);
      gl_FragColor = vec4(em, 1.0);
      return;
    }

    vec3 nShade = normalize(vShadeNorm);
    vec2 nmXY = vec2(0.0);
    float hVal = 0.5;
    if (uHasNormal > 0.5 && uNormalOn > 0.5) {
      vec4 nmH = texture2D(tNormal, uvEff);
      nmXY = (nmH.xy * 2.0 - 1.0) * uNormalScale;
      hVal = nmH.a;
      if (geoN.y > 0.80) {
        nShade = normalize(vec3(nShade.x + nmXY.x, nShade.y, nShade.z + nmXY.y));
      } else {
        nShade = normalize(nShade + vec3(nmXY.x * 0.45, nmXY.y * 0.45, 0.0));
      }
    }
    float sh = sampleSunShadow(vLightClip);
    float shEff = mix(sh, max(sh, 0.72), uFaceLift);

    vec3 ptAcc = vec3(0.0);
    if (uLocalLightsOn > 0.5) {
      ptAcc += evalOnePointLight(tPtShadow0, vPtClip0, uPtPos0, uPtCol0, geoN, nShade, baseAlb);
      ptAcc += evalOnePointLight(tPtShadow1, vPtClip1, uPtPos1, uPtCol1, geoN, nShade, baseAlb);
    }

    if (uIsWater > 0.5) {
      vec3 wBase = mix(uWaterColor * uShadowTint * 1.45, uWaterColor * uLitTint, mix(0.35, 1.0, sh));
      wBase += ptAcc * 0.65;
      float r = length(vWorldPos.xz);
      float wCell = floor(vWorldPos.z * 0.90);
      float wShift = fract(wCell * 0.41) * 3.0;
      float lineX = fract(vWorldPos.x * 0.36 + wShift + uTime * 0.08);
      float lineZ = abs(fract(vWorldPos.z * 0.90) - 0.5);
      float ripple = step(0.16, lineX) * step(lineX, 0.42) * (1.0 - smoothstep(0.025, 0.055, lineZ));
      float shore = 1.0 - smoothstep(0.05, 0.21, vAo);
      vec3 wc = mix(wBase, uWaterFoam, max(shore * 0.88, ripple * 0.34));
      float horizonFade = 1.0 - smoothstep(7.4, 14.5, r);
      gl_FragColor = vec4(wc, horizonFade);
      return;
    }

    vec3 sun = normalize(uSunDir);
    float ndotl = dot(nShade, sun);
    float ndotlEff = mix(ndotl, max(ndotl, -0.05), uFaceLift * 0.45);
    float L = min(ndotlEff, mix(-0.32, 1.0, shEff));
    float fw = clamp(fwidth(L) * 1.15, 0.008, 0.032);

    vec3 shadowShade = mix(uShadowTint, uShadowTint * 0.42, uInkCrush);
    vec3 col;
    float lit;
    if (uBands < 2.5) {
      lit = smoothstep(0.05 - fw, 0.05 + fw, L);
      col = mix(baseAlb * shadowShade, baseAlb * uLitTint, lit);
    } else {
      float b0 = smoothstep(-0.08 - fw, -0.08 + fw, L);
      float b1 = smoothstep(0.38 - fw, 0.38 + fw, L);
      lit = b0;
      col = mix(baseAlb * shadowShade, mix(baseAlb * uMidTint, baseAlb * uLitTint, b1), b0);
    }

    // Hard cel-shaded normal + height (alpha) micro-relief on floors and stone surfaces
    if (uHasNormal > 0.5 && uNormalOn > 0.5) {
      float slope = dot(nmXY, normalize(sun.xz + vec2(1e-4)));
      float groove = smoothstep(0.32, 0.14, hVal);
      float crevice = max(smoothstep(-0.16, -0.34, slope) * (1.0 - step(0.85, hVal)), groove);
      float ridge = smoothstep(0.24, 0.40, slope) * step(0.68, hVal) * (1.0 - groove) * lit;
      col = mix(col, min(baseAlb, vec3(0.20)) * shadowShade * 0.65, groove * 0.88);
      col = mix(col, baseAlb * shadowShade * 0.90, crevice * (1.0 - groove) * 0.68);
      col = mix(col, baseAlb * uLitTint * 1.22, ridge * 0.42);
    }

    if (uDappledOn > 0.5) {
      float dap = sin(vWorldPos.x * 1.35 + 0.3) * cos(vWorldPos.z * 1.25 - 0.4)
                + 0.45 * sin((vWorldPos.x - vWorldPos.z) * 2.1);
      float dapMask = smoothstep(0.28, 0.56, dap) * sh;
      col = mix(col, baseAlb * uLitTint * 1.16, dapMask * 0.42);
    }

    // Hard stepped bounce inside shadow cavities (zero smooth cosine gradient)
    col += baseAlb * uBounceTint * step(0.35, -nShade.y) * (1.0 - lit) * 0.16;

    // Hard contact crevice AO step (deepened under Hades ink crush)
    float aoFw = clamp(fwidth(vAo) * 1.2, 0.01, 0.04);
    float aoFloor = mix(0.76, 0.36, uInkCrush);
    col *= mix(aoFloor, 1.0, smoothstep(0.32 - aoFw, 0.32 + aoFw, vAo));

    // Hard-stepped narrow terminator strip (zero smooth Gaussian fade)
    float termBand = smoothstep(-0.02 - fw, -0.02 + fw, L) * (1.0 - smoothstep(0.07 - fw, 0.07 + fw, L)) * step(0.25, shEff);
    col = mix(col, col * uTermColor * 1.22 + uTermColor * 0.14, termBand * mix(0.22, 0.78, uIsActor) * uTermOn);

    // Real shadowed quantized cel local point lights
    col += ptAcc;

    // Hard orthographic rim light using view-space normal Z
    vec3 vn = normalize(vViewShadeNorm);
    float fres = 1.0 - max(vn.z, 0.0);
    float rimFw = clamp(fwidth(fres) * 1.2, 0.01, 0.04);
    float rimMask = smoothstep(uRimThresh - rimFw, uRimThresh + rimFw, fres);
    col = mix(col, max(col, uRimColor), rimMask * lit * mix(0.10, 0.85, uIsActor) * uRimOn);

    // Hard stepped cel specular
    vec3 H = normalize(sun + normalize(uViewDir));
    float sp = pow(max(dot(nShade, H), 0.0), 18.0);
    float spFw = clamp(fwidth(sp) * 1.2, 0.01, 0.04);
    float specStep = smoothstep(0.74 - spFw, 0.74 + spFw, sp) * step(0.35, vSpecMask) * lit * uSpecOn;
    col += uSpecColor * specStep * 0.65;

    // 5-step hit-juice white flash on struck target
    col = mix(col, vec3(1.20, 1.16, 1.08), uHitFlash);
    gl_FragColor = vec4(col, 1.0);
  }
`;

const MASK_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const MASK_FRAG = `
  precision highp float;
  uniform sampler2D tEdge;
  uniform sampler2D tDepth;
  uniform vec2 uTexel;
  uniform float uDpr;
  uniform float uOutlineMode; // 0:tinted, 1:hull, 2:dark, 3:off
  uniform float uWorldOutline;
  uniform float uHierarchyOn;
  uniform float uSilBoost;
  varying vec2 vUv;

  float tierFromId(float idNorm) {
    float id = idNorm * 255.0;
    if (id >= 0.5 && id < 39.5) return 0.0; // ground / steps
    if (id < 119.5) return 1.0;            // props / architecture
    return 2.0;                            // actors
  }

  void main() {
    vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
    vec4 e00 = texture2D(tEdge, vUv);
    vec4 e10 = texture2D(tEdge, vUv + vec2(s1.x, 0.0));
    vec4 e01 = texture2D(tEdge, vUv + vec2(0.0, s1.y));
    vec4 e11 = texture2D(tEdge, vUv + s1);

    float d00 = texture2D(tDepth, vUv).r;
    float d10 = texture2D(tDepth, vUv + vec2(s1.x, 0.0)).r;
    float d01 = texture2D(tDepth, vUv + vec2(0.0, s1.y)).r;
    float d11 = texture2D(tDepth, vUv + s1).r;

    float idEdge = step(0.002, max(abs(e00.a - e11.a), abs(e01.a - e10.a)));
    float depthEdge = smoothstep(0.011, 0.024, max(abs(d00 - d11), abs(d01 - d10)));
    vec3 n00 = e00.rgb * 2.0 - 1.0, n10 = e10.rgb * 2.0 - 1.0;
    vec3 n01 = e01.rgb * 2.0 - 1.0, n11 = e11.rgb * 2.0 - 1.0;
    float normalEdge = smoothstep(0.48, 0.76, max(length(n00 - n11), length(n01 - n10)));

    float minD = d00;
    float fgId = e00.a;
    vec2 fgOff = vec2(0.0, 0.0);
    if (d10 < minD) { minD = d10; fgId = e10.a; fgOff = vec2(1.0, 0.0); }
    if (d01 < minD) { minD = d01; fgId = e01.a; fgOff = vec2(0.0, 1.0); }
    if (d11 < minD) { fgId = e11.a; fgOff = vec2(1.0, 1.0); }

    float tier = tierFromId(fgId);
    float intMul = uHierarchyOn > 0.5 ? 0.56 : 1.0;
    float edge = 0.0;
    if (tier < 0.5) {
      edge = max(depthEdge, idEdge * intMul) * 0.55 * uWorldOutline;
    } else if (tier < 1.5) {
      edge = max(depthEdge, max(idEdge, normalEdge * 0.72) * intMul) * uWorldOutline;
    } else {
      // Actors: zero internal normal creases; outer depth silhouette stronger than interior part seams
      float actorAllowed = abs(uOutlineMode - 1.0) < 0.25 ? 0.0 : 1.0;
      float outerEdge = depthEdge * (1.0 + uSilBoost * 0.35);
      edge = max(outerEdge, idEdge * (uHierarchyOn > 0.5 ? 0.68 : 1.0)) * actorAllowed;
    }

    gl_FragColor = vec4(clamp(edge, 0.0, 1.0), step(1.5, tier), fgOff.x, fgOff.y);
  }
`;

const COMP_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const COMP_FRAG = `
  precision highp float;
  uniform sampler2D tBeauty;
  uniform sampler2D tMask;
  uniform sampler2D tBackdrop;
  uniform float uHasBackdrop;
  uniform float uGrainOn;
  uniform float uTime;
  uniform vec2 uTexel;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyBot;
  uniform vec3 uInkColor;
  uniform float uLineScale;
  uniform float uOutlineMode; // 0:tinted, 1:hull, 2:dark, 3:off
  uniform float uTintStrength;
  uniform float uWorldOutline;
  uniform float uDpr;
  varying vec2 vUv;

  vec3 toSRGB(vec3 c) {
    vec3 x = clamp(c, 0.0, 1.0);
    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));
  }

  void main() {
    vec4 b = texture2D(tBeauty, vUv);
    vec3 sky = mix(uSkyBot, uSkyTop, smoothstep(0.06, 0.94, vUv.y));
    if (uHasBackdrop > 0.5) {
      vec3 bgTex = pow(max(texture2D(tBackdrop, vUv).rgb, vec3(0.0001)), vec3(2.2));
      sky = bgTex;
    }
    vec3 base = b.rgb + sky * (1.0 - b.a);

    float needPostEdge = (uOutlineMode < 0.5 || abs(uOutlineMode - 2.0) < 0.25 || (abs(uOutlineMode - 1.0) < 0.25 && uWorldOutline > 0.015)) ? 1.0 : 0.0;
    vec3 outCol = base;

    if (needPostEdge > 0.5) {
      vec2 s1 = uTexel * clamp(uDpr, 1.0, 1.5);
      // Constant screen-space thickness across all zoom levels (zoomThin removed per v2 eyeball)
      float effScale = clamp(uLineScale, 0.60, 1.50);

      vec4 mc = texture2D(tMask, vUv);
      float bestE = mc.r;
      vec2 bestTapUv = vUv;
      vec2 bestOff = mc.ba;
      float bestActor = mc.g;

      if (effScale > 1.0) {
        // Continuous sub-pixel float dilation over LinearFilter mask (no discrete jumps)
        float rad = (effScale - 1.0) * 0.92;
        float blend = smoothstep(1.0, 1.5, effScale);
        float maxTap = bestE;
        for (int i = 0; i < 4; i++) {
          vec2 dir = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) :
                     i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
          vec2 tapUv = clamp(vUv + dir * (rad * s1), vec2(0.001), vec2(0.999));
          vec4 m = texture2D(tMask, tapUv);
          float w = (m.g < 0.5 && mc.g < 0.5) ? 0.72 : 1.0;
          float val = m.r * w;
          if (val > maxTap) {
            maxTap = val;
            bestTapUv = tapUv;
            bestOff = m.ba;
            bestActor = m.g;
          }
        }
        bestE = mix(bestE, maxTap, blend);
      }

      float lo = effScale < 1.0 ? mix(0.46, 0.20, effScale) : 0.18;
      float hi = effScale < 1.0 ? mix(0.80, 0.52, effScale) : 0.52;
      float alphaScale = effScale < 1.0 ? clamp(effScale * 1.05, 0.45, 1.0) : 1.0;
      float ink = smoothstep(lo, hi, bestE) * alphaScale;

      vec3 inkCol = uInkColor;
      if (uOutlineMode < 0.5) {
        // Hue-preserving anime outline tint (clearly visible across 0..100%)
        vec2 fgUv = clamp(bestTapUv + bestOff * s1, vec2(0.001), vec2(0.999));
        vec4 fgSample = texture2D(tBeauty, fgUv);
        vec3 fgCol = fgSample.a > 0.1 ? fgSample.rgb : base;
        vec3 satTint = clamp(pow(max(fgCol, vec3(0.01)), vec3(1.15)) * 0.52, 0.0, 1.0);
        inkCol = mix(uInkColor, satTint, uTintStrength * mix(0.75, 1.0, bestActor));
      }
      outCol = mix(base, inkCol, ink * 0.94);
    }

    vec3 finalSrgb = toSRGB(outCol);
    if (uGrainOn > 0.5) {
      float n = fract(sin(dot(vUv * 512.0 + floor(uTime * 12.0) * 17.3, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      finalSrgb = clamp(finalSrgb + vec3(n * 0.032), 0.0, 1.0);
    }
    gl_FragColor = vec4(finalSrgb, 1.0);
  }
`;

const FXAA_VERT = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Compact 5-tap FXAA pass on sRGB buffer to eliminate diagonal stair-stepping ("serrilhado")
const FXAA_FRAG = `
  precision highp float;
  uniform sampler2D tComp;
  uniform vec2 uTexel;
  uniform float uAaOn;
  varying vec2 vUv;

  float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }

  void main() {
    vec3 cM = texture2D(tComp, vUv).rgb;
    if (uAaOn < 0.5) {
      gl_FragColor = vec4(cM, 1.0);
      return;
    }
    vec3 cNW = texture2D(tComp, vUv + vec2(-uTexel.x, uTexel.y)).rgb;
    vec3 cNE = texture2D(tComp, vUv + vec2(uTexel.x, uTexel.y)).rgb;
    vec3 cSW = texture2D(tComp, vUv + vec2(-uTexel.x, -uTexel.y)).rgb;
    vec3 cSE = texture2D(tComp, vUv + vec2(uTexel.x, -uTexel.y)).rgb;

    float lNW = luma(cNW), lNE = luma(cNE), lSW = luma(cSW), lSE = luma(cSE), lM = luma(cM);
    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
    float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    float contrast = lMax - lMin;
    if (contrast < max(0.0312, lMax * 0.125)) {
      gl_FragColor = vec4(cM, 1.0);
      return;
    }

    vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
    float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    float rcpMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcpMin, vec2(-4.0), vec2(4.0)) * uTexel;

    vec3 rgbA = 0.5 * (texture2D(tComp, vUv + dir * (1.0 / 3.0 - 0.5)).rgb +
                       texture2D(tComp, vUv + dir * (2.0 / 3.0 - 0.5)).rgb);
    vec3 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tComp, vUv + dir * -0.5).rgb +
                                     texture2D(tComp, vUv + dir * 0.5).rgb);
    float lB = luma(rgbB);
    gl_FragColor = vec4((lB < lMin || lB > lMax) ? rgbA : rgbB, 1.0);
  }
`;

export function createToonPipeline(renderer) {
  let shadowSize = 1536;
  let shadowRT = new THREE.WebGLRenderTarget(shadowSize, shadowSize, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
  });
  const ptShadowSize = 512;
  const ptShadowRTs = [0, 1].map(() => new THREE.WebGLRenderTarget(ptShadowSize, ptShadowSize, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
  }));
  const ptCams = [0, 1].map(() => new THREE.PerspectiveCamera(150, 1.0, 0.25, 7.2));

  const dummyTex = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  dummyTex.needsUpdate = true;

  const shared = {
    tShadow: { value: shadowRT.texture },
    tPtShadow0: { value: ptShadowRTs[0].texture },
    tPtShadow1: { value: ptShadowRTs[1].texture },
    uInkCrush: { value: 0.0 },
    uShadowTexel: { value: new THREE.Vector2(1.15 / shadowSize, 1.15 / shadowSize) },
    uPtShadowTexel: { value: new THREE.Vector2(1.0 / ptShadowSize, 1.0 / ptShadowSize) },
    uLightVP: { value: new THREE.Matrix4() },
    uPtVP0: { value: new THREE.Matrix4() },
    uPtVP1: { value: new THREE.Matrix4() },
    uSunDir: { value: new THREE.Vector3(-0.56, 0.74, 0.36).normalize() },
    uViewDir: { value: new THREE.Vector3(0.6, 0.5, 0.6).normalize() },
    uLitTint: { value: new THREE.Color(PALETTES.orbitals.litTint) },
    uMidTint: { value: new THREE.Color(PALETTES.orbitals.midTint) },
    uShadowTint: { value: new THREE.Color(PALETTES.orbitals.shadowTint) },
    uBounceTint: { value: new THREE.Color(PALETTES.orbitals.bounceTint) },
    uTermColor: { value: new THREE.Color(PALETTES.orbitals.termColor) },
    uRimColor: { value: new THREE.Color(PALETTES.orbitals.rimColor) },
    uRimThresh: { value: PALETTES.orbitals.rimThresh },
    uSpecColor: { value: new THREE.Color(PALETTES.orbitals.specColor) },
    uWaterColor: { value: new THREE.Color(PALETTES.orbitals.water) },
    uWaterFoam: { value: new THREE.Color(PALETTES.orbitals.waterFoam) },
    uInkColor: { value: new THREE.Color(PALETTES.orbitals.ink) },
    uPtPos0: { value: new THREE.Vector3(-1.85, 1.08, -0.68) },
    uPtPos1: { value: new THREE.Vector3(1.85, 1.08, -0.68) },
    uPtCol0: { value: new THREE.Color(PALETTES.orbitals.brazierLight0) },
    uPtCol1: { value: new THREE.Color(PALETTES.orbitals.brazierLight1) },
    uPtRad: { value: 3.2 },
    uPtLightStrength: { value: PALETTES.orbitals.ptLightStrength },
    uNormalOn: { value: 1.0 },
    uBands: { value: PALETTES.orbitals.defaultBands },
    uProxyStrength: { value: 1.0 },
    uTermOn: { value: 0.0 },
    uRimOn: { value: 1.0 },
    uSpecOn: { value: 1.0 },
    uLocalLightsOn: { value: 1.0 },
    uHullWorldWidth: { value: 0.020 },
    uTintStrength: { value: PALETTES.orbitals.defaultTintStrength },
    uTime: { value: 0.0 }
  };

  const depthMat = new THREE.ShaderMaterial({
    vertexShader: DEPTH_PACK_VERT, fragmentShader: DEPTH_PACK_FRAG, side: THREE.BackSide, toneMapped: false
  });

  const edgeMats = new Map();
  const getEdgeMat = (objId, doubleSide = false) => {
    const key = `${objId}_${doubleSide ? 1 : 0}`;
    let m = edgeMats.get(key);
    if (!m) {
      m = new THREE.ShaderMaterial({
        uniforms: { uObjId: { value: objId } },
        vertexShader: EDGE_VERT, fragmentShader: EDGE_FRAG,
        side: doubleSide ? THREE.DoubleSide : THREE.FrontSide, toneMapped: false
      });
      edgeMats.set(key, m);
    }
    return m;
  };

  function createSurfaceMaterial(opts = {}) {
    const isWater = Boolean(opts.isWater);
    const isActor = Boolean(opts.isActor);
    const tex = opts.map || null;
    const normTex = opts.normalMap || null;
    if (tex) {
      tex.colorSpace = THREE.NoColorSpace; // we decode sRGB -> linear explicitly in BEAUTY_FRAG
      tex.needsUpdate = true;
    }
    if (normTex) {
      normTex.colorSpace = THREE.NoColorSpace;
      normTex.needsUpdate = true;
    }
    return new THREE.ShaderMaterial({
      uniforms: {
        ...shared,
        tAlbedo: { value: tex || dummyTex },
        uHasAlbedo: { value: tex ? 1.0 : 0.0 },
        tNormal: { value: normTex || dummyTex },
        uHasNormal: { value: normTex ? 1.0 : 0.0 },
        uNormalScale: { value: opts.normalScale ?? 1.0 },
        uParallax: { value: opts.parallax ?? 0.0 },
        uAntiRepeat: { value: opts.antiRepeat ? 1.0 : 0.0 },
        uAlphaCutout: { value: opts.alphaCutout ? 1.0 : 0.0 },
        uFaceLift: { value: opts.faceLift ?? 0.0 },
        uDappledOn: { value: opts.dappledOn ? 1.0 : 0.0 },
        uIsWater: { value: isWater ? 1.0 : 0.0 },
        uIsActor: { value: isActor ? 1.0 : 0.0 },
        uHitFlash: { value: 0.0 }
      },
      vertexShader: BEAUTY_VERT, fragmentShader: BEAUTY_FRAG,
      side: opts.doubleSide || isWater ? THREE.DoubleSide : THREE.FrontSide,
      transparent: isWater, depthWrite: !isWater, toneMapped: false
    });
  }

  function createHullMaterial() {
    return new THREE.ShaderMaterial({
      uniforms: {
        uInkColor: shared.uInkColor,
        uTintStrength: shared.uTintStrength,
        uHullWorldWidth: shared.uHullWorldWidth
      },
      vertexShader: HULL_VERT, fragmentShader: HULL_FRAG,
      side: THREE.BackSide, toneMapped: false
    });
  }

  function makeTargets(w, h, msaaSamples) {
    const beauty = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: msaaSamples
    });
    const depth = new THREE.DepthTexture(w, h);
    depth.type = THREE.UnsignedIntType;
    depth.minFilter = THREE.NearestFilter;
    depth.magFilter = THREE.NearestFilter;
    const edge = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture: depth
    });
    // LinearFilter on edgeMask enables continuous sub-pixel float dilation without coarse jumps
    const edgeMask = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
    });
    const comp = new THREE.WebGLRenderTarget(w, h, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false
    });
    return { beauty, edge, edgeMask, comp, depth, w, h, samples: msaaSamples };
  }

  let currentSamples = 0;
  let targets = makeTargets(960, 600, 0);
  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const maskUniforms = {
    tEdge: { value: targets.edge.texture },
    tDepth: { value: targets.depth },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uDpr: { value: 1.0 },
    uOutlineMode: { value: 2.0 },
    uWorldOutline: { value: PALETTES.orbitals.defaultWorldOutline },
    uHierarchyOn: { value: 1.0 },
    uSilBoost: { value: 0.0 }
  };
  const maskScene = new THREE.Scene();
  const maskMat = new THREE.ShaderMaterial({
    uniforms: maskUniforms, vertexShader: MASK_VERT, fragmentShader: MASK_FRAG,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  maskScene.add(new THREE.Mesh(quadGeo, maskMat));

  const compUniforms = {
    tBeauty: { value: targets.beauty.texture },
    tMask: { value: targets.edgeMask.texture },
    tBackdrop: { value: dummyTex },
    uHasBackdrop: { value: 0.0 },
    uGrainOn: { value: 0.0 },
    uTime: { value: 0.0 },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uSkyTop: { value: new THREE.Color(PALETTES.orbitals.skyTop) },
    uSkyBot: { value: new THREE.Color(PALETTES.orbitals.skyBot) },
    uInkColor: shared.uInkColor,
    uLineScale: { value: PALETTES.orbitals.defaultLineScale },
    uOutlineMode: { value: 2.0 },
    uTintStrength: shared.uTintStrength,
    uWorldOutline: { value: PALETTES.orbitals.defaultWorldOutline },
    uDpr: { value: 1.0 }
  };
  const compScene = new THREE.Scene();
  const compMat = new THREE.ShaderMaterial({
    uniforms: compUniforms, vertexShader: COMP_VERT, fragmentShader: COMP_FRAG,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  compScene.add(new THREE.Mesh(quadGeo, compMat));

  const fxaaUniforms = {
    tComp: { value: targets.comp.texture },
    uTexel: { value: new THREE.Vector2(1 / 960, 1 / 600) },
    uAaOn: { value: 1.0 }
  };
  const fxaaScene = new THREE.Scene();
  const fxaaMat = new THREE.ShaderMaterial({
    uniforms: fxaaUniforms, vertexShader: FXAA_VERT, fragmentShader: FXAA_FRAG,
    depthTest: false, depthWrite: false, toneMapped: false
  });
  fxaaScene.add(new THREE.Mesh(quadGeo, fxaaMat));

  let lastCssW = 960, lastCssH = 600, lastDpr = 1.0;
  function rebuildTargets(pw, ph, samples) {
    targets.beauty.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
    targets = makeTargets(pw, ph, samples);
    maskUniforms.tEdge.value = targets.edge.texture;
    maskUniforms.tDepth.value = targets.depth;
    maskUniforms.uTexel.value.set(1 / pw, 1 / ph);
    compUniforms.tBeauty.value = targets.beauty.texture;
    compUniforms.tMask.value = targets.edgeMask.texture;
    compUniforms.uTexel.value.set(1 / pw, 1 / ph);
    fxaaUniforms.tComp.value = targets.comp.texture;
    fxaaUniforms.uTexel.value.set(1 / pw, 1 / ph);
  }

  function resize(cssW, cssH, dpr) {
    lastCssW = cssW; lastCssH = cssH; lastDpr = dpr;
    const nextShadow = cssW < 650 ? 1024 : 1536;
    if (nextShadow !== shadowSize) {
      shadowSize = nextShadow;
      shadowRT.dispose();
      shadowRT = new THREE.WebGLRenderTarget(shadowSize, shadowSize, {
        minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true
      });
      shared.tShadow.value = shadowRT.texture;
      shared.uShadowTexel.value.set(1.15 / shadowSize, 1.15 / shadowSize);
    }
    compUniforms.uDpr.value = dpr;
    maskUniforms.uDpr.value = dpr;
    const pw = Math.max(1, Math.round(cssW * dpr));
    const ph = Math.max(1, Math.round(cssH * dpr));
    if (targets.w !== pw || targets.h !== ph) {
      rebuildTargets(pw, ph, currentSamples);
    }
  }

  function applyPalette(key) {
    const p = PALETTES[key] || PALETTES.orbitals;
    shared.uLitTint.value.set(p.litTint);
    shared.uMidTint.value.set(p.midTint);
    shared.uShadowTint.value.set(p.shadowTint);
    shared.uBounceTint.value.set(p.bounceTint);
    shared.uTermColor.value.set(p.termColor);
    shared.uRimColor.value.set(p.rimColor);
    shared.uRimThresh.value = p.rimThresh;
    shared.uSpecColor.value.set(p.specColor);
    shared.uWaterColor.value.set(p.water);
    shared.uWaterFoam.value.set(p.waterFoam);
    shared.uInkColor.value.set(p.ink);
    shared.uPtCol0.value.set(p.brazierLight0);
    shared.uPtCol1.value.set(p.brazierLight1);
    shared.uPtLightStrength.value = p.ptLightStrength;
    compUniforms.uSkyTop.value.set(p.skyTop);
    compUniforms.uSkyBot.value.set(p.skyBot);
  }

  function setLightPositions(positions) {
    for (let i = 0; i < 2; i++) {
      const p = positions[i];
      if (!p) continue;
      const posU = i === 0 ? shared.uPtPos0 : shared.uPtPos1;
      const vpU = i === 0 ? shared.uPtVP0 : shared.uPtVP1;
      posU.value.set(p.x, p.y + 0.35, p.z);
      ptCams[i].position.set(p.x, p.y + 0.35, p.z);
      ptCams[i].up.set(0, 0, -1);
      ptCams[i].lookAt(p.x, -4.0, p.z);
      ptCams[i].updateMatrixWorld();
      vpU.value.multiplyMatrices(ptCams[i].projectionMatrix, ptCams[i].matrixWorldInverse);
    }
  }

  const OUTLINE_CODE = { tinted: 0.0, hull: 1.0, dark: 2.0, off: 3.0 };

  function render(scene, camera, sunCam, opts) {
    const wantSamples = opts.aaOn && renderer.capabilities.isWebGL2
      ? Math.min(renderer.capabilities.maxSamples || 0, lastCssW < 650 ? 2 : 4)
      : 0;
    if (wantSamples !== currentSamples) {
      currentSamples = wantSamples;
      rebuildTargets(targets.w, targets.h, currentSamples);
    }

    const modeCode = OUTLINE_CODE[opts.outlineMode] ?? 2.0;
    const useHull = modeCode === 1.0;

    shared.uBands.value = opts.bands;
    shared.uProxyStrength.value = opts.proxyOn ? opts.proxyStrength : 0.0;
    shared.uTermOn.value = opts.termOn ? 1.0 : 0.0;
    shared.uRimOn.value = opts.rimOn ? 1.0 : 0.0;
    shared.uSpecOn.value = opts.specOn ? 1.0 : 0.0;
    shared.uLocalLightsOn.value = opts.localLightsOn ? 1.0 : 0.0;
    shared.uNormalOn.value = opts.normalOn === false ? 0.0 : 1.0;
    shared.uTintStrength.value = opts.tintStrength;
    shared.uTime.value = opts.time;
    shared.uLightVP.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);

    camera.getWorldDirection(shared.uViewDir.value).negate().normalize();

    const orthoSpan = Math.max(1.0, camera.top - camera.bottom);
    const pxH = Math.max(1.0, targets.h / Math.max(1.0, lastDpr));
    shared.uHullWorldWidth.value = opts.lineScale * 1.10 * (orthoSpan / pxH);

    maskUniforms.uOutlineMode.value = modeCode;
    maskUniforms.uWorldOutline.value = opts.worldOutline;
    maskUniforms.uHierarchyOn.value = opts.hierarchyOn ? 1.0 : 0.0;
    maskUniforms.uSilBoost.value = opts.silBoost ?? 0.0;

    shared.uInkCrush.value = opts.inkCrush ?? 0.0;

    compUniforms.uLineScale.value = opts.lineScale;
    compUniforms.uOutlineMode.value = modeCode;
    compUniforms.uWorldOutline.value = opts.worldOutline;
    compUniforms.uHasBackdrop.value = 0.0;
    compUniforms.uGrainOn.value = 0.0;
    compUniforms.uTime.value = opts.time;

    fxaaUniforms.uAaOn.value = opts.aaOn ? 1.0 : 0.0;

    scene.traverse(o => {
      if (o.isMesh && o.userData.isHull) o.visible = useHull && (o.parent?.visible ?? true);
    });

    // Pass 1: Sun + local brazier shadow depth maps (throttled to 12fps/dirty when shadowDirty is provided)
    if (opts.shadowDirty !== false) {
      const hiddenSh = [];
      const swappedSh = [];
      scene.traverse(o => {
        if (!o.isMesh || !o.visible) return;
        if (o.userData.noShadow || o.userData.isHull) { hiddenSh.push(o); o.visible = false; }
        else { swappedSh.push([o, o.material]); o.material = depthMat; }
      });
      renderer.setRenderTarget(shadowRT);
      renderer.setClearColor(0xffffff, 1);
      renderer.clear();
      renderer.render(scene, sunCam);

      if (opts.localLightsOn) {
        for (let i = 0; i < 2; i++) {
          renderer.setRenderTarget(ptShadowRTs[i]);
          renderer.setClearColor(0xffffff, 1);
          renderer.clear();
          renderer.render(scene, ptCams[i]);
        }
      }
      for (const [o, m] of swappedSh) o.material = m;
      for (const o of hiddenSh) o.visible = true;
    }

    // Pass 2: Beauty Toon pass (with MSAA when enabled)
    renderer.setRenderTarget(targets.beauty);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    const sceneDraws = renderer.info.render.calls;

    // Pass 3 & 4: Edge G-buffer + 1-pass Roberts Cross Edge Mask
    const needEdgePass = modeCode === 0.0 || modeCode === 2.0 || (modeCode === 1.0 && opts.worldOutline > 0.015);
    if (needEdgePass) {
      const hiddenEdge = [];
      const swappedEdge = [];
      scene.traverse(o => {
        if (!o.isMesh || !o.visible) return;
        if (o.userData.noOutline || o.userData.isHull) { hiddenEdge.push(o); o.visible = false; }
        else {
          swappedEdge.push([o, o.material]);
          o.material = getEdgeMat(o.userData.objId ?? 50, o.material?.side === THREE.DoubleSide);
        }
      });
      renderer.setRenderTarget(targets.edge);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, camera);
      for (const [o, m] of swappedEdge) o.material = m;
      for (const o of hiddenEdge) o.visible = true;

      renderer.setRenderTarget(targets.edgeMask);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(maskScene, orthoCam);
    }

    // Pass 5: Composite + sub-pixel continuous outline -> compRT
    renderer.setRenderTarget(targets.comp);
    renderer.clear();
    renderer.render(compScene, orthoCam);

    // Pass 6: Final lightweight FXAA pass -> screen
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(fxaaScene, orthoCam);
    return sceneDraws;
  }

  function setBackdropTexture(tex) {
    if (tex) {
      tex.colorSpace = THREE.NoColorSpace;
      tex.needsUpdate = true;
      compUniforms.tBackdrop.value = tex;
    } else {
      compUniforms.tBackdrop.value = dummyTex;
    }
  }

  function dispose() {
    dummyTex.dispose();
    shadowRT.dispose(); ptShadowRTs.forEach(rt => rt.dispose());
    targets.beauty.dispose(); targets.edge.dispose(); targets.edgeMask.dispose(); targets.comp.dispose();
    depthMat.dispose(); maskMat.dispose(); compMat.dispose(); fxaaMat.dispose(); quadGeo.dispose();
    for (const m of edgeMats.values()) m.dispose();
  }

  return {
    createSurfaceMaterial, createHullMaterial, resize, applyPalette,
    setLightPositions, setBackdropTexture, getSharedUniforms: () => shared, render, dispose
  };
}
