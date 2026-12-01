// GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations, shadow sampling and point lights.
export const BEAUTY_VERT = `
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

// BEAUTY_FRAG is these chunks concatenated in order (see toon-glsl-beauty.js); each cut falls on a line boundary
export const BEAUTY_FRAG_DECLS = `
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

`;

export const BEAUTY_FRAG_SHADOWS = `  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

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

`;
