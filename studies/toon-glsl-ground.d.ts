export const GROUND_HALF: 7;
export namespace GROUND_CAM {
    let y: number;
    let near: number;
    let far: number;
}
export const GROUND_LOOKUP: string;
export const GROUND_VERT: "\n  varying vec2 vUv;\n  void main() {\n    vUv = uv;\n    gl_Position = vec4(position.xy, 0.0, 1.0);\n  }\n";
export const GROUND_FRAG: string;
