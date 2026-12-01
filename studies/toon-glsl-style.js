// GLSL for the Study #2 shadow-band style (shstyle = flat | dots | brush, dotpitch) and the cel band edges.
// Declares their uniforms; read by the sun-map lookup and the cel bands. flat = today's hard-edged look.
export const STYLE_FRAG = `  uniform float uShStyle; // shstyle: 0 flat, 1 dots (halftone), 2 brush (stroke-noise threshold)
  uniform float uStylePitch; // dotpitch: halftone cell in m
  varying vec3 vObjPos; // mesh-local position, in metres (see withObjectSpace)
  varying vec3 vObjNorm; // mesh-local normal

  const float BRUSH_LIGHT = 0.35; // brush: the band threshold wobbles by up to +-this/2 of N.L
  const float BRUSH_SHARP = 8.0; // brush on actors: triplanar weight exponent (high = one plane per face)
  const float BRUSH_ACTOR_SCALE = 0.4; // brush on actors: stroke size (and sun-map wobble) relative to scenery's
  const float BRUSH_GRADIENT = 0.5; // brush on actors: N.L change per metre from which a face counts as curved (full wobble); under it a face keeps proportionally less
  const float BRUSH_SHADOW_M = 0.035; // brush: the sun-map lookup wobbles by up to +-this many metres

  // Two world coordinates of a surface point: xz on ground (up-facing), else the plane across the normal's dominant axis (no swim under rotation).
  vec2 surfaceUv(vec3 p, vec3 n) {
    vec3 a = abs(n);
    if (a.y >= a.x && a.y >= a.z) return p.xz;
    return a.x > a.z ? p.zy : p.xy;
  }

  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

  // Stroke noise 0..1: value noise stretched along one direction (strokes ~0.7 m long, ~0.1 m wide times scale); one procedural tap.
  float strokeNoise(vec2 uv, float scale) {
    vec2 q = vec2(0.866 * uv.x - 0.5 * uv.y, 0.5 * uv.x + 0.866 * uv.y) * vec2(1.4, 10.0) / scale;
    vec2 i = floor(q), u = smoothstep(0.0, 1.0, fract(q));
    return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x), mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
  }

  // Actors: triplanar in the mesh's own space (metres), so the strokes ride the body as it moves and turns and a face of any
  // orientation reads in its own plane, never sheared. Scenery: the world plane of surfaceUv, as it always was.
  float surfaceStroke() {
    if (uIsActor < 0.5) return strokeNoise(surfaceUv(vWorldPos, normalize(vGeoNorm)), 1.0);
    vec3 w = pow(abs(normalize(vObjNorm)), vec3(BRUSH_SHARP));
    w /= w.x + w.y + w.z;
    return w.x * strokeNoise(vObjPos.zy + 3.7, BRUSH_ACTOR_SCALE) + w.y * strokeNoise(vObjPos.xz + 11.3, BRUSH_ACTOR_SCALE)
         + w.z * strokeNoise(vObjPos.xy + 23.9, BRUSH_ACTOR_SCALE);
  }

  // Brush: shifts the sun-map lookup by a stroke, so a shadow edge follows strokes too (uvPerMetre: the map's uv span of a metre).
  vec2 brushShadowOffset(float uvPerMetre) {
    return uShStyle > 1.5 ? vec2(0.7071) * (surfaceStroke() - 0.5) * 2.0 * BRUSH_SHADOW_M * (uIsActor > 0.5 ? BRUSH_ACTOR_SCALE : 1.0) * uvPerMetre : vec2(0.0);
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

  // Brush: signed wobble of the band threshold. On an actor the wobble is 0 where N.L does not change across the surface (a flat face
  // would flip as one blotch): there the band has no edge to break up, and grows to full where N.L bends (round parts, tilted bevels).
  float brushWobble(float L) {
    float amp = BRUSH_LIGHT;
    if (uIsActor > 0.5) amp *= smoothstep(0.0, BRUSH_GRADIENT, fwidth(L) / max(length(fwidth(vWorldPos)), 0.0001));
    return (surfaceStroke() - 0.5) * amp;
  }

  float bandStep(float L, float edge, float fw) { return smoothstep(edge - fw, edge + fw, L); }

  // Half-width of a band edge at light L: the screen-pixel anti-aliasing.
  float bandWidth(float L) { return clamp(fwidth(L) * 1.15, 0.008, 0.032); }

  // The lit share across the shadow/lit band edge at light L, drawn in the shadow style. flat: the step. dots: halftone whose dot size
  // is the shade amount (solid at the shadow's L = -0.32, gone past the edge). brush: the step with its threshold moved by one stroke.
  float shadeCut(float L, float edge, float fw) {
    if (uShStyle < 0.5) return bandStep(L, edge, fw);
    if (uShStyle < 1.5) {
      float shade = 1.0 - smoothstep(-0.32, edge + 0.45, L);
      return 1.0 - halftone(shade, surfaceUv(vWorldPos, normalize(vGeoNorm)));
    }
    return bandStep(L + brushWobble(L), edge, fw);
  }

`;

// The vertex side of vObjPos / vObjNorm: patches the beauty vertex shader (throws when its anchors moved).
export function withObjectSpace(vert) {
  const MAIN = 'void main() {', WORLD = 'vWorldPos = wp.xyz;';
  if (!vert.includes(MAIN) || !vert.includes(WORLD)) throw new Error('withObjectSpace: beauty vertex shader anchors not found');
  return vert.replace(MAIN, 'varying vec3 vObjPos;\n  varying vec3 vObjNorm;\n  ' + MAIN)
    .replace(WORLD, WORLD + `
    vObjPos = position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vObjNorm = normal;`);
}
