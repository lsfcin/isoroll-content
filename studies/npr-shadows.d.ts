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
        uSunMap: {
            value: THREE.Vector4;
        };
        uDynMap: {
            value: THREE.Vector4;
        };
        uPtMap: {
            value: THREE.Vector4;
        };
        uShSize: {
            value: number;
        };
        tGround: {
            value: null;
        };
        uGroundOn: {
            value: number;
        };
        tPtDyn0: {
            value: null;
        };
        tPtDyn1: {
            value: null;
        };
        uPtDyn: {
            value: number;
        };
        uShSelf: {
            value: number;
        };
        uShEdge: {
            value: number;
        };
        uShFade: {
            value: THREE.Vector3;
        };
        uSunFade: {
            value: THREE.Vector3;
        };
        uSunBias: {
            value: number;
        };
        uDynBias: {
            value: THREE.Vector2;
        };
        uPtDynBias: {
            value: THREE.Vector2;
        };
    };
    ptRTs: THREE.WebGLRenderTarget[];
    ptDynRTs: THREE.WebGLRenderTarget[];
    ptCams: THREE.PerspectiveCamera[];
    draws: number;
    resize: (cssW: any) => void;
    render(scene: any, sunCam: any, opts: any): void;
    dispose(): void;
};
export const PT_SHADOW_SIZE: 512;
export const PT_LIGHT_RADIUS: 3.2;
export const SH_FLOOR_DEFAULT: 0.2;
export const SH_FADE_K_DEFAULT: 0.35;
export const SUN_FLOOR_DEFAULT: 0.4;
export const SUN_FADE_K_DEFAULT: 0.2;
export const SH_SIZE_DEFAULT: 0.8;
import * as THREE from './vendor/index.js';
