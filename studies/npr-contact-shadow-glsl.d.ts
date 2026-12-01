export const MASK_VERT: "\n  varying float vY;\n  #ifdef ALPHA_CUTOUT\n  varying vec2 vUv;\n  #endif\n  void main() {\n    #ifdef ALPHA_CUTOUT\n    vUv = uv;\n    #endif\n    vec4 w = modelMatrix * vec4(position, 1.0);\n    vY = w.y;\n    gl_Position = projectionMatrix * viewMatrix * w;\n  }\n";
export const MASK_FRAG: string;
export const BLIT_VERT: "\n  varying vec2 vUv;\n  void main() {\n    vUv = position.xy * 0.5 + 0.5;\n    gl_Position = vec4(position.xy, 0.0, 1.0);\n  }\n";
export const BLUR_FRAG: string;
export const DECAL_VERT: "\n  varying vec3 vFloorPos;\n  void main() {\n    vFloorPos = (modelMatrix * vec4(position, 1.0)).xyz;\n    gl_Position = projectionMatrix * viewMatrix * vec4(vFloorPos, 1.0);\n  }\n";
export const DECAL_FRAG: string;
