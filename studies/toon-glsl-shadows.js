// GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | aa | soft).
const SOFT_TAPS = 12, SOFT_RADIUS = 2.5; // soft edge: Vogel disk of 12 taps over 2.5 shadow texels
const softOffsets = Array.from({ length: SOFT_TAPS }, (_, i) => {
  const r = SOFT_RADIUS * Math.sqrt((i + 0.5) / SOFT_TAPS), a = i * 2.399963;
  return `vec2(${(r * Math.cos(a)).toFixed(4)}, ${(r * Math.sin(a)).toFixed(4)})`;
}).join(',\n    ');

export const SHADOW_FRAG = `  uniform sampler2D tShadow;
  uniform sampler2D tDynShadow;
  uniform vec2 uSunTexel;
  uniform vec2 uDynTexel;
  uniform float uShSelf;
  uniform float uShEdge; // 0 hard, 1 aa, 2 soft
  uniform float uSunBias; // depth bias per map, in normalised depth (set in JS from world metres and the map's depth range)
  uniform vec2 uDynBias; // actor sun map: (scenery receiver, actor receiver)
  uniform vec2 uPtDynBias; // brazier actor maps, metres: (scenery, actor)
  uniform float uPtDepthK; // brazier cameras: normalised depth per metre at distance d is uPtDepthK / (d * d)

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float depthLit(sampler2D map, vec2 uv, float z, float bias) {
    return step(z - bias, unpackDepth16(texture2D(map, uv).rg));
  }

  // Hard sun edge: 5-tap cross at 1.15 texel, narrow smoothstep.
  float crossLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias) {
    vec2 t = texel * 1.15;
    float lit = depthLit(map, uv, z, bias);
    lit += depthLit(map, uv + vec2(t.x, 0.0), z, bias);
    lit += depthLit(map, uv - vec2(t.x, 0.0), z, bias);
    lit += depthLit(map, uv + vec2(0.0, t.y), z, bias);
    lit += depthLit(map, uv - vec2(0.0, t.y), z, bias);
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  // Anti-aliased edge: hardware-style bilinear weights over the 2x2 texels around uv (the maps are nearest-filtered packed depth),
  // then a smoothstep about one screen pixel wide around the 0.5 contour: smooth stair-steps, still a crisp toon edge.
  float aaLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias) {
    vec2 f = uv / texel - 0.5;
    vec2 w = f - floor(f);
    vec2 base = (floor(f) + 0.5) * texel;
    float a = depthLit(map, base, z, bias);
    float b = depthLit(map, base + vec2(texel.x, 0.0), z, bias);
    float c = depthLit(map, base + vec2(0.0, texel.y), z, bias);
    float d = depthLit(map, base + texel, z, bias);
    float lit = mix(mix(a, b, w.x), mix(c, d, w.x), w.y);
    float width = clamp(fwidth(lit) * 0.5, 0.03, 0.5);
    return smoothstep(0.5 - width, 0.5 + width, lit);
  }

  // Soft edge: ${SOFT_TAPS} taps over ${SOFT_RADIUS} texels, linear falloff.
  float softLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias) {
    const vec2 OFFSETS[${SOFT_TAPS}] = vec2[${SOFT_TAPS}](
    ${softOffsets});
    float lit = 0.0;
    for (int i = 0; i < ${SOFT_TAPS}; i++) lit += depthLit(map, uv + OFFSETS[i] * texel, z, bias);
    return smoothstep(0.0, 1.0, lit / ${SOFT_TAPS}.0);
  }

  // 1 = lit at depth z around uv, filtered by uShEdge. hardCross picks the hard variant: the sun's 5-tap cross or the brazier's single tap.
  float shadowEdge(sampler2D map, vec2 uv, float z, vec2 texel, float bias, bool hardCross) {
    if (uShEdge > 1.5) return softLit(map, uv, z, texel, bias);
    if (uShEdge > 0.5) return aaLit(map, uv, z, texel, bias);
    return hardCross ? crossLit(map, uv, z, texel, bias) : depthLit(map, uv, z, bias);
  }

  // Brazier map: 0 = shadow (also outside the map).
  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (clip.w <= 0.001) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 0.0;
    return shadowEdge(map, proj.xy, proj.z, texel, bias, false);
  }

  // Bias in metres as the normalised depth of a brazier map (perspective: depth is not linear, w is the distance from the light).
  float perspectiveBias(float metres, vec4 clip) {
    return metres * uPtDepthK / max(clip.w * clip.w, 0.0001);
  }

  // Brazier actor map: scenery is never in it, so only an actor receiving its own shadow needs more than an epsilon.
  float sampleBrazierActors(sampler2D map, vec4 clip) {
    float metres = uIsActor > 0.5 ? uPtDynBias.y : uPtDynBias.x;
    return sampleBinaryShadow(map, uPtShadowTexel, clip, perspectiveBias(metres, clip));
  }

  // Sun map: 1 = lit (also outside the map).
  float sampleSunMap(sampler2D map, vec4 clip, vec2 texel, float bias) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    return shadowEdge(map, proj.xy, proj.z, texel, bias, true);
  }

  // Sun visibility: static scenery map, min'ed with the dynamic actor map (unless an actor skips self-shadow).
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN) {
    float lit = sampleSunMap(tShadow, sClip, uSunTexel, uSunBias);
    float dynBias = uIsActor > 0.5 ? uDynBias.y : uDynBias.x;
    if (uIsActor < 0.5 || uShSelf > 0.5) lit = min(lit, sampleSunMap(tDynShadow, dClip, uDynTexel, dynBias));
    return lit;
  }

`;
