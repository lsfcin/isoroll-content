// GLSL shadow taps: the original packed-depth Vogel filter for both studies and the table filter for Study #2.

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

  // Early out: tap 0 (near the centre) and the 3 outermost taps are read first; when all 4 agree the pixel sits inside the light or the
  // shadow and the other 8 taps are skipped, so only edge pixels pay 12. A shadow thin enough to slip between those 4 covers under
  // half the disk, which the cel band cut drops anyway.
  float softShadowLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias, float radiusTexels) {
    float rot = softRot();
    vec2 r = radiusTexels * texel;
    float early = depthLit(map, uv + vogelTap(0, SOFT_TAPS, 0.5, rot) * r, z, bias);
    for (int i = SOFT_TAPS - 3; i < SOFT_TAPS; i++) early += depthLit(map, uv + vogelTap(i, SOFT_TAPS, 0.5, rot) * r, z, bias);
    if (early < 0.5 || early > 3.5) return early * 0.25;
    float lit = early;
    for (int i = 1; i < SOFT_TAPS - 3; i++) lit += depthLit(map, uv + vogelTap(i, SOFT_TAPS, 0.5, rot) * r, z, bias);
    return smoothstep(0.0, 1.0, lit / float(SOFT_TAPS));
  }
`;

// Study #2's table needs SHADOW_TAPS, SOFT_SHADOW and tDynShadowCmp.
export const TABLE_SHADOW = `  // vogelTap(i, 12, 0.5, 0.0), rounded at highp float precision.
  const vec2 VOGEL_OFFSETS[SOFT_TAPS] = vec2[SOFT_TAPS](
    vec2(0.204124153, 0.0),
    vec2(-0.260699183, 0.238821968),
    vec2(0.039903905, -0.454687834),
    vec2(0.328594953, 0.428593040),
    vec2(-0.603011549, -0.106663436),
    vec2(0.571224630, -0.363367289),
    vec2(-0.191062197, 0.710747421),
    vec2(-0.364380956, -0.701588631),
    vec2(0.790557384, 0.288707942),
    vec2(-0.822441697, 0.339494348),
    vec2(0.396469653, -0.847237766),
    vec2(0.292986274, 0.934073031)
  );

  bool hasShadowRotation = false;
  mat2 shadowRotation;

  // Sun and brazier maps share the same rotation within a fragment.
  mat2 tableShadowRotation() {
    if (!hasShadowRotation) {
      float rot = softRot();
      float c = cos(rot), s = sin(rot);
      shadowRotation = mat2(c, s, -s, c);
      hasShadowRotation = true;
    }
    return shadowRotation;
  }

  float shadowTap(sampler2D map, vec2 uv, float z, float bias, bool actorCompare) {
    if (actorCompare) return texture(tDynShadowCmp, vec3(uv, z - bias));
    return depthLit(map, uv, z, bias);
  }

  float tableShadowLit(sampler2D map, vec2 uv, float z, vec2 r, float bias, bool actorCompare) {
    mat2 turn = tableShadowRotation();
    float early = shadowTap(map, uv + turn * VOGEL_OFFSETS[0] * r, z, bias, actorCompare);
    for (int i = SOFT_TAPS - 3; i < SOFT_TAPS; i++) {
      early += shadowTap(map, uv + turn * VOGEL_OFFSETS[i] * r, z, bias, actorCompare);
    }
    if (early < 0.5 || early > 3.5) return early * 0.25;
    float lit = early;
    for (int i = 1; i < SOFT_TAPS - 3; i++) {
      lit += shadowTap(map, uv + turn * VOGEL_OFFSETS[i] * r, z, bias, actorCompare);
    }
    return smoothstep(0.0, 1.0, lit / float(SOFT_TAPS));
  }
`;
