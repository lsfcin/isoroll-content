export function buildV2Hero(heroRoot: any, heroMat: any, hullMat: any): {
    v2Hero: THREE.Group;
    hips: THREE.Group;
    head: THREE.Group;
    capePivot: THREE.Group;
    legs: THREE.Group[];
    arms: THREE.Group[];
};
export function buildV2Sentinel(scene: any, sentinelMat: any, hullMat: any): {
    sentinelRoot: THREE.Group;
    v2Sent: THREE.Group;
    baseSX: number;
    baseSZ: number;
};
import * as THREE from './vendor/index.js';
