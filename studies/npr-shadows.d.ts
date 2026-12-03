export function createShadows(renderer: any): {
    uniforms: {
        tShadow: {
            value: null;
        };
        tDynShadow: {
            value: null;
        };
        tShadowMm: {
            value: null;
        };
        tDynShadowMm: {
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
        uSunMm: {
            value: THREE.Vector4;
        };
        uDynMm: {
            value: THREE.Vector4;
        };
        tPtDyn0: {
            value: null;
        };
        tPtDyn1: {
            value: null;
        };
        uPtDynLive: {
            value: THREE.Vector2;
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
        uShMm: {
            value: number;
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
        uShNoff: {
            value: number;
        };
        uPtBiasM: {
            value: number;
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
import * as THREE from './vendor/index.js';
