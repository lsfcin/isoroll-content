export function createPostPasses(targets: any, dummyTex: any, shared: any): {
    quadGeo: THREE.PlaneGeometry;
    orthoCam: THREE.OrthographicCamera;
    maskUniforms: {
        tEdge: {
            value: any;
        };
        tDepth: {
            value: any;
        };
        uTexel: {
            value: THREE.Vector2;
        };
        uDpr: {
            value: number;
        };
        uOutlineMode: {
            value: number;
        };
        uWorldOutline: {
            value: number;
        };
        uHierarchyOn: {
            value: number;
        };
        uSilBoost: {
            value: number;
        };
    };
    maskScene: THREE.Scene;
    maskMat: THREE.ShaderMaterial;
    compUniforms: {
        tBeauty: {
            value: any;
        };
        tMask: {
            value: any;
        };
        tBackdrop: {
            value: any;
        };
        uHasBackdrop: {
            value: number;
        };
        uGrainOn: {
            value: number;
        };
        uTime: {
            value: number;
        };
        uTexel: {
            value: THREE.Vector2;
        };
        uSkyTop: {
            value: THREE.Color;
        };
        uSkyBot: {
            value: THREE.Color;
        };
        uInkColor: any;
        uLineScale: {
            value: number;
        };
        uOutlineMode: {
            value: number;
        };
        uTintStrength: any;
        uWorldOutline: {
            value: number;
        };
        uDpr: {
            value: number;
        };
    };
    compScene: THREE.Scene;
    compMat: THREE.ShaderMaterial;
    fxaaUniforms: {
        tComp: {
            value: any;
        };
        uTexel: {
            value: THREE.Vector2;
        };
        uAaOn: {
            value: number;
        };
    };
    fxaaScene: THREE.Scene;
    fxaaMat: THREE.ShaderMaterial;
};
import * as THREE from './vendor/three.module.min.js';
