export function createToonStress({ scene, getTemplates, isWalkableAt, groundHeightAt, startPos, maxRadius }: {
    scene: THREE.Scene;
    getTemplates: (preset?: string) => { hero: THREE.Group | null; sentinel: THREE.Object3D | null };
    isWalkableAt: (x: number, z: number) => boolean;
    groundHeightAt: (x: number, z: number) => number;
    startPos: number[];
    maxRadius: number;
}): {
    update: (count: number, preset: string, timeStepped: number) => void;
    getRoots: () => THREE.Group[];
    getCount: () => number;
};
import * as THREE from './vendor/index.js';
