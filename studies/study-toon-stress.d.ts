export function createToonStress({ scene, getTemplates, isWalkableAt, groundHeightAt, startPos, maxRadius }: {
    scene: any;
    getTemplates: any;
    isWalkableAt: any;
    groundHeightAt: any;
    startPos: any;
    maxRadius: any;
}): {
    update(count: any, preset: any, timeStepped: any): void;
    getRoots: () => THREE.Group[];
    getCount: () => number;
};
import * as THREE from './vendor/index.js';
