// GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | aa | soft | ch | pcss).
const SOFT_TAPS = 12, SOFT_TAPS_NOISE = 6; // soft edge: Vogel disk of 12 taps (6 when shnoise turns the disk per pixel) over uShRad shadow texels

// The shadow fade law, ONE for the sun and the braziers (maps and projected actor shadows): opacity goes from 1 at contact down to `floorOp` exactly
// at a blocker-receiver gap of `reach` m, log-like (G0 = reach: gently log, dark at contact, at the floor by reach), never under the floor.
export const FADE_LAW = `  const float SH_FADE_EPS = 0.03; // contact gap in m that stays fully dark
  float fadeLaw(float gap, float floorOp, float reach) {
    float g0 = reach;
    float t = log(1.0 + max(0.0, gap - SH_FADE_EPS) / g0) / log(1.0 + reach / g0);
    return 1.0 - (1.0 - floorOp) * clamp(t, 0.0, 1.0);
  }`;

// Contact-hardening chain, shared by the beauty pass and the ground bake: blocker search -> penumbra radius -> variable-radius PCF.
// A map is described by ms: orthographic (ms.y = 0) ms.x = depth range in m, ms.z = uv per metre; perspective (brazier) metres = ms.x / (ms.y - depth),
// a metre then spans 1 / (ms.w * distance) of uv. The penumbra radius grows with (receiver - blocker) depth along the light, so a contact stays crisp.
export const PCSS_CHAIN = `  uniform float uShSize; // light size in m (shsize): how fast a shadow softens with blocker distance
  const float SH_MAX_M = 0.12; // widest penumbra radius in m, which is also the blocker search radius
  const float SH_SUN_DIST = 16.0; // notional distance in m of the sun's area light
  const float SH_PT_SIZE = 0.25; // a brazier flame is this fraction of the light size

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  // One map read: (1 = lit, the packed depth read).
  vec2 depthTap(sampler2D map, vec2 uv, float z, float bias) {
    float d = unpackDepth16(texture2D(map, uv).rg);
    return vec2(step(z - bias, d), d);
  }

  float depthLit(sampler2D map, vec2 uv, float z, float bias) { return depthTap(map, uv, z, bias).x; }

  float depthMetres(vec4 ms, float d) { return ms.y > 0.0 ? ms.x / (ms.y - d) : ms.x * d; }

  float uvPerMetre(vec4 ms, float depthM) { return ms.y > 0.0 ? 1.0 / (ms.w * depthM) : ms.z; }

  // shnoise: the whole tap disk is turned per pixel by interleaved gradient noise (a fixed pattern, so a frozen frame is stable);
  // the bands it trades for noise are what the 1 px ink and the AA resolve hide. The ground bake never sets uShNoise: it stays 0 there.
  uniform float uShNoise;
  float shRotation() {
    return uShNoise > 0.5 ? 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) : 0.0;
  }

  // Vogel disk tap i of n (phase 0: tap 0 is the centre; 0.5: even rings).
  vec2 vogel(int i, int n, float phase) {
    float a = float(i) * 2.399963 + shRotation();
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

  // (1 = lit, blocker depth in m or -1 when none). No blocker in the search: lit. The radius never drops under one shadow texel (anti-aliased contact).
  vec2 pcssLitBlocker(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, int searchTaps, int filterTaps) {
    float receiverM = depthMetres(ms, z);
    float perMetre = uvPerMetre(ms, receiverM);
    float blockerM = blockerMetres(map, ms, uv, z, bias, SH_MAX_M * perMetre, searchTaps);
    if (blockerM < 0.0) return vec2(1.0, -1.0);
    float radiusUv = max(penumbraMetres(ms, receiverM, blockerM) * perMetre, texel.x);
    return vec2(pcfLit(map, uv, z, bias, radiusUv, filterTaps), blockerM);
  }

  float pcssLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, int searchTaps, int filterTaps) {
    return pcssLitBlocker(map, ms, uv, z, texel, bias, searchTaps, filterTaps).x;
  }

  ${FADE_LAW}
  // Opacity of a shadow whose blocker is at blockerM (-1: none, opacity 1). The gap starts after the depth bias (converted to m) and a contact
  // epsilon, so a contact shadow stays full. bias is in the map's normalised depth.
  float fadeOpacity(vec4 ms, float blockerM, float z, float bias, float floorOp, float reach) {
    if (blockerM < 0.0) return 1.0;
    float receiverM = depthMetres(ms, z);
    float biasM = ms.y > 0.0 ? bias * receiverM * receiverM / ms.x : bias * ms.x;
    return fadeLaw(receiverM - blockerM - biasM, floorOp, reach);
  }
`;

export const SHADOW_FRAG = `  uniform sampler2D tShadow;
  uniform sampler2D tDynShadow;
  uniform vec2 uSunTexel;
  uniform vec2 uDynTexel;
  uniform float uShSelf;
  uniform float uShRad; // shrad: radius of the soft edge's tap disk, in shadow texels (default 2.5)
  uniform float uShEdge; // 0 hard, 1 aa, 2 soft, 3 ch (contact-hardening lite), 4 pcss (full)
  uniform vec4 uSunMap; // static sun map, as PCSS_CHAIN describes a map
  uniform vec4 uDynMap; // actor sun map
  uniform vec4 uPtMap; // brazier maps (perspective): x = far * near / (far - near), the normalised depth per metre is x / distance^2
  uniform float uSunBias; // depth bias per map, in normalised depth (set in JS from world metres and the map's depth range)
  uniform vec2 uDynBias; // actor sun map: (scenery receiver, actor receiver)
  uniform vec2 uPtDynBias; // brazier actor maps, metres: (scenery, actor)
  uniform vec3 uShFade; // brazier fade (shfade, shfloor, shreach): (on, faintest opacity, gap in m where it is reached)
  uniform vec3 uSunFade; // the same for both sun maps and the ground bake (sunfade, sunfloor, sunreach)

${PCSS_CHAIN}
  // Blocker bookkeeping over taps: acc = (sum of the occluded taps' packed depth, their count); the mean is turned into metres once.
  void blockerAdd(vec2 tap, inout vec2 acc) { acc += (1.0 - tap.x) * vec2(tap.y, 1.0); }

  float blockerMean(vec4 ms, vec2 acc) { return acc.y > 0.0 ? depthMetres(ms, acc.x / acc.y) : -1.0; }

  // Hard sun edge: 5-tap cross at 1.15 texel, narrow smoothstep. Returns (lit, mean blocker depth in m or -1) like aaLit.
  vec2 crossLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias) {
    vec2 t = texel * 1.15, acc = vec2(0.0), tap = depthTap(map, uv, z, bias);
    float lit = tap.x;
    blockerAdd(tap, acc);
    const vec2 DIRS[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
    for (int i = 0; i < 4; i++) {
      tap = depthTap(map, uv + DIRS[i] * t, z, bias);
      lit += tap.x;
      blockerAdd(tap, acc);
    }
    return vec2(smoothstep(0.32, 0.68, lit / 5.0), blockerMean(ms, acc));
  }

  // Anti-aliased edge: hardware-style bilinear weights over the 2x2 texels around uv (the maps are nearest-filtered packed depth),
  // then a smoothstep about one screen pixel wide around the 0.5 contour: smooth stair-steps, still a crisp toon edge.
  // Returns (lit, mean blocker depth in m or -1) like pcssLitBlocker; the taps are the ones that make lit.
  vec2 aaLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias) {
    vec2 f = uv / texel - 0.5;
    vec2 w = f - floor(f);
    vec2 base = (floor(f) + 0.5) * texel;
    vec2 a = depthTap(map, base, z, bias);
    vec2 b = depthTap(map, base + vec2(texel.x, 0.0), z, bias);
    vec2 c = depthTap(map, base + vec2(0.0, texel.y), z, bias);
    vec2 d = depthTap(map, base + texel, z, bias);
    float lit = mix(mix(a.x, b.x, w.x), mix(c.x, d.x, w.x), w.y);
    float width = clamp(fwidth(lit) * 0.5, 0.03, 0.5);
    vec2 acc = vec2(0.0);
    blockerAdd(a, acc); blockerAdd(b, acc); blockerAdd(c, acc); blockerAdd(d, acc);
    return vec2(smoothstep(0.5 - width, 0.5 + width, lit), blockerMean(ms, acc));
  }

  // Soft edge: ${SOFT_TAPS} taps (${SOFT_TAPS_NOISE} with shnoise) over uShRad texels, linear falloff.
  vec2 softLit(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias) {
    int n = uShNoise > 0.5 ? ${SOFT_TAPS_NOISE} : ${SOFT_TAPS};
    float lit = 0.0;
    vec2 acc = vec2(0.0);
    for (int i = 0; i < ${SOFT_TAPS}; i++) {
      if (i >= n) break;
      vec2 tap = depthTap(map, uv + vogel(i, n, 0.5) * uShRad * texel, z, bias);
      lit += tap.x;
      blockerAdd(tap, acc);
    }
    return vec2(smoothstep(0.0, 1.0, lit / float(n)), blockerMean(ms, acc));
  }

  // 1 = lit at depth z around uv, filtered by uShEdge. hardCross picks the hard variant: the sun's 5-tap cross or the brazier's single tap.
  // ch: 4 search taps (one on the centre) + 6 filter taps; pcss: 16 + 16. ms describes the map (PCSS_CHAIN).
  // The same taps also give the blocker depth in m (-1: none), for the fades: no extra reads.
  vec2 shadowEdgeBlocker(sampler2D map, vec4 ms, vec2 uv, float z, vec2 texel, float bias, bool hardCross) {
    if (uShEdge > 3.5) return pcssLitBlocker(map, ms, uv, z, texel, bias, 16, 16);
    if (uShEdge > 2.5) return pcssLitBlocker(map, ms, uv, z, texel, bias, 4, 6);
    if (uShEdge > 1.5) return softLit(map, ms, uv, z, texel, bias);
    if (uShEdge > 0.5) return aaLit(map, ms, uv, z, texel, bias);
    if (hardCross) return crossLit(map, ms, uv, z, texel, bias);
    vec2 tap = depthTap(map, uv, z, bias);
    return vec2(tap.x, tap.x < 0.5 ? depthMetres(ms, tap.y) : -1.0);
  }

  // Brazier map: 1 = lit, 0 = shadow (also outside the map), between: a faded or filtered shadow.
  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (clip.w <= 0.001) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 0.0;
    vec2 litBlocker = shadowEdgeBlocker(map, uPtMap, proj.xy, proj.z, texel, bias, false);
    return uShFade.x > 0.5 ? 1.0 - fadeOpacity(uPtMap, litBlocker.y, proj.z, bias, uShFade.y, uShFade.z) * (1.0 - litBlocker.x) : litBlocker.x;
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

  // Sun map: (lit, shadow opacity); lit = 1 also outside the map. The beauty pass keeps the lit part binary-ish and fades the shadow after
  // its cel bands (gSunShade), because the bands cut at a visibility of ~0.28: a visibility folded with the opacity would only vanish.
  vec2 sampleSunMap(sampler2D map, vec4 ms, vec4 clip, vec2 texel, float bias) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return vec2(1.0);
    vec2 litBlocker = shadowEdgeBlocker(map, ms, proj.xy + brushShadowOffset(uvPerMetre(ms, 0.0)), proj.z, texel, bias, true);
    return vec2(litBlocker.x, uSunFade.x > 0.5 ? fadeOpacity(ms, litBlocker.y, proj.z, bias, uSunFade.y, uSunFade.z) : 1.0);
  }

  float gSunShade = 1.0; // how much of the sun map's shadow shows (1 = all; set by sampleSunShadow, read by the cel bands)

  // Sun visibility: static scenery map (under ch, a static receiver on the ground bake reads one texel instead), min'ed with the
  // dynamic actor map (unless an actor skips self-shadow). Also sets gSunShade: the darker of the two maps' faded shadows, as a share of
  // the lit part's darkness (1 with the fade off).
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN) {
    vec3 baked = uShEdge > 2.5 && uShEdge < 3.5 ? groundShadow(geoN) : vec3(1.0, 0.0, 1.0);
    vec2 s = baked.y > 0.5 ? baked.xz : sampleSunMap(tShadow, uSunMap, sClip, uSunTexel, uSunBias);
    vec2 d = vec2(1.0);
    float dynBias = uIsActor > 0.5 ? uDynBias.y : uDynBias.x;
    if (uIsActor < 0.5 || uShSelf > 0.5) d = sampleSunMap(tDynShadow, uDynMap, dClip, uDynTexel, dynBias);
    float lit = min(s.x, d.x);
    gSunShade = lit < 1.0 ? max((1.0 - s.x) * s.y, (1.0 - d.x) * d.y) / (1.0 - lit) : 1.0;
    return lit;
  }

`;
