export function buildPartMesh(material: any, objId: any, buildFn: any, isShadowCaster?: boolean): THREE.Mesh;
export function groundHeightAt(x: any, z: any): number;
export function isWaterAt(x: any, z: any): boolean;
export function isWalkableAt(x: any, z: any): boolean;
export function buildIllustrativeScene(scene: any, surfaceMat: any, waterMat: any): {
    setPalette: (key: any) => void;
    update: (timeStepped: any) => void;
};
import * as THREE from './vendor/three.module.min.js';
