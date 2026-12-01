export function buildToonMesh(material: any, hullMaterial: any, objId: any, buildFn: any, isShadowCaster?: boolean): THREE.Mesh;
export function groundHeightAt(x: any, z: any, stageMode?: string, preset?: string): number;
export function isWaterAt(x: any, z: any, stageMode?: string): boolean;
export function isWalkableAt(x: any, z: any, stageMode?: string, preset?: string): boolean;
export function buildToonScene(scene: any, surfaceMat: any, waterMat: any, stageMats?: {}): {
    setPalette: (key: any) => void;
    setStageMode: (mode: any) => void;
    update: (timeStepped: any) => void;
};
export function createAmbientParticles(scene: any): {
    setPalette(key: any): void;
    setVisible(v: any): void;
    update(time60: any): void;
};
export const LIGHT_POSITIONS: THREE.Vector3[];
import * as THREE from './vendor/three.module.min.js';
