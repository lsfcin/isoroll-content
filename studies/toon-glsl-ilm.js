// GLSL for per-vertex ILM (ilm=1): a per-vertex bias on the sun N.L before the cel band, so creases drop into shadow sooner and protruding parts stay lit.
// vIlm (-1 crease .. +1 protruding, 0 neutral) comes from the vertex shader: the baked aAo (occluded = shadow sooner) plus aIlm (cavity measured on GLB actors, toon-glb-ilm.js).
export const ILM_FRAG = `  uniform float uIlmOn; // ilm: 0 off, 1 on
  uniform float uIlmAmt; // ilmamt: N.L shift at |vIlm| = 1; the cel edge sits at 0.05, so 0.3 moves a crease's edge by ~17 deg
  varying float vIlm;
  float ilmShift() { return uIlmOn * uIlmAmt * vIlm; }

`;
