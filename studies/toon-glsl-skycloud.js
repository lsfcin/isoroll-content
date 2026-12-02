// GLSL spliced into the composite pass: toon clouds painted over the sky colour from one read of the precomputed cloud mask.
export const SKYCLOUD_GLSL = `
  uniform sampler2D tCloud;
  uniform float uSkyCloud;
  uniform float uCloudCover; // covered fraction of the sky, 0-1 (the mask is histogram-flat)
  uniform float uTime;

  // Lit top and shaded underside are both derived from the sky, so every palette gets clouds in its own key.
  vec3 skyWithClouds(vec3 sky, vec2 uv) {
    float aspect = uTexel.y / uTexel.x;
    vec2 cuv = vec2(uv.x * aspect * 0.9 + uTime * 0.004, uv.y * 1.8 + 0.13); // square texels (tile is 2:1), drifting right
    vec2 m = texture2D(tCloud, cuv).rg;
    float thr = 1.0 - uCloudCover;
    float e = max(fwidth(m.r) * 0.75, 1e-4); // crisp cel edge, one pixel wide
    float body = smoothstep(thr - e, thr + e, m.r);
    float under = 1.0 - smoothstep(thr - e, thr + e, m.g); // the lower neighbour is clear: the belly of the cloud

    float lum = dot(sky, vec3(0.3, 0.6, 0.1));
    float lift = mix(0.03, 0.5, smoothstep(0.0, 0.15, lum)) * (1.0 - 0.6 * lum);
    vec3 lit = mix(sky, vec3(1.0), lift);
    vec3 shade = mix(sky * 0.8, uSkyTop, 0.35);
    return mix(sky, mix(lit, shade, under), body);
  }
`;
