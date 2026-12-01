export function createIllustrativeActors(scene: any, actorMat: any): {
    updateActors: (x: any, y: any, z: any, heading: any, gait: any, weight: any, timeStepped: any, spellP: any) => void;
    setGuardianVisible(v: any): void;
};
export function createGraphicVfx(scene: any): {
    setPalette(key: any): void;
    update(active: any, progress: any, x: any, y: any, z: any, heading: any): void;
};
