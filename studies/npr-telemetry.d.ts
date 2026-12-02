export function parseFreeze(search: any): number | null;
export function createGpuTimer(gl: any, maxPending?: number): {
    supported: boolean;
    begin(name?: string): void;
    end(): void;
    poll(): void;
    samples: (name: any) => any;
    means: () => any;
};
export function parseProf(search: any): boolean;
export function parseSync(search: any): boolean;
export function createTelemetry({ renderer, el, freeze, prof, sync, gate, extra }: {
    renderer: any;
    el: any;
    freeze?: null | undefined;
    prof?: boolean | undefined;
    sync?: boolean | undefined;
    gate?: (() => boolean) | undefined;
    extra?: (() => {}) | undefined;
}): {
    timePass: (name: any, fn: any) => any;
    beginFrame(): void;
    endFrame(nowMs: any, rawDeltaMs: any, countFps?: boolean): void;
};
export const FROZEN_SPELL_AGE: 0.5;
