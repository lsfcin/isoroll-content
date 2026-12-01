export function createToonState(): any;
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
export const DOCK_ROWS: ({
    key: any;
    group: string;
    options: any;
} | {
    key: any;
    group: string;
    label: any;
    min: any;
    max: any;
    def: any;
    when: any;
    unit: string;
})[];
export const TOGGLES: ({
    key: any;
    group: string;
    options: any;
} | {
    key: any;
    group: string;
    label: any;
    min: any;
    max: any;
    def: any;
    when: any;
    unit: string;
})[];
export const SLIDERS: ({
    key: any;
    group: string;
    options: any;
} | {
    key: any;
    group: string;
    label: any;
    min: any;
    max: any;
    def: any;
    when: any;
    unit: string;
})[];
export namespace FLOOR_PARAMS {
    let floorbake: string[];
    let grassnm: string[];
}
