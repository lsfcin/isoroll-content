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
