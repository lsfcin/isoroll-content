export const MAX_MINMAX_LEVEL: 5;
export function neededMinMaxLevel(shEdge: number, shRad: number): number;
export function createMinMaxPyramid(renderer: any): {
    supported: boolean;
    level: number;
    build(srcRT: THREE.WebGLRenderTarget, srcSize: number, level: number): {
        texture: THREE.Texture;
        size: number;
        level: number;
    } | null;
    dispose(): void;
};
import * as THREE from './vendor/index.js';
