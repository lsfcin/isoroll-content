export function createIllustrativePipeline(renderer: any): {
    createSurfaceMaterial: (isWater?: boolean) => THREE.ShaderMaterial;
    resize: (cssW: any, cssH: any, dpr: any) => void;
    applyPalette: (key: any) => void;
    render: (scene: any, camera: any, sunCam: any, opts: any) => number;
    dispose: () => void;
};
import * as THREE from './vendor/three.module.min.js';
