// GLSL for the Study #2 sun-shadow sampling: static scenery map, dynamic actor map, 5-tap cross PCF and a constant bias.
export const SHADOW_FRAG = `  uniform sampler2D tShadow;
  uniform sampler2D tDynShadow;
  uniform vec2 uSunTexel;
  uniform vec2 uDynTexel;
  uniform float uShDyn;
  uniform float uShSelf;

  float unpackDepth16(vec2 rg) { return rg.r + rg.g / 255.0; }

  float sampleBinaryShadow(sampler2D map, vec2 texel, vec4 clip, float bias) {
    if (clip.w <= 0.001) return 0.0;
    vec3 proj = clip.xyz / clip.w * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 0.0;
    return step(proj.z - bias, unpackDepth16(texture2D(map, proj.xy).rg));
  }

  float depthLit(sampler2D map, vec2 uv, float z, float bias) {
    return step(z - bias, unpackDepth16(texture2D(map, uv).rg));
  }

  // 1 = lit: 5-tap cross at 1.15 texel, narrow smoothstep.
  float sampleSunMap(sampler2D map, vec4 clip, vec2 texel, float bias) {
    vec3 proj = clip.xyz / max(clip.w, 0.0001) * 0.5 + 0.5;
    if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.99) return 1.0;
    float lit = 0.0;
    vec2 t = texel * 1.15;
    lit += depthLit(map, proj.xy, proj.z, bias);
    lit += depthLit(map, proj.xy + vec2(t.x, 0.0), proj.z, bias);
    lit += depthLit(map, proj.xy - vec2(t.x, 0.0), proj.z, bias);
    lit += depthLit(map, proj.xy + vec2(0.0, t.y), proj.z, bias);
    lit += depthLit(map, proj.xy - vec2(0.0, t.y), proj.z, bias);
    return smoothstep(0.32, 0.68, lit / 5.0);
  }

  // Sun visibility: static scenery map, min'ed with the dynamic actor map when it is active.
  float sampleSunShadow(vec4 sClip, vec4 dClip, vec3 geoN) {
    const float bias = 0.0022;
    float lit = sampleSunMap(tShadow, sClip, uSunTexel, bias);
    if (uShDyn > 0.5 && (uIsActor < 0.5 || uShSelf > 0.5)) lit = min(lit, sampleSunMap(tDynShadow, dClip, uDynTexel, bias));
    return lit;
  }

`;
