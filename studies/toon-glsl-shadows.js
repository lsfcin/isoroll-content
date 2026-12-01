// GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | aa | soft | ch | pcss).
const SOFT_TAPS = 12, SOFT_RADIUS = 2.5; // soft edge: Vogel disk of 12 taps over 2.5 shadow texels
const softOffsets = Array.from({ length: SOFT_TAPS }, (_, i) => {
  const r = SOFT_RADIUS * Math.sqrt((i + 0.5) / SOFT_TAPS), a = i * 2.399963;
  return `vec2(${(r * Math.cos(a)).toFixed(4)}, ${(r * Math.sin(a)).toFixed(4)})`;
}).join(',\n    ');

// Contact-hardening chain, shared by the beauty pass and the ground bake: blocker search -> penumbra radius -> variable-radius PCF.
// A map is described by ms: orthographic (ms.y = 0) ms.x = depth range in m, ms.z = uv per metre; perspective (brazier) metres = ms.x / (ms.y - depth),
// a metre then spans 1 / (ms.w * distance) of uv. The penumbra radius grows with (receiver - blocker) depth along the light, so a contact stays crisp.
export const PCSS_CHAIN = `  uniform float uShSize; // light size in m (shsize): how fast a shadow softens with blocker distance
  const float SH_MAX_M = 0.12; // widest penumbra radius in m, which is also the blocker search radius
  const float SH_SUN_DIST = 16.0; // notional distance in m of the sun's area light
  const float SH_PT_SIZE = 0.25; // a brazier flame is this fraction of the light size

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float depthLit(sampler2D map, vec2 uv, float z, float bias) {
    return step(z - bias, unpackDepth16(texture2D(map, uv).rg));
  }

  float depthMetres(vec4 ms, float d) { return ms.y > 0.0 ? ms.x / (ms.y - d) : ms.x * d; }

  float uvPerMetre(vec4 ms, float depthM) { return ms.y > 0.0 ? 1.0 / (ms.w * depthM) : ms.z; }

  // Vogel disk tap i of n (phase 0: tap 0 is the centre; 0.5: even rings).
  vec2 vogel(int i, int n, float phase) {
    float a = float(i) * 2.399963;
    return vec2(cos(a), sin(a)) * sqrt((float(i) + phase) / float(n));
  }

  // 1. Mean depth in m of the taps nearer the light than z by more than bias; -1 when none is.
  float blockerMetres(sampler2D map, vec4 ms, vec2 uv, float z, float bias, float radiusUv, int taps) {
    float sum = 0.0, count = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= taps) break;
      float d = unpackDepth16(texture2D(map, uv + vogel(i, taps, 0.0) * radiusUv).rg);
      if (d <= z - bias) { sum += depthMetres(ms, d); count += 1.0; }
    }
    return count > 0.0 ? sum / count : -1.0;
  }

  // 2. Penumbra radius in m: (receiver - blocker) depth times the light's angular size, clamped.
  float penumbraMetres(vec4 ms, float receiverM, float blockerM) {
    float spread = ms.y > 0.0 ? uShSize * SH_PT_SIZE / blockerM : uShSize / SH_SUN_DIST;
    return min(0.5 * (receiverM - blockerM) * spread, SH_MAX_M);
  }

  // 3. Lit fraction over a Vogel disk of the given uv radius.
  float pcfLit(sampler2D map, vec2 uv, float z, float bias, float radiusUv, int taps) {
    float lit = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= taps) break;
      lit += depthLit(map, uv + vogel(i, taps, 0.5) * radiusUv, z, bias);
    }
    return smoothstep(0.0, 1.0, lit / float(taps));
  }

  // 1 = lit. No blocker in the search: lit. The radius never drops under one shadow texel (anti-aliased contact).
  float pcssLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, int searchTaps, int filterTaps) {
    float receiverM = depthMetres(ms, z);
    float perMetre = uvPerMetre(ms, receiverM);
    float blockerM = blockerMetres(map, ms, uv, z, bias, SH_MAX_M * perMetre, searchTaps);
    if (blockerM < 0.0) return 1.0;
    float radiusUv = max(penumbraMetres(ms, receiverM, blockerM) * perMetre, texel.x);
    return pcfLit(map, uv, z, bias, radiusUv, filterTaps);
  }

`;

export const SHADOW_FRAG = `  uniform sampler2D tShadow;
  uniform sampler2D tDynShadow;
  uniform vec2 uSunTexel;
  uniform vec2 uDynTexel;
  uniform float uShSelf;
  uniform float uShEdge; // 0 hard, 1 aa, 2 soft, 3 ch (contact-hardening lite), 4 pcss (full)
  uniform vec4 uSunMap; // static sun map, as PCSS_CHAIN describes a map
  uniform vec4 uDynMap; // actor sun map
  uniform vec4 uPtMap; // brazier maps (perspective): x = far * near / (far - near), the normalised depth per metre is x / distance^2
  uniform float uSunBias; // depth bias per map, in normalised depth (set in JS from world metres and the map's depth range)
  uniform vec2 uDynBias; // actor sun map: (scenery receiver, actor receiver)
  uniform vec2 uPtDynBias; // brazier actor maps, metres: (scenery, actor)

${PCSS_CHAIN}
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
  // ch: 4 search taps (one on the centre) + 6 filter taps; pcss: 16 + 16. ms describes the map (PCSS_CHAIN).
  float shadowEdge(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, bool hardCross) {
    if (uShEdge > 3.5) return pcssLit(map, ms, uv, z, texel, bias, 16, 16);
    if (uShEdge > 2.5) return pcssLit(map, ms, uv, z, texel, bias, 4, 6);
    if (uShEdge > 1.5) return softLit(map, uv, z, texel, bias);
    if (uShEdge > 0.5) return aaLit(map, uv, z, texel, bias);
    return hardCross ? crossLit(map, uv, z, texel, bias) : depthLit(map, uv, z, bias);
  }

  // Brazier map: 0 = shadow (also outside the map).
  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (clip.w <= 0.001) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 0.0;
    return shadowEdge(map, uPtMap, proj.xy, proj.z, texel, bias, false);
  }

  // Bias in metres as the normalised depth of a brazier map (perspective: depth is not linear, w is the distance from the light).
  float perspectiveBias(float metres, vec4 clip) {
    return metres * uPtMap.x / max(clip.w * clip.w, 0.0001);
  }

  // Brazier actor map: scenery is never in it, so only an actor receiving its own shadow needs more than an epsilon.
  float sampleBrazierActors(sampler2D map, vec4 clip) {
    float metres = uIsActor > 0.5 ? uPtDynBias.y : uPtDynBias.x;
    return sampleBinaryShadow(map, uPtShadowTexel, clip, perspectiveBias(metres, clip));
  }

  // Sun map: 1 = lit (also outside the map).
  float sampleSunMap(sampler2D map, vec4 ms, vec4 clip, vec2 texel, float bias) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    return shadowEdge(map, ms, proj.xy, proj.z, texel, bias, true);
  }

  // Sun visibility: static scenery map (under ch, a static receiver on the ground bake reads one texel instead), min'ed with the
  // dynamic actor map (unless an actor skips self-shadow).
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN) {
    vec2 baked = uShEdge > 2.5 && uShEdge < 3.5 ? groundShadow(geoN) : vec2(1.0, 0.0);
    float lit = baked.y > 0.5 ? baked.x : sampleSunMap(tShadow, uSunMap, sClip, uSunTexel, uSunBias);
    float dynBias = uIsActor > 0.5 ? uDynBias.y : uDynBias.x;
    if (uIsActor < 0.5 || uShSelf > 0.5) lit = min(lit, sampleSunMap(tDynShadow, uDynMap, dClip, uDynTexel, dynBias));
    return lit;
  }

`;
