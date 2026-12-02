// GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations and point lights.
export const BEAUTY_VERT = `
  attribute vec3 color;
  attribute vec3 aProxyNormal;
  attribute float aAo;
  attribute float aSpecMask;
  attribute float aEmissive;
  attribute float aIlm;
  varying float vIlm;
  uniform mat4 uLightVP;
  uniform mat4 uDynVP;
  uniform mat4 uPtVP0;
  uniform mat4 uPtVP1;
  uniform float uProxyStrength;
  uniform float uIsActor;
  uniform float uShNoff; // static maps' receiver normal offset in m (shcast)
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
    vIlm = clamp(aIlm - (1.0 - aAo), -1.0, 1.0); // occluded (low aAo) or a measured cavity: negative = shadow sooner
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
    vec4 sceneryWp = vec4(wp.xyz + geoWorld * uShNoff, 1.0);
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
  uniform float uFaceDark; // facedark: 0 = the face lift as authored, 1 = no lift (faces shade like bodies)
  uniform float uPtAlb; // ptalb: 0 = point light 45% flat colour, 1 = fully tinted by the albedo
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

// N.L of a point light in the sun's bands (same edges as celBands in toon-glsl-beauty.js): 2 bands = one step, 3 bands = two half steps.
export const BEAUTY_FRAG_POINT = `  float pointBands(float L) {
    float fw = bandWidth(L);
    if (uBands < 2.5) return bandStep(L, 0.05, fw);
    return 0.5 * (bandStep(L, -0.08, fw) + bandStep(L, 0.38, fw));
  }

  const float PT_ALB_GAIN = 3.6; // ptalb=1 keeps the pool near today's brightness: the stage floors are dark (albedo ~0.2-0.3), so the albedo-only tint alone is ~3x dimmer

  vec3 evalOnePointLight(sampler2D ptMap, sampler2D ptDynMap, vec4 ptClip, vec4 ptDynClip, vec3 ptPos, vec3 ptCol, vec3 geoN, vec3 shadeN, vec3 baseAlb) {
    vec3 delta = ptPos - vWorldPos;
    float dist = length(delta);
    vec3 Ldir = delta / max(dist, 0.0001);
    float ndl = pointBands(dot(shadeN, Ldir)); // before any return: screen derivatives need every pixel of the quad
    if (dist >= uPtRad) return vec3(0.0);
    // Strict geometric face-facing check: NEVER illuminates beam roofs or back faces
    if (dot(geoN, Ldir) <= 0.02) return vec3(0.0);
    float ptSh = sampleBinaryShadow(ptMap, uPtShadowTexel, ptClip, uPtBiasM < 0.0 ? 0.0040 : perspectiveBias(uPtBiasM, ptClip));
    if (uPtDyn > 0.5 && (uIsActor < 0.5 || uShSelf > 0.5)) ptSh = min(ptSh, sampleBrazierActors(ptDynMap, ptDynClip));
    if (ptSh <= 0.01) return vec3(0.0);

    float att = clamp(1.0 - dist / uPtRad, 0.0, 1.0); // the falloff stays smooth: only the facing term is banded
    float smoothAtt = att * att * (3.0 - 2.0 * att);
    float pool = smoothAtt * 0.78 + pow(att, 3.0) * 0.32;
    return ptCol * pool * ptSh * ndl * uPtLightStrength * mix(vec3(0.45) + 0.55 * baseAlb, baseAlb * PT_ALB_GAIN, uPtAlb);
  }

`;
