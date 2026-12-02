// GLSL shared by both studies' shadow maps: one packed-depth tap, the Vogel disk, and the soft edge of Study #1 (shedge=soft in Study #2).

// One map read and the disk the filters spread their taps on. The depth is packed in two channels; the bias is in the map's normalised depth.
export const SHADOW_TAPS = `  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  // 1 = lit at depth z at one tap of map.
  float depthLit(sampler2D map, vec2 uv, float z, float bias) { return step(z - bias, unpackDepth16(texture2D(map, uv).rg)); }

  // Vogel disk tap i of n, turned by rot (phase 0: tap 0 is the centre; 0.5: even rings).
  vec2 vogelTap(int i, int n, float phase, float rot) {
    float a = float(i) * 2.399963 + rot;
    return vec2(cos(a), sin(a)) * sqrt((float(i) + phase) / float(n));
  }
`;

// Soft edge (Study #1's recipe): 12 Vogel taps over radiusTexels shadow texels, the disk turned per pixel by interleaved gradient noise.
// Needs SHADOW_TAPS and a fragment shader (gl_FragCoord).
export const SOFT_SHADOW = `  const int SOFT_TAPS = 12;

  float softRot() { return 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); } // per-pixel disk turn (interleaved gradient noise)

  float softShadowLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias, float radiusTexels) {
    float rot = softRot();
    float lit = 0.0;
    for (int i = 0; i < SOFT_TAPS; i++) lit += depthLit(map, uv + vogelTap(i, SOFT_TAPS, 0.5, rot) * radiusTexels * texel, z, bias);
    return smoothstep(0.0, 1.0, lit / float(SOFT_TAPS));
  }
`;
