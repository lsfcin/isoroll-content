export function createToonState(): any;
export function applyQueryParams(qs: any, { state, sim, ui, actors, particles, stageWrap, triggerSpell }: {
    state: any;
    sim: any;
    ui: any;
    actors: any;
    particles: any;
    stageWrap: any;
    triggerSpell: any;
}): void;
export const DOCK_ROWS: ({
    key: any;
    group: any;
    options: any;
} | {
    key: any;
    group: any;
    label: any;
    min: any;
    max: any;
    def: any;
    when: () => boolean;
    unit: string;
})[];
export const TOGGLES: ({
    key: any;
    group: any;
    options: any;
} | {
    key: any;
    group: any;
    label: any;
    min: any;
    max: any;
    def: any;
    when: () => boolean;
    unit: string;
})[];
export const SLIDERS: ({
    key: any;
    group: any;
    options: any;
} | {
    key: any;
    group: any;
    label: any;
    min: any;
    max: any;
    def: any;
    when: () => boolean;
    unit: string;
})[];
