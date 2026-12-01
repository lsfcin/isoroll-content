export function createShadows(renderer: any): {
    uniforms: {
        tShadow: {
            value: null;
        };
        tDynShadow: {
            value: null;
        };
        uLightVP: {
            value: THREE.Matrix4;
        };
        uDynVP: {
            value: THREE.Matrix4;
        };
        uSunTexel: {
            value: THREE.Vector2;
        };
        uDynTexel: {
            value: THREE.Vector2;
        };
        uSunTexelWorld: {
            value: number;
        };
        uDynTexelWorld: {
            value: number;
        };
        uShDyn: {
            value: number;
        };
        uShSelf: {
            value: number;
        };
        uShPcf: {
            value: number;
        };
        uShBias: {
            value: number;
        };
        uShK: {
            value: THREE.Vector3;
        };
    };
    ptRTs: THREE.WebGLRenderTarget[];
    ptCams: THREE.PerspectiveCamera[];
    draws: number;
    resize: (cssW: any) => void;
    render(scene: any, sunCam: any, opts: any, shadowTint: any): void;
    dispose(): void;
};
export const PT_SHADOW_SIZE: 512;
import * as THREE from './vendor/index.js';
