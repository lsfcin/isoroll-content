export const ALPHA_CUT: 0.35;
export const ALPHA_DECLS: "\n  #ifdef ALPHA_CUTOUT\n  uniform sampler2D tAlbedo;\n  varying vec2 vUv;\n  #endif\n";
export const ALPHA_TEST: string;
export const DEPTH_PACK_VERT: "\n  varying vec2 vClipZW;\n  #ifdef ALPHA_CUTOUT\n  varying vec2 vUv;\n  #endif\n\n  void main() {\n    #ifdef ALPHA_CUTOUT\n    vUv = uv;\n    #endif\n\n    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n    vClipZW = clip.zw;\n    gl_Position = clip;\n  }\n";
export const DEPTH_PACK_FRAG: string;
export const EDGE_VERT: "\n  varying vec3 vViewNorm;\n  #ifdef ALPHA_CUTOUT\n  varying vec2 vUv;\n  #endif\n\n  void main() {\n    #ifdef ALPHA_CUTOUT\n    vUv = uv;\n    #endif\n\n    vViewNorm = normalize(normalMatrix * normal);\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n  }\n";
export const EDGE_FRAG: string;
export const FULLSCREEN_VERT: "\n  varying vec2 vUv;\n  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }\n";
export const MASK_FRAG: string;
