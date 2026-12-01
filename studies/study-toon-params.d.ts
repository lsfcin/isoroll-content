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
    bandaa: string;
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
    shmode: string;
    selfsh: string;
    shcaster: string;
    yawshift: 22.5;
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
    let shmode: string[];
    let selfsh: string[];
    let shcaster: string[];
}
