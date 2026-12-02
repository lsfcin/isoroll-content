export function createPass(quadGeo: any, uniforms: any, fragmentShader: any): {
    scene: THREE.Scene;
    mat: THREE.ShaderMaterial;
};
export function createPostPasses(targets: any, shared: any): {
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
        uOlGap: any;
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
        uOlGap: any;
        uOlK: any;
        uInkBoil: any;
        uInkAmp: any;
        uVignette: any;
        uVigAmt: any;
        tDepth: {
            value: any;
        };
        uSpecColor: any;
        uSunRim: any;
        uSunRimW: any;
        uSunScr: {
            value: THREE.Vector2;
        };
        tCloud: any;
        uSkyCloud: any;
        uCloudCover: any;
        uTime: any;
    };
    compScene: THREE.Scene;
    compMat: THREE.ShaderMaterial;
};
import * as THREE from './vendor/index.js';
