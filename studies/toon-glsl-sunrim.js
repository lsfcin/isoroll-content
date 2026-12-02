// GLSL for the sun-side rim (sunrim=1|dim|lit), in the composite (reads tBeauty of toon-glsl-post.js): a hard bright band on a silhouette edge, only where the sun is on that side.
// A pixel is in the band when the pixel one band-width toward the sun on screen lies much deeper (a drop-off or the sky): that is a depth-difference
// rim, so flat boxes get it too (a normal-based rim cannot see their edges). The view-only rim (uRimOn) lights every edge facing the camera; this one
// needs the edge to face the sun. It reads the edge pass depth, so it is skipped when the ink passes are off. The composite has no lit term, so the beauty alpha carries it:
// 1.0 sun-lit, 254/255 in shadow (toon-glsl-beauty.js); any lower alpha (sky, antialiased edge, water fade) counts as lit. Modes: 1 always, 2 dim (30% in shadow), 3 lit only.
export const SUNRIM_COMP = `
  uniform sampler2D tDepth;
  uniform vec3 uSpecColor;
  uniform vec2 uSunScr; // unit direction of the sun on screen (view-space xy), set per frame from the camera
  uniform float uSunRim; // 0 off, 1 always, 2 dim in shadow, 3 only where sun-lit
  uniform float uSunRimW; // band width in pixels (slider)
  vec3 sunRimComp(vec3 col, vec2 uv, vec2 step1) {
    float d0 = texture2D(tDepth, uv).r;
    float d1 = texture2D(tDepth, uv + uSunScr * uSunRimW * step1).r;
    float band = smoothstep(0.011, 0.024, d1 - d0); // same depth jump the ink mask calls an edge (toon-glsl-gbuffer.js)
    float a = texture2D(tBeauty, uv).a; // flag on the near-side pixel itself
    float shadowed = (a > 0.99 && a < 0.998) ? 1.0 : 0.0;
    band *= uSunRim < 1.5 ? 1.0 : uSunRim < 2.5 ? 1.0 - 0.7 * shadowed : 1.0 - shadowed;
    return mix(col, max(col, uSpecColor), band);
  }
`;
