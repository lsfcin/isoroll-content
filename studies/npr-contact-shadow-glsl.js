// GLSL for the contact shadow (ctshadow=1): the footprint mask, its one blur, and the decal that thresholds it to a hard band on the floor.
import { ALPHA_DECLS, ALPHA_TEST } from './toon-glsl-gbuffer.js';
import { FLOOR_CLIP, SHADOW_RATIO } from './npr-actor-shadow-glsl.js';

const BLUR_TAPS = 12;
const blurOffsets = Array.from({ length: BLUR_TAPS }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / BLUR_TAPS), a = i * 2.399963; // Vogel disk, unit radius
  return `vec2(${(r * Math.cos(a)).toFixed(4)}, ${(r * Math.sin(a)).toFixed(4)})`;
}).join(',\n    ');

// White where actor geometry lies within uFeet of its floor (uPlane is set per mesh), seen from above.
export const MASK_VERT = `
  varying float vY;
  #ifdef ALPHA_CUTOUT
  varying vec2 vUv;
  #endif
  void main() {
    #ifdef ALPHA_CUTOUT
    vUv = uv;
    #endif
    vec4 w = modelMatrix * vec4(position, 1.0);
    vY = w.y;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const MASK_FRAG = `
  precision highp float;
  varying float vY;${ALPHA_DECLS}
  uniform float uPlane;
  uniform float uFeet;
  void main() {${ALPHA_TEST}
    if (vY - uPlane > uFeet) discard;
    gl_FragColor = vec4(1.0);
  }
`;

export const BLIT_VERT = `
  varying vec2 vUv;
  void main() {
    vUv = position.xy * 0.5 + 0.5;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

// One pass: the mean of the centre and ${BLUR_TAPS} taps over a disk of uRadius (in uv).
export const BLUR_FRAG = `
  precision highp float;
  uniform sampler2D tMask;
  uniform float uRadius;
  varying vec2 vUv;
  const vec2 TAPS[${BLUR_TAPS}] = vec2[${BLUR_TAPS}](
    ${blurOffsets}
  );
  void main() {
    float sum = texture2D(tMask, vUv).r;
    for (int i = 0; i < ${BLUR_TAPS}; i++) sum += texture2D(tMask, vUv + TAPS[i] * uRadius).r;
    gl_FragColor = vec4(vec3(sum / ${(BLUR_TAPS + 1).toFixed(1)}), 1.0);
  }
`;

export const DECAL_VERT = `
  varying vec3 vFloorPos;
  void main() {
    vFloorPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vFloorPos, 1.0);
  }
`;

// MAP_SKIP (actsh=map): one hard tap of the actor sun map, the same test the beauty shader makes, so a pixel it already shadows is left alone.
export const DECAL_FRAG = `
  precision highp float;
  varying vec3 vFloorPos;
  uniform sampler2D tMask;
  uniform mat4 uMaskVP;
  uniform float uBand;
  ${FLOOR_CLIP}${SHADOW_RATIO}
  #ifdef MAP_SKIP
  uniform sampler2D tDynShadow;
  uniform mat4 uDynVP;
  uniform vec2 uDynBias;
  bool shadowedByActorMap(vec3 p) {
    vec4 c = uDynVP * vec4(p, 1.0);
    vec3 pr = c.xyz / c.w * 0.5 + 0.5;
    if (pr.x < 0.0 || pr.x > 1.0 || pr.y < 0.0 || pr.y > 1.0 || pr.z > 0.995) return false;
    vec2 rg = texture2D(tDynShadow, pr.xy).rg;
    return pr.z - uDynBias.x > rg.r + rg.g / 255.0;
  }
  #endif
  void main() {
    vec4 c = uMaskVP * vec4(vFloorPos, 1.0);
    if (texture2D(tMask, c.xy / c.w * 0.5 + 0.5).r < uBand || !onFloor(vFloorPos)) discard;
    #ifdef MAP_SKIP
    if (shadowedByActorMap(vFloorPos)) discard;
    #endif
    gl_FragColor = vec4(shadowRatio(), 1.0);
  }
`;
