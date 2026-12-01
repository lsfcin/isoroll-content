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
    shcaster: string;
    shedge: string;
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
    let shcaster: string[];
    let shedge: string[];
}
