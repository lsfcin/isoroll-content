export function parseFreeze(search: any): number | null;
export function createTelemetry({ renderer, el, freeze, gate }: {
    renderer: any;
    el: any;
    freeze?: null | undefined;
    gate?: (() => boolean) | undefined;
}): {
    beginFrame(): void;
    endFrame(nowMs: any, rawDeltaMs: any, countFps?: boolean): void;
};
export const FROZEN_SPELL_AGE: 0.5;
