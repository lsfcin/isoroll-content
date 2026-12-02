export const COMP_FLAT_FRAG: "\n  precision highp float;\n  uniform sampler2D tBeauty;\n  varying vec2 vUv;\n  \n  vec3 toSRGB(vec3 c) {\n    vec3 x = clamp(c, 0.0, 1.0);\n    return mix(x * 12.92, 1.055 * pow(x, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), x));\n  }\n\n  void main() {\n    gl_FragColor = vec4(toSRGB(texture2D(tBeauty, vUv).rgb), 1.0);\n  }\n";
export const COMP_FRAG: string;
