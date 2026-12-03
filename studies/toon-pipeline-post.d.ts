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
        uOutlineOn: {
            value: number;
        };
        uTintStrength: {
            value: number;
        };
        uDpr: {
            value: number;
        };
        uOlGap: any;
        uOlK: any;
        uVignette: any;
        uVigAmt: any;
        tDepth: {
            value: any;
        };
        uSpecColor: {
            value: THREE.Color;
        };
        uSunRim: any;
        uSunRimW: any;
        uSunScr: {
            value: THREE.Vector2;
        };
        tInkTiles: {
            value: null;
        };
        uInkTiles: {
            value: number;
        };
        uTileGrid: {
            value: THREE.Vector2;
        };
    };
    compScene: THREE.Scene;
    compMat: THREE.ShaderMaterial;
    compFlatMat: THREE.ShaderMaterial;
    inkTiles: {
        enabled: boolean;
        render: (rig: any, timed: any, outlineOn: any) => boolean;
        dispose: () => void;
    };
};
import * as THREE from './vendor/index.js';
