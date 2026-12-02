// GLSL for the vignette (vignette=1): a two-band, ink-tinted frame darkening drawn in the composite, before the AA and resolve passes.
// It depends only on the frame uv, so ss15c, fxaa, off and rscale all see the same shape; the resolve pass just resamples it with the picture.
export const VIGNETTE_COMP = `
  uniform float uVignette; // vignette: 0 off, 1 on
  uniform float uVigAmt;   // strength 0..1: how far the outer band goes toward the ink colour

  // Ellipse fitted to the frame (0 at the centre, 1 at the corners), so a tall phone frame darkens like a wide one.
  // Two soft steps, not a smooth ramp: it reads as flat painted washes like the cel bands.
  float vignetteAmount(vec2 uv) {
    float d = length((uv - 0.5) * 1.41421356);
    float inner = smoothstep(0.56, 0.64, d);
    float outer = smoothstep(0.80, 0.88, d);
    return uVigAmt * (0.35 * inner + 0.65 * outer);
  }
`;
