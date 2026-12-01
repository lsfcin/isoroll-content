// GLSL for the projected actor shadows (actsh=proj) and the contact shadow (ctshadow=1): floor clip, shadow-colour ratio, projection shaders.
import { ALPHA_DECLS, ALPHA_TEST } from './toon-glsl-gbuffer.js';

export const FLOOR_MAX = 12; // floor slabs the clip reads (S0 builds 6, the S1 stages 1-3)
export const PLANE_LIFT = 0.012; // m: the drawn shadow floats this far over the floor so the depth test keeps it

// Floor clip: a shadow is drawn only where a floor slab at the actor's level lies. uFloor = (cx, cz, hx, hz), hz < 0 for a disc of radius hx.
export const FLOOR_CLIP = `
  uniform vec4 uFloor[${FLOOR_MAX}];
  uniform float uFloorTop[${FLOOR_MAX}];
  uniform float uFloorN;
  uniform float uPlane; // top of the floor the actor stands on, set per mesh by npr-actor-shadow.js
  bool onFloor(vec3 p) {
    for (int i = 0; i < ${FLOOR_MAX}; i++) {
      if (float(i) >= uFloorN) break;
      if (abs(uFloorTop[i] - uPlane) > 0.03) continue;
      vec4 f = uFloor[i];
      vec2 d = abs(p.xz - f.xy);
      if (f.w < 0.0 ? length(p.xz - f.xy) <= f.z : (d.x <= f.z && d.y <= f.w)) return true;
    }
    return false;
  }
`;

// What the beauty shader does to a lit floor that falls in shadow: baseAlb * shadowShade instead of baseAlb * uLitTint, so a multiply by this.
export const SHADOW_RATIO = `
  uniform vec3 uLitTint;
  uniform vec3 uShadowTint;
  uniform float uInkCrush;
  vec3 shadowRatio() { return mix(uShadowTint, uShadowTint * 0.42, uInkCrush) / max(uLitTint, vec3(0.001)); }
`;

// The same law as fadeOpacity in toon-glsl-shadows.js: opacity 1 down to a floor with the log of the blocker-receiver gap (f = on, floor, k).
export const FADE_BY_GAP = `
  float gapOpacity(vec3 f, float gap) {
    return f.x < 0.5 ? 1.0 : max(f.y, 1.0 - f.z * log(1.0 + max(0.0, gap - 0.03) / 0.25));
  }
`;

// Planar projection of each caster vertex onto the floor plane y = uPlane from a sun direction (POINT undefined) or a brazier (POINT).
export const PROJ_VERT = `
  uniform vec3 uLightPos; // toward the sun, or the brazier's position
  uniform float uPlane;
  varying vec3 vFloorPos;
  varying float vHeight; // caster vertex height over the plane
  varying float vGap;    // blocker-receiver distance along the light
  #ifdef ALPHA_CUTOUT
  varying vec2 vUv;
  #endif
  void main() {
    #ifdef ALPHA_CUTOUT
    vUv = uv;
    #endif
    vec3 p = (modelMatrix * vec4(position, 1.0)).xyz;
    vHeight = p.y - uPlane;
    vec3 q;
    #ifdef POINT
    // a vertex level with or above the light would throw its shadow to infinity: its distance under the light is held at 0.15 m
    q = uLightPos + (p - uLightPos) * ((uLightPos.y - uPlane) / max(uLightPos.y - p.y, 0.15));
    vGap = length(p - q);
    #else
    vGap = vHeight / uLightPos.y;
    q = p - uLightPos * vGap;
    #endif
    q.y = uPlane + ${PLANE_LIFT};
    vFloorPos = q;
    gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
  }
`;

// The warm light brazier `map` puts on an up-facing floor point (evalOnePointLight of toon-glsl-beauty-lib.js for a floor of albedo 0.5; one tap of
// the static brazier map for the scenery shadow, no actor map): what an actor's shadow takes away, or leaves when only the sun is blocked.
export const BRAZIER_UNIFORMS = ['tPtShadow0', 'tPtShadow1', 'uPtVP0', 'uPtVP1', 'uPtPos0', 'uPtPos1', 'uPtCol0', 'uPtCol1', 'uPtRad', 'uPtLightStrength'];
export const BRAZIER_LIGHT = `
  uniform sampler2D tPtShadow0;
  uniform sampler2D tPtShadow1;
  uniform mat4 uPtVP0;
  uniform mat4 uPtVP1;
  uniform vec3 uPtPos0;
  uniform vec3 uPtPos1;
  uniform vec3 uPtCol0;
  uniform vec3 uPtCol1;
  uniform float uPtRad;
  uniform float uPtLightStrength;
  vec3 brazierLight(sampler2D map, mat4 vp, vec3 pos, vec3 col, vec3 p) {
    vec3 toLight = pos - p;
    float dist = length(toLight);
    vec4 clip = vp * vec4(p, 1.0);
    if (dist >= uPtRad || clip.w <= 0.001) return vec3(0.0);
    vec3 pr = clip.xyz / clip.w * 0.5 + 0.5;
    if (pr.x < 0.01 || pr.x > 0.99 || pr.y < 0.01 || pr.y > 0.99 || pr.z > 0.995) return vec3(0.0);
    vec2 rg = texture2D(map, pr.xy).rg;
    if (pr.z - 0.004 > rg.r + rg.g / 255.0) return vec3(0.0);
    float att = clamp(1.0 - dist / uPtRad, 0.0, 1.0);
    float pool = att * att * (3.0 - 2.0 * att) * 0.78 + pow(att, 3.0) * 0.32;
    return col * pool * smoothstep(0.0, 0.38, toLight.y / dist) * uPtLightStrength * 0.725;
  }
  vec3 brazierLights(vec3 p) {
    return brazierLight(tPtShadow0, uPtVP0, uPtPos0, uPtCol0, p) + brazierLight(tPtShadow1, uPtVP1, uPtPos1, uPtCol1, p);
  }
`;

// Which draw: sun (default) multiplies the floor by the shadow ratio; ADDBACK puts back the brazier light that multiply took from it (a sun shadow
// does not shade a brazier's light); LIGHT1 / else POINT: that brazier's own shadow subtracts its light. All fade by the gap (sunfade, shfade).
export const PROJ_FRAG = `
  precision highp float;
  varying vec3 vFloorPos;
  varying float vHeight;
  varying float vGap;${ALPHA_DECLS}
  uniform vec3 uShFade;
  ${FLOOR_CLIP}${SHADOW_RATIO}${FADE_BY_GAP}${BRAZIER_LIGHT}
  void main() {${ALPHA_TEST}
    if (vHeight < -0.02 || !onFloor(vFloorPos)) discard;
    float o = gapOpacity(uShFade, vGap);
    #if defined(ADDBACK)
    gl_FragColor = vec4(brazierLights(vFloorPos) * (1.0 - shadowRatio()) * o, 1.0);
    #elif defined(POINT)
    #ifdef LIGHT1
    gl_FragColor = vec4(brazierLight(tPtShadow1, uPtVP1, uPtPos1, uPtCol1, vFloorPos) * o, 1.0);
    #else
    gl_FragColor = vec4(brazierLight(tPtShadow0, uPtVP0, uPtPos0, uPtCol0, vFloorPos) * o, 1.0);
    #endif
    #else
    gl_FragColor = vec4(mix(vec3(1.0), shadowRatio(), o), 1.0);
    #endif
  }
`;
