// GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | soft | ch).
import { SHADOW_TAPS, SOFT_SHADOW } from './npr-shadow-taps-glsl.js';

// Contact-hardening chain, shared by the beauty pass and the ground bake: blocker search -> penumbra radius -> variable-radius PCF.
// A map is described by ms: orthographic (ms.y = 0) ms.x = depth range in m, ms.z = uv per metre; perspective (brazier) metres = ms.x / (ms.y - depth),
// a metre then spans 1 / (ms.w * distance) of uv. The penumbra radius grows with (receiver - blocker) depth along the light, so a contact stays crisp.
export const CH_CHAIN = `${SHADOW_TAPS}
  uniform float uShSize; // light size in m (shsize): how fast a shadow softens with blocker distance
  const float SH_MAX_M = 0.12; // widest penumbra radius in m, which is also the blocker search radius
  const float SH_SUN_DIST = 16.0; // notional distance in m of the sun's area light
  const float SH_PT_SIZE = 0.25; // a brazier flame is this fraction of the light size

  float depthMetres(vec4 ms, float d) { return ms.y > 0.0 ? ms.x / (ms.y - d) : ms.x * d; }

  float uvPerMetre(vec4 ms, float depthM) { return ms.y > 0.0 ? 1.0 / (ms.w * depthM) : ms.z; }

  // 1. Mean depth in m of the taps nearer the light than z by more than bias; -1 when none is.
  float blockerMetres(sampler2D map, vec4 ms, vec2 uv, float z, float bias, float radiusUv, int taps) {
    float sum = 0.0, count = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= taps) break;
      float d = unpackDepth16(texture2D(map, uv + vogelTap(i, taps, 0.0, 0.0) * radiusUv).rg);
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
      lit += depthLit(map, uv + vogelTap(i, taps, 0.5, 0.0) * radiusUv, z, bias);
    }
    return smoothstep(0.0, 1.0, lit / float(taps));
  }

  // 1 = lit. No blocker in the search: lit. The radius never drops under one shadow texel (anti-aliased contact).
  float chLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, int searchTaps, int filterTaps) {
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
  uniform float uShRad; // shrad: radius of the soft edge's tap disk, in shadow texels (default 16, as in Study #1)
  uniform float uShEdge; // -1 off (no lookups), 0 hard, 1 soft (Study #1's), 2 ch (contact-hardening)
  uniform vec4 uSunMap; // static sun map, as CH_CHAIN describes a map
  uniform vec4 uDynMap; // actor sun map
  uniform vec4 uPtMap; // brazier maps (perspective): x = far * near / (far - near), the normalised depth per metre is x / distance^2
  uniform float uSunBias; // depth bias per map, in normalised depth (set in JS from world metres and the map's depth range)
  uniform vec2 uDynBias; // actor sun map: (scenery receiver, actor receiver)
  uniform vec2 uPtDynBias; // brazier actor maps, metres: (scenery, actor)
  uniform float uPtBiasM; // brazier static maps, metres (< 0: the fixed 0.004 of shcast=back)

${CH_CHAIN}${SOFT_SHADOW}
  // Hard sun edge: 5-tap cross at 1.15 texel, narrow smoothstep.
  float crossLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias) {
    vec2 t = texel * 1.15;
    float lit = depthLit(map, uv, z, bias);
    const vec2 DIRS[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
    for (int i = 0; i < 4; i++) lit += depthLit(map, uv + DIRS[i] * t, z, bias);
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  // 1 = lit at depth z around uv, filtered by uShEdge. hardCross picks the hard variant: the sun's 5-tap cross or the brazier's single tap.
  // ch: 4 search taps (one on the centre) + 6 filter taps. ms describes the map (CH_CHAIN).
  float shadowEdge(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, bool hardCross) {
    if (uShEdge < -0.5) return 1.0; // off: measures what the map lookups cost (no shadow at all)
    if (uShEdge > 1.5) return chLit(map, ms, uv, z, texel, bias, 4, 6);
    if (uShEdge > 0.5) return softShadowLit(map, uv, z, texel, bias, uShRad);
    return hardCross ? crossLit(map, uv, z, texel, bias) : depthLit(map, uv, z, bias);
  }

  // Brazier map: 1 = lit, 0 = shadow (also outside the map).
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

  // Sun map: 1 = lit, also outside the map.
  float sampleSunMap(sampler2D map, vec4 ms, vec4 clip, vec2 texel, float bias) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    return shadowEdge(map, ms, proj.xy + brushShadowOffset(uvPerMetre(ms, 0.0)), proj.z, texel, bias, true);
  }

  // Sun visibility: static scenery map (under ch, a static receiver on the ground bake reads one texel instead), min'ed with the
  // dynamic actor map (unless an actor skips self-shadow).
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN) {
    if (uShEdge < -0.5) return 1.0;
    vec2 baked = uShEdge > 1.5 ? groundShadow(geoN) : vec2(1.0, 0.0);
    float s = baked.y > 0.5 ? baked.x : sampleSunMap(tShadow, uSunMap, sClip, uSunTexel, uSunBias);
    float d = 1.0;
    float dynBias = uIsActor > 0.5 ? uDynBias.y : uDynBias.x;
    if (uIsActor < 0.5 || uShSelf > 0.5) d = sampleSunMap(tDynShadow, uDynMap, dClip, uDynTexel, dynBias);
    return min(s, d);
  }

`;
