export function createToonActors(scene: any, pipeline: any, onLoaded?: null): {
    updateActors: (x: any, y: any, z: any, heading: any, gait: any, weight: any, timeStepped: any, spellP: any, recoil?: number) => void;
    getSentinelPos: () => any;
    getRoots: () => THREE.Group[];
    setGuardianVisible(v: any): void;
    setHeroPreset(key: any): void;
    setHitFlash(v: any): void;
};
import * as THREE from './vendor/index.js';
