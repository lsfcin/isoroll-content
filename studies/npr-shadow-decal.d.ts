export function createFloorClip(): {
    uniforms: {
        uFloor: {
            value: THREE.Vector4[];
        };
        uFloorTop: {
            value: any[];
        };
        uFloorN: {
            value: number;
        };
    };
    collect(scene: any): void;
};
export function tagFloorLevels(roots: any, groundAt: any): void;
export function decalParams(blend: any, bit: any): {
    side: number;
    depthWrite: boolean;
    toneMapped: boolean;
    blending: number;
    blendEquation: number;
    blendSrc: number;
    blendDst: number;
    blendEquationAlpha: number;
    blendSrcAlpha: number;
    blendDstAlpha: number;
    polygonOffset: boolean;
    polygonOffsetFactor: number;
    polygonOffsetUnits: number;
    stencilWrite: boolean;
    stencilFunc: number;
    stencilRef: any;
    stencilFuncMask: any;
    stencilWriteMask: any;
    stencilZPass: number;
};
export function ensureStencil(target: any): void;
export function drawOver(renderer: any, camera: any, layer: any, draw: any): void;
export function unculled(roots: any, draw: any): void;
export const STENCIL_SUN: 1;
export const STENCIL_PT: number[];
import * as THREE from './vendor/index.js';
