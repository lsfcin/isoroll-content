export function buildToonScene(scene: any, surfaceMat: any, stageMats?: {}): {
    setPalette: (key: any) => void;
    update: (timeStepped: any, orbit?: boolean) => THREE.Vector3[];
};
import * as THREE from './vendor/index.js';
