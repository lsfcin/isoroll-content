// GLSL passes for the dilated min/max depth pyramid: base 2x2 decode, 2x2 reduction, and 3x3 dilation.
import { SHADOW_TAPS } from './npr-shadow-taps-glsl.js';

// Level 1: decode 2x2 texels from the packed RGBA8 sun shadow map into (min, max) depth.
export const MINMAX_BASE_FRAG = `
  precision highp float;
  uniform sampler2D tMap;
  uniform vec2 uSrcSize;
${SHADOW_TAPS}
  void main() {
    ivec2 base = ivec2(gl_FragCoord.xy) * 2;
    ivec2 maxIdx = ivec2(uSrcSize) - 1;
    float d00 = unpackDepth16(texelFetch(tMap, clamp(base, ivec2(0), maxIdx), 0).rg);
    float d10 = unpackDepth16(texelFetch(tMap, clamp(base + ivec2(1, 0), ivec2(0), maxIdx), 0).rg);
    float d01 = unpackDepth16(texelFetch(tMap, clamp(base + ivec2(0, 1), ivec2(0), maxIdx), 0).rg);
    float d11 = unpackDepth16(texelFetch(tMap, clamp(base + ivec2(1, 1), ivec2(0), maxIdx), 0).rg);
    gl_FragColor = vec4(min(min(d00, d10), min(d01, d11)), max(max(d00, d10), max(d01, d11)), 0.0, 1.0);
  }
`;

// Level k+1: reduce 2x2 (min, max) cells from level k.
export const MINMAX_REDUCE_FRAG = `
  precision highp float;
  uniform sampler2D tMap;
  uniform vec2 uSrcSize;
  void main() {
    ivec2 base = ivec2(gl_FragCoord.xy) * 2;
    ivec2 maxIdx = ivec2(uSrcSize) - 1;
    vec2 v00 = texelFetch(tMap, clamp(base, ivec2(0), maxIdx), 0).rg;
    vec2 v10 = texelFetch(tMap, clamp(base + ivec2(1, 0), ivec2(0), maxIdx), 0).rg;
    vec2 v01 = texelFetch(tMap, clamp(base + ivec2(0, 1), ivec2(0), maxIdx), 0).rg;
    vec2 v11 = texelFetch(tMap, clamp(base + ivec2(1, 1), ivec2(0), maxIdx), 0).rg;
    gl_FragColor = vec4(min(min(v00.r, v10.r), min(v01.r, v11.r)), max(max(v00.g, v10.g), max(v01.g, v11.g)), 0.0, 1.0);
  }
`;

// Dilation: 3x3 neighbourhood min/max of a pyramid level so one read covers every texel within 2^k texels.
export const MINMAX_DILATE_FRAG = `
  precision highp float;
  uniform sampler2D tMap;
  uniform vec2 uSrcSize;
  void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    ivec2 maxIdx = ivec2(uSrcSize) - 1;
    float dmin = 1.0;
    float dmax = 0.0;
    for (int dy = -1; dy <= 1; dy++) {
      for (int dx = -1; dx <= 1; dx++) {
        vec2 v = texelFetch(tMap, clamp(p + ivec2(dx, dy), ivec2(0), maxIdx), 0).rg;
        dmin = min(dmin, v.r);
        dmax = max(dmax, v.g);
      }
    }
    gl_FragColor = vec4(dmin, dmax, 0.0, 1.0);
  }
`;
