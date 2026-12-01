export function createToonActors(scene: any, heroMat: any, sentinelMat: any, hullMat: any, pipeline?: null, onLoaded?: null): {
    updateActors: (x: any, y: any, z: any, heading: any, gait: any, weight: any, timeStepped: any, spellP: any, recoil?: number) => void;
    getSentinelPos: () => any;
    setGuardianVisible(v: any): void;
    setActorMode(mode: any): void;
    setHeroPreset(key: any): void;
    setHitFlash(v: any): void;
};
export function createToonVfx(scene: any): {
    setPalette(key: any): void;
    update(active: any, progress: any, mode: any, x: any, y: any, z: any, heading: any): {
        hitFlash: number;
        hitstopActive: boolean;
        shakeX: number;
        shakeY: number;
        recoil: number;
    };
};
