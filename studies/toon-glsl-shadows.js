// GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | soft | off).
import { SHADOW_TAPS, SOFT_SHADOW } from './npr-shadow-taps-glsl.js';

export const SHADOW_FRAG = `  uniform sampler2D tShadow;
  uniform sampler2D tDynShadow;
  uniform vec2 uSunTexel;
  uniform vec2 uDynTexel;
  uniform float uShSelf;
  uniform float uShRad; // shrad: radius of the soft edge's tap disk, in shadow texels (default 16, as in Study #1)
  uniform float uShEdge; // -1 off (no lookups), 0 hard, 1 soft (Study #1's)
  uniform float uNoSun; // debug, bench only: skip sun shadow lookups
  uniform vec4 uSunMap; // static sun map (z = uv per metre)
  uniform vec4 uDynMap; // actor sun map (z = uv per metre)
  uniform vec4 uPtMap; // brazier maps (perspective): x = far * near / (far - near), the normalised depth per metre is x / distance^2
  uniform float uSunBias; // depth bias per map, in normalised depth (set in JS from world metres and the map's depth range)
  uniform vec2 uDynBias; // actor sun map: (scenery receiver, actor receiver)
  uniform vec2 uPtDynBias; // brazier actor maps, metres: (scenery, actor)
  uniform float uPtBiasM; // brazier static maps, metres

${SHADOW_TAPS}${SOFT_SHADOW}
  // Hard sun edge: 5-tap cross at 1.15 texel, narrow smoothstep.
  float crossLit(sampler2D map, vec2 uv, float z, vec2 texel, float bias) {
    vec2 t = texel * 1.15;
    float lit = depthLit(map, uv, z, bias);
    const vec2 DIRS[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
    for (int i = 0; i < 4; i++) lit += depthLit(map, uv + DIRS[i] * t, z, bias);
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  // 1 = lit at depth z around uv, filtered by uShEdge. hardCross picks the hard variant: the sun's 5-tap cross or the brazier's single tap.
  float shadowEdge(sampler2D map, vec2 uv, float z, vec2 texel, float bias, bool hardCross) {
    if (uShEdge < -0.5) return 1.0; // off: measures what the map lookups cost (no shadow at all)
    if (uShEdge > 0.5) return softShadowLit(map, uv, z, texel, bias, uShRad);
    return hardCross ? crossLit(map, uv, z, texel, bias) : depthLit(map, uv, z, bias);
  }

  // A brazier map's bounds: outside them every brazier lookup reads as shadow (also a cleared actor map).
  bool outsideBrazierMap(vec4 clip) {
    if (clip.w <= 0.001) return true;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    return proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995;
  }

  // Brazier map: 1 = lit, 0 = shadow (also outside the map).
  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (outsideBrazierMap(clip)) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    return shadowEdge(map, proj.xy, proj.z, texel, bias, false);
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
  float sampleSunMap(sampler2D map, vec4 ms, vec4 clip, vec2 texel, float bias, float stroke) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    return shadowEdge(map, proj.xy + brushShadowOffset(ms.z, stroke), proj.z, texel, bias, true);
  }

  // Sun visibility: static scenery map, min'ed with the dynamic actor map (unless an actor skips self-shadow).
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN, float stroke) {
    if (uNoSun > 0.5) return 1.0;
    if (uShEdge < -0.5) return 1.0;
    float s = sampleSunMap(tShadow, uSunMap, sClip, uSunTexel, uSunBias, stroke);
    if (s == 0.0) return 0.0;
    float d = 1.0;
    float dynBias = uIsActor > 0.5 ? uDynBias.y : uDynBias.x;
    if (uIsActor < 0.5 || uShSelf > 0.5) d = sampleSunMap(tDynShadow, uDynMap, dClip, uDynTexel, dynBias, stroke);
    return min(s, d);
  }

`;
