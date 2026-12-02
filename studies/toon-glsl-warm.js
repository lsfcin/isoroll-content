// GLSL for the Study #2 warm cast shadow (shwarm, shwarmamt): a shadow cast by another object takes a warmer hue than the form shadow.
// Declares its uniforms; read by the cel bands' shadow colour (toon-glsl-beauty.js). Off = the shade colour untouched.
export const WARM_FRAG = `  uniform float uShWarm; // shwarm: 0 off, 1 on
  uniform float uShWarmAmt; // shwarmamt: 0..1, how far a cast shadow's hue moves toward orange

  // Cast-shadow share of a surface: occluded from the sun (1 - shEff) while its own N.L still faces the light. A face turned
  // away from the sun is form shadow, so this is 0 there (the painters' rule: only the cast part is warmed).
  float castShare(float shEff, float ndotl) { return (1.0 - shEff) * smoothstep(-0.08, 0.12, ndotl); }

  // The shade colour with its hue moved toward red-orange and a little more saturated, at the same luma, so readability keeps its value.
  vec3 warmShade(vec3 shade, float castW) {
    float a = uShWarm * uShWarmAmt * castW;
    if (a <= 0.0) return shade;
    const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
    float y = dot(shade, LUMA);
    vec3 w = shade * vec3(1.0 + 0.9 * a, 1.0 + 0.1 * a, 1.0 - 0.7 * a);
    w *= y / max(dot(w, LUMA), 0.0001);
    return max(mix(vec3(y), w, 1.0 + 0.4 * a), vec3(0.0));
  }

`;
