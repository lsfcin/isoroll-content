// GLSL for the Study #2 brush shadow-band style (brushworld, brushactor) and the cel band edges.
// Declares their uniforms; read by the sun-map lookup and the cel bands. 0 = flat hard-edged look, 1 = full brush strokes.
export const STYLE_FRAG = `  uniform float uBrushWorld; // brushworld: brush strength on scenery, 0..1
  uniform float uBrushActor; // brushactor: brush strength on actors, 0..1
  uniform float uBandSoft; // bandsoft: width of the cel band edge, 0 = pixel-sharp (bandWidth)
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

  float brushAmt() { return mix(uBrushWorld, uBrushActor, uIsActor); }

  // Brush: shifts the sun-map lookup by a stroke, so a shadow edge follows strokes too (uvPerMetre: the map's uv span of a metre).
  vec2 brushShadowOffset(float uvPerMetre) {
    float a = brushAmt();
    if (a < 0.001) return vec2(0.0);
    return vec2(0.7071) * (surfaceStroke() - 0.5) * 2.0 * BRUSH_SHADOW_M * (uIsActor > 0.5 ? BRUSH_ACTOR_SCALE : 1.0) * uvPerMetre * a;
  }

  // Brush: signed wobble of the band threshold. On an actor the wobble is 0 where N.L does not change across the surface (a flat face
  // would flip as one blotch): there the band has no edge to break up, and grows to full where N.L bends (round parts, tilted bevels).
  float brushWobble(float L) {
    float a = brushAmt();
    if (a < 0.001) return 0.0;
    float amp = BRUSH_LIGHT * a;
    if (uIsActor > 0.5) amp *= smoothstep(0.0, BRUSH_GRADIENT, fwidth(L) / max(length(fwidth(vWorldPos)), 0.0001));
    return (surfaceStroke() - 0.5) * amp;
  }

  float bandStep(float L, float edge, float fw) { return smoothstep(edge - fw, edge + fw, L); }

  // Half-width of a band edge at light L: the screen-pixel anti-aliasing.
  // bandsoft (uBandSoft 0..1) widens it to up to 0.25 of N.L: a soft terminator, an A/B against the soft cast-shadow edge.
  float bandWidth(float L) { return max(clamp(fwidth(L) * 1.15, 0.008, 0.032), uBandSoft * 0.25); }

  // The lit share across the shadow/lit band edge at light L: the step with its threshold moved by one stroke scaled by brushAmt().
  float shadeCut(float L, float edge, float fw) {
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
