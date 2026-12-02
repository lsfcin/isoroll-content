// GLSL for the 12 fps line boil (inkboil): the composite reads the ink mask through a small screen-space offset that changes pose 12 times a second.
// Only the mask read moves, so the scene colours stay put and the line trembles like redrawn frames. No extra pass or texture.
export const INKBOIL_COMP = `
  uniform float uInkBoil; // inkboil: 0 off, 1 on
  uniform float uInkAmp;  // wobble amplitude in screen pixels

  float boilHash(vec2 p, float f) {
    return fract(sin(dot(p + f * vec2(37.17, 11.93), vec2(127.1, 311.7))) * 43758.5453);
  }
  // Value noise on a ~40 px grid, re-seeded per 1/12 s frame: neighbours move together, so the line wobbles in segments, not per pixel.
  vec2 inkBoilOffset(vec2 uv, vec2 texel) {
    float f = floor(uTime * 12.0 + 1e-3); // quantised time: frozen time gives one fixed pose
    vec2 p = uv / texel / 40.0;
    vec2 i = floor(p);
    vec2 w = smoothstep(0.0, 1.0, fract(p));
    vec2 n = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      float s = float(k) * 5.31;
      float a = boilHash(i + s, f), b = boilHash(i + vec2(1.0, 0.0) + s, f);
      float c = boilHash(i + vec2(0.0, 1.0) + s, f), d = boilHash(i + vec2(1.0, 1.0) + s, f);
      n[k] = mix(mix(a, b, w.x), mix(c, d, w.x), w.y) * 2.0 - 1.0;
    }
    return n * uInkAmp * texel;
  }
`;
