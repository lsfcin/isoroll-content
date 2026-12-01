export function createToonState(): {
    preset: string;
    actorMode: string;
    stageMode: string;
    normalMapOn: boolean;
    outlineMode: string;
    lineScale: number;
    worldOutline: number;
    tintStrength: number;
    bands: number;
    aa: string;
    rscale: string;
    rsup: string;
    hierarchyOn: boolean;
    proxyOn: boolean;
    proxyStrength: number;
    termOn: boolean;
    rimOn: boolean;
    specOn: boolean;
    localLightsOn: boolean;
    particlesOn: boolean;
    vfxMode: string;
    cadence12: boolean;
    showGuardian: boolean;
    autoPatrol: boolean;
    overhead: boolean;
    zoom: number;
    selfsh: string;
    shedge: string;
    shfade: string;
    shsize: 0.8;
    shfloor: 0.2;
    shfadek: 0.35;
    sunfade: string;
    sunfloor: 0.25;
    sunfadek: 0.25;
    yawshift: 22.5;
    yawtop: number;
};
export function applyQueryParams(qs: any, { state, sim, ui, actors, diorama, particles, stageWrap, triggerSpell }: {
    state: any;
    sim: any;
    ui: any;
    actors: any;
    diorama: any;
    particles: any;
    stageWrap: any;
    triggerSpell: any;
}): void;
export namespace SHADOW_PARAMS {
    let selfsh: string[];
    let shedge: string[];
    let shfade: string[];
    let sunfade: string[];
}
export namespace FLOOR_PARAMS {
    let floorbake: string[];
    let grassnm: string[];
}
export namespace SHFADE {
    let min: number;
    let max: number;
}
export namespace SHSIZE {
    let min_1: number;
    export { min_1 as min };
    let max_1: number;
    export { max_1 as max };
}
