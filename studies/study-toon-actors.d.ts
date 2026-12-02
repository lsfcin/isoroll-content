export function poseHeroParts(parts: any, preset: any, gait: any, weight: any, timeStepped: any, spellP?: number): void;
export function poseSentinelParts(parts: any, timeStepped: any): void;
export function createToonActors(scene: any, pipeline: any, onLoaded?: null): {
    updateActors: (x: any, y: any, z: any, heading: any, gait: any, weight: any, timeStepped: any, spellP: any, recoil?: number) => void;
    getSentinelPos: () => any;
    getRoots: () => THREE.Group[];
    getTemplates: (preset?: string) => { hero: THREE.Group | null; sentinel: THREE.Object3D | null };
    setGuardianVisible(v: any): void;
    setHeroPreset(key: any): void;
    setHitFlash(v: any): void;
};
import * as THREE from './vendor/index.js';
