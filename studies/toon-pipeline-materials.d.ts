export function createSharedUniforms(shadow: any): {
    tShadow: {
        value: any;
    };
    tPtShadow0: {
        value: any;
    };
    tPtShadow1: {
        value: any;
    };
    uInkCrush: {
        value: number;
    };
    uShadowTexel: {
        value: THREE.Vector2;
    };
    uPtShadowTexel: {
        value: THREE.Vector2;
    };
    uLightVP: {
        value: THREE.Matrix4;
    };
    uPtVP0: {
        value: THREE.Matrix4;
    };
    uPtVP1: {
        value: THREE.Matrix4;
    };
    uSunDir: {
        value: THREE.Vector3;
    };
    uViewDir: {
        value: THREE.Vector3;
    };
    uLitTint: {
        value: THREE.Color;
    };
    uMidTint: {
        value: THREE.Color;
    };
    uShadowTint: {
        value: THREE.Color;
    };
    uBounceTint: {
        value: THREE.Color;
    };
    uTermColor: {
        value: THREE.Color;
    };
    uRimColor: {
        value: THREE.Color;
    };
    uRimThresh: {
        value: number;
    };
    uSpecColor: {
        value: THREE.Color;
    };
    uWaterColor: {
        value: THREE.Color;
    };
    uWaterFoam: {
        value: THREE.Color;
    };
    uInkColor: {
        value: THREE.Color;
    };
    uPtPos0: {
        value: THREE.Vector3;
    };
    uPtPos1: {
        value: THREE.Vector3;
    };
    uPtCol0: {
        value: THREE.Color;
    };
    uPtCol1: {
        value: THREE.Color;
    };
    uPtRad: {
        value: number;
    };
    uPtLightStrength: {
        value: number;
    };
    uNormalOn: {
        value: number;
    };
    uBands: {
        value: number;
    };
    uProxyStrength: {
        value: number;
    };
    uTermOn: {
        value: number;
    };
    uRimOn: {
        value: number;
    };
    uSpecOn: {
        value: number;
    };
    uLocalLightsOn: {
        value: number;
    };
    uHullWorldWidth: {
        value: number;
    };
    uTintStrength: {
        value: number;
    };
    uTime: {
        value: number;
    };
};
export function createDepthMaterial(): THREE.ShaderMaterial;
export function createEdgeMatCache(): {
    edgeMats: Map<any, any>;
    getEdgeMat: (objId: any, doubleSide?: boolean) => any;
};
export function createSurfaceMaterialFactory(shared: any, dummyTex: any): (opts?: {}) => THREE.ShaderMaterial;
export function createHullMaterialFactory(shared: any): () => THREE.ShaderMaterial;
import * as THREE from './vendor/three.module.min.js';
