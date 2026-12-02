// GLSL for the sun-side rim (sunrim=0|lit), a hard bright band on sun-facing silhouette edges that uses beauty alpha passed by toon-glsl-post.js.
// A pixel is in the band when the pixel one band-width toward the sun on screen lies much deeper (a drop-off or the sky): that is a depth-difference
// rim, so flat boxes get it too (a normal-based rim cannot see their edges). The view-only rim (uRimOn) lights every edge facing the camera; this one
// needs the edge to face the sun. It reads the edge pass depth, so it is skipped when the ink passes are off. The composite has no lit term, so the beauty alpha carries it:
// 1.0 sun-lit, 254/255 in shadow (toon-glsl-beauty.js); any lower alpha (sky, antialiased edge, water fade) counts as lit. Modes: 0 off, 1 lit only.
export const SUNRIM_COMP = `
  uniform sampler2D tDepth;
  uniform vec3 uSpecColor;
  uniform vec2 uSunScr; // unit direction of the sun on screen (view-space xy), set per frame from the camera
  uniform float uSunRim; // 0 off, 1 only where sun-lit
  uniform float uSunRimW; // band width in pixels (slider)
  vec3 sunRimComp(vec3 col, vec2 uv, vec2 step1, float a) {
    if (a > 0.99 && a < 0.998) return col;
    float d0 = texture2D(tDepth, uv).r;
    float d1 = texture2D(tDepth, uv + uSunScr * uSunRimW * step1).r;
    float band = smoothstep(0.011, 0.024, d1 - d0); // same depth jump the ink mask calls an edge (toon-glsl-gbuffer.js)
    return mix(col, max(col, uSpecColor), band);
  }
`;
