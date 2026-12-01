// GLSL for the Study #2 anti-aliasing variants: FXAA (opaque or with alpha), the resolve/upscale pass, ink coverage and cel band width.

// FXAA over `tComp`. withAlpha: runs on the linear beauty before ink (alpha is coverage; edges detected on a sqrt-gamma luma).
export const fxaaFrag = withAlpha => `
  #define FXAA_ALPHA ${withAlpha ? 1 : 0}
  precision highp float;
  uniform sampler2D tComp;
  uniform vec2 uTexel;
  uniform float uAaOn;
  varying vec2 vUv;

  #if FXAA_ALPHA == 1
  float luma(vec4 c) { return dot(sqrt(max(c.rgb, vec3(0.0))), vec3(0.299, 0.587, 0.114)) + c.a * 0.5; }
  vec4 emit(vec4 c) { return c; }
  #else
  float luma(vec4 c) { return dot(c.rgb, vec3(0.299, 0.587, 0.114)); }
  vec4 emit(vec4 c) { return vec4(c.rgb, 1.0); }
  #endif

  void main() {
    vec4 cM = texture2D(tComp, vUv);
    if (uAaOn < 0.5) { gl_FragColor = emit(cM); return; }
    vec4 cNW = texture2D(tComp, vUv + vec2(-uTexel.x, uTexel.y));
    vec4 cNE = texture2D(tComp, vUv + vec2(uTexel.x, uTexel.y));
    vec4 cSW = texture2D(tComp, vUv + vec2(-uTexel.x, -uTexel.y));
    vec4 cSE = texture2D(tComp, vUv + vec2(uTexel.x, -uTexel.y));

    float lNW = luma(cNW), lNE = luma(cNE), lSW = luma(cSW), lSE = luma(cSE), lM = luma(cM);
    float lMin = min(lM, min(min(lNW, lNE), min(lSW, lSE)));
    float lMax = max(lM, max(max(lNW, lNE), max(lSW, lSE)));
    if (lMax - lMin < max(0.0312, lMax * 0.125)) { gl_FragColor = emit(cM); return; }

    vec2 dir = vec2(-((lNW + lNE) - (lSW + lSE)), (lNW + lSW) - (lNE + lSE));
    float dirReduce = max((lNW + lNE + lSW + lSE) * 0.03125, 0.0078125);
    float rcpMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
    dir = clamp(dir * rcpMin, vec2(-4.0), vec2(4.0)) * uTexel;

    vec4 rgbA = 0.5 * (texture2D(tComp, vUv + dir * (1.0 / 3.0 - 0.5)) +
                       texture2D(tComp, vUv + dir * (2.0 / 3.0 - 0.5)));
    vec4 rgbB = rgbA * 0.5 + 0.25 * (texture2D(tComp, vUv + dir * -0.5) +
                                     texture2D(tComp, vUv + dir * 0.5));
    float lB = luma(rgbB);
    gl_FragColor = emit((lB < lMin || lB > lMax) ? rgbA : rgbB);
  }
`;

// Last pass when the composite is not canvas-sized. Bigger (ss15): four bilinear taps a quarter canvas pixel off centre average it down.
// Smaller (rscale): one bilinear tap, or with uNearest the exact texel (chunky pixels).
export const RESOLVE_FRAG = `
  precision highp float;
  uniform sampler2D tComp;
  uniform vec2 uTexel; // texel of the composite
  uniform float uScale; // composite pixels per canvas pixel
  uniform float uNearest;
  varying vec2 vUv;
  void main() {
    if (uNearest > 0.5) { gl_FragColor = vec4(texelFetch(tComp, ivec2(vUv / uTexel), 0).rgb, 1.0); return; }
    if (uScale <= 1.0) { gl_FragColor = vec4(texture2D(tComp, vUv).rgb, 1.0); return; } // upscale: one bilinear tap
    vec2 o = uTexel * 0.25 * uScale;
    vec3 c = texture2D(tComp, vUv + vec2(-o.x, -o.y)).rgb + texture2D(tComp, vUv + vec2(o.x, -o.y)).rgb
           + texture2D(tComp, vUv + vec2(-o.x, o.y)).rgb + texture2D(tComp, vUv + vec2(o.x, o.y)).rgb;
    gl_FragColor = vec4(c * 0.25, 1.0);
  }
`;

// analytic ink: coverage from the linear mask, a smoothstep about half a pixel wide (fwidth) around the mid threshold.
export const INK_AA_FRAG = `
  uniform float uInkCov;
  float inkCoverage(float e, float lo, float hi) {
    float w = clamp(fwidth(e) * 0.5, 0.001, 0.3);
    float t = 0.5 * (lo + hi);
    return smoothstep(t - w, t + w, e);
  }
`;

// bandaa: cel band / shadow-edge half-width. 0 = today's clamped width, 1 = fwidth(x) * 0.75.
export const BAND_AA_FRAG = `  uniform float uBandAA;
  float bandWidth(float x) {
    return mix(clamp(fwidth(x) * 1.15, 0.008, 0.032), clamp(fwidth(x) * 0.75, 0.001, 0.5), uBandAA);
  }

`;
