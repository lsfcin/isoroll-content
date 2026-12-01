// GLSL for the Study #2 look options: soft light (lightsoft, bandsoft) and the shadow-band style (shstyle = flat | dots | brush, dotpitch).
// Declares their uniforms; read by the sun-map lookup, the brazier light and the cel bands. Every option off = today's flat, hard-edged look.
export const STYLE_FRAG = `  uniform float uLightSoft; // lightsoft: 1 = soft terminator (cel bands and brazier facing cut cross over uBandSoft) and a smooth brazier pool
  uniform float uBandSoft; // bandsoft: half-width of that crossing, in N.L units
  uniform float uShStyle; // shstyle: 0 flat, 1 dots (halftone), 2 brush (stroke-noise threshold)
  uniform float uStylePitch; // dotpitch: halftone cell in m

  const float SUN_SOFT_MIN = 0.04; // narrowest soft terminator: the real sun's 0.27 deg would read as the hard step it replaces
  const float BRUSH_LIGHT = 0.35; // brush: the band threshold wobbles by up to +-this/2 of N.L
  const float BRUSH_SHADOW_M = 0.035; // brush: the sun-map lookup wobbles by up to +-this many metres

  // Two world coordinates of a surface point: xz on ground (up-facing), else the plane across the normal's dominant axis (no swim under rotation).
  vec2 surfaceUv(vec3 p, vec3 n) {
    vec3 a = abs(n);
    if (a.y >= a.x && a.y >= a.z) return p.xz;
    return a.x > a.z ? p.zy : p.xy;
  }

  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

  // Stroke noise 0..1: value noise stretched along one world direction (strokes ~0.7 m long, ~0.1 m wide); one procedural tap.
  float strokeNoise(vec2 uv) {
    vec2 q = vec2(0.866 * uv.x - 0.5 * uv.y, 0.5 * uv.x + 0.866 * uv.y) * vec2(1.4, 10.0);
    vec2 i = floor(q), u = smoothstep(0.0, 1.0, fract(q));
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  float surfaceStroke() { return strokeNoise(surfaceUv(vWorldPos, normalize(vGeoNorm))); }

  // Brush: shifts the sun-map lookup by a stroke, so a shadow edge follows strokes too (uvPerMetre: the map's uv span of a metre).
  vec2 brushShadowOffset(float uvPerMetre) {
    return uShStyle > 1.5 ? vec2(0.7071) * (surfaceStroke() - 0.5) * 2.0 * BRUSH_SHADOW_M * uvPerMetre : vec2(0.0);
  }

  // Halftone mask (1 = ink): dots on a 45 degree lattice of pitch uStylePitch m in surface space; the dot grows with the shade amount
  // (0 none, 1 solid: its radius reaches the cell corner plus the anti-aliasing width, so no pinholes).
  float halftone(float shade, vec2 uv) {
    vec2 q = vec2(uv.x + uv.y, uv.y - uv.x) * 0.7071 / uStylePitch;
    float d = length(fract(q) - 0.5);
    float w = clamp(fwidth(d), 0.01, 0.2);
    float r = (0.7071 + 2.0 * w) * sqrt(clamp(shade, 0.0, 1.0));
    return (1.0 - smoothstep(r - w, r + w, d)) * smoothstep(0.0, 0.04, shade);
  }

  float bandStep(float L, float edge, float fw) { return smoothstep(edge - fw, edge + fw, L); }

  // Half-width of a band edge at light L: the screen-pixel anti-aliasing, or with lightsoft the soft terminator (never under SUN_SOFT_MIN).
  float bandWidth(float L) {
    float aa = clamp(fwidth(L) * 1.15, 0.008, 0.032);
    return uLightSoft > 0.5 ? max(uBandSoft, SUN_SOFT_MIN) : aa;
  }

  // The lit share across the shadow/lit band edge at light L, drawn in the shadow style. flat: the step. dots: halftone whose dot size
  // is the shade amount (solid at the shadow's L = -0.32, gone past the edge). brush: the step with its threshold moved by one stroke.
  float shadeCut(float L, float edge, float fw) {
    if (uShStyle < 0.5) return bandStep(L, edge, fw);
    if (uShStyle < 1.5) {
      float shade = 1.0 - smoothstep(-0.32, edge + 0.45, L);
      return 1.0 - halftone(shade, surfaceUv(vWorldPos, normalize(vGeoNorm)));
    }
    return bandStep(L + (surfaceStroke() - 0.5) * BRUSH_LIGHT, edge, fw);
  }

`;
