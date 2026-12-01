export function createToonActors(scene: any, heroMat: any, sentinelMat: any, hullMat: any, pipeline?: null, onLoaded?: null): {
    updateActors: (x: any, y: any, z: any, heading: any, gait: any, weight: any, timeStepped: any, spellP: any, recoil?: number) => void;
    getSentinelPos: () => any;
    getRoots: () => THREE.Group[];
    setGuardianVisible(v: any): void;
    setActorMode(mode: any): void;
    setHeroPreset(key: any): void;
    setHitFlash(v: any): void;
};
import * as THREE from './vendor/index.js';
