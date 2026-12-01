export function createToonPipeline(renderer: any): {
    createSurfaceMaterial: (opts?: {}) => THREE.ShaderMaterial;
    createHullMaterial: () => THREE.ShaderMaterial;
    resize: (cssW: any, cssH: any, dpr: any) => void;
    applyPalette: (key: any) => void;
    setLightPositions: (positions: any) => void;
    setBackdropTexture: (tex: any) => void;
    getSharedUniforms: () => any;
    getShadowDraws: () => number;
    render: (scene: any, camera: any, sunCam: any, opts: any) => any;
    dispose: () => void;
};
import * as THREE from './vendor/index.js';
