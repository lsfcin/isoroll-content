export function createToonUi({ state, sim, pipeline, diorama, actors, particles, vfx, stageWrap, markShadowDirty, triggerSpell }: {
    state: any;
    sim: any;
    pipeline: any;
    diorama: any;
    actors: any;
    particles: any;
    vfx: any;
    stageWrap: any;
    markShadowDirty: any;
    triggerSpell: any;
}): {
    applyPreset: (key: any, preserveTweaks?: boolean) => void;
    updateLabels: () => void;
    openDock: () => any;
};
