// GLSL for wider ink at depth jumps (olgap): the mask pass packs the jump into its actor channel, the composite widens the line by it.
// Ink width = base * (1 + k * clamp(jump / ref, 0, 1)): a silhouette against far background grows, a crease inside one object stays thin.
// No extra pass or texture: the mask already reads the 2x2 depths, and the composite adds 4 exact-texel reads of the mask.

// Mask pass. g channel: non-actor 0..0.49 (jump), actor 0.51..1.0, so the actor test stays `g > 0.5` and the jump survives the 8-bit target.
export const OLGAP_MASK = `
  uniform float uOlGap; // olgap: 0 off, 1 on
  const float OLGAP_REF = 0.05; // depth jump (0..1 over the ortho near-far, 60 m) that counts as full: ~3 m, an actor against the floor behind it
  float olgapActorChannel(float actor, float d00, float d10, float d01, float d11) {
    if (uOlGap < 0.5) return actor;
    float jump = clamp(max(abs(d00 - d11), abs(d01 - d10)) / OLGAP_REF, 0.0, 1.0);
    return actor > 0.5 ? 0.51 + 0.49 * jump : 0.49 * jump;
  }
`;

// Composite pass. Reads the mask g channel the way the mask packed it.
export const OLGAP_COMP = `
  uniform float uOlGap;
  uniform float uOlK; // olgap strength k: 0.5 = the widest line is 1.5x the base line (1.5 px at line 1.00)
  float olgapActor(float g) { return uOlGap > 0.5 ? step(0.5, g) : g; }
  float olgapJump(float g) { return g > 0.5 ? (g - 0.51) / 0.49 : g / 0.49; }

  // Extra ink on a pixel next to an edge pixel: alpha = k/2 * edge * jump, so a 1 px line with jump 1 grows to 1 + k px.
  // The 4 neighbours are read at exact texel centres (the mask is bilinear: any other uv would blur the packed jump).
  float olgapInk(sampler2D tMask, vec2 uv, vec2 texel, float ink, inout vec2 tapUv, inout vec2 off, inout float actor) {
    vec2 pc = (floor(uv / texel) + 0.5) * texel;
    float best = 0.0;
    for (int i = 0; i < 4; i++) {
      vec2 dir = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
      vec2 u = clamp(pc + dir * texel, vec2(0.001), vec2(0.999));
      vec4 m = texture2D(tMask, u);
      float a = clamp(0.5 * uOlK * m.r * olgapJump(m.g), 0.0, 1.0);
      if (a > best && a > ink) { best = a; tapUv = u; off = m.ba; actor = step(0.5, m.g); }
    }
    return max(ink, best);
  }
`;
