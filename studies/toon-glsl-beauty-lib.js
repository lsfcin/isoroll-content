// GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations and point lights.
export const BEAUTY_VERT = `
  attribute vec3 color;
  attribute vec3 aProxyNormal;
  attribute float aAo;
  attribute float aSpecMask;
  attribute float aEmissive;
  uniform mat4 uLightVP;
  uniform mat4 uDynVP;
  uniform mat4 uPtVP0;
  uniform mat4 uPtVP1;
  uniform float uProxyStrength;
  uniform float uIsActor;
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
  varying vec4 vDynClip;
  varying vec4 vPtClip0;
  varying vec4 vPtClip1;
  varying vec4 vPtDynClip0;
  varying vec4 vPtDynClip1;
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
    // Normal offset against self-shadow. The scenery maps hold scenery, so scenery needs it there; the actor-only maps
    // hold no scenery, so scenery gets none there (it would lift the ground off a foot's contact shadow) and actors a small one.
    vec4 sceneryWp = vec4(wp.xyz + geoWorld * 0.025, 1.0);
    vec4 actorMapWp = vec4(wp.xyz + geoWorld * (uIsActor > 0.5 ? 0.025 : 0.0), 1.0);
    vLightClip = uLightVP * sceneryWp;
    vDynClip = uDynVP * actorMapWp;
    vPtClip0 = uPtVP0 * sceneryWp;
    vPtClip1 = uPtVP1 * sceneryWp;
    vPtDynClip0 = uPtVP0 * actorMapWp;
    vPtDynClip1 = uPtVP1 * actorMapWp;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// BEAUTY_FRAG is these chunks concatenated in order (see toon-glsl-beauty.js, sun sampling in toon-glsl-shadows.js, the ground bake lookup in toon-glsl-ground.js); each cut falls on a line boundary
export const BEAUTY_FRAG_DECLS = `
  precision highp float;
  uniform sampler2D tPtShadow0;
  uniform sampler2D tPtShadow1;
  uniform sampler2D tPtDyn0;
  uniform sampler2D tPtDyn1;
  uniform float uPtDyn;
  uniform sampler2D tAlbedo;
  uniform sampler2D tNormal;
  uniform float uHasAlbedo;
  uniform float uHasNormal;
  uniform float uNormalScale;
  uniform float uNormalOn;
  uniform float uParallax;
  uniform float uAntiRepeat;
  uniform float uFaceLift;
  uniform float uInkCrush;
  uniform float uDappledOn;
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
  varying vec4 vDynClip;
  varying vec4 vPtClip0;
  varying vec4 vPtClip1;
  varying vec4 vPtDynClip0;
  varying vec4 vPtDynClip1;

`;

export const BEAUTY_FRAG_POINT = `  const float PT_SHOULDER_PIVOT = 0.5; // the shoulder k*(1+p)/(1+k) leaves an intensity of p unchanged (a typical pool), bends the brighter ones

  // Brazier pool at distance dist (< uPtRad): the original smooth ramp, or with lightsoft inverse-square-like 1/(1+(d/r)^2) (r = half the reach)
  // under a smooth window that reaches 0 at uPtRad.
  float pointPool(float dist) {
    if (uLightSoft > 0.5) {
      float x = dist / (0.5 * uPtRad), w = clamp(1.0 - pow(dist / uPtRad, 4.0), 0.0, 1.0);
      return w * w / (1.0 + x * x);
    }
    float att = clamp(1.0 - dist / uPtRad, 0.0, 1.0);
    float smoothAtt = att * att * (3.0 - 2.0 * att);
    return smoothAtt * 0.78 + pow(att, 3.0) * 0.32;
  }

  vec3 evalOnePointLight(sampler2D ptMap, sampler2D ptDynMap, vec4 ptClip, vec4 ptDynClip, vec3 ptPos, vec3 ptCol, vec3 geoN, vec3 shadeN, vec3 baseAlb) {
    vec3 delta = ptPos - vWorldPos;
    float dist = length(delta);
    if (dist >= uPtRad) return vec3(0.0);
    vec3 Ldir = delta / max(dist, 0.0001);
    // Strict geometric face-facing check: NEVER illuminates beam roofs or back faces (lightsoft: crossed over uBandSoft instead of cut)
    float facing = dot(geoN, Ldir);
    float face = uLightSoft > 0.5 ? smoothstep(0.02, 0.02 + uBandSoft, facing) : (facing > 0.02 ? 1.0 : 0.0);
    if (face <= 0.0) return vec3(0.0);
    float ptSh = sampleBinaryShadow(ptMap, uPtShadowTexel, ptClip, 0.0040);
    if (uPtDyn > 0.5 && (uIsActor < 0.5 || uShSelf > 0.5)) ptSh = min(ptSh, sampleBrazierActors(ptDynMap, ptDynClip));
    if (ptSh <= 0.01) return vec3(0.0);

    float ndl = smoothstep(0.0, 0.38, dot(shadeN, Ldir));
    float k = pointPool(dist) * ptSh * ndl * face * uPtLightStrength;
    if (uLightSoft > 0.5) k = k * (1.0 + PT_SHOULDER_PIVOT) / (1.0 + k); // shoulder: bright pools bend instead of clipping (one curve, only with the soft ramp)
    return ptCol * k * (0.45 + 0.55 * baseAlb);
  }

`;
