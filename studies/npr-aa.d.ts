export function resolveAa(aa: any, bandaa: any, cssW: any): any;
export function createAaPasses(quadGeo: any, targets: any): {
    preUniforms: any;
    preScene: any;
    fxaaUniforms: any;
    fxaaScene: any;
    resolveUniforms: any;
    resolveScene: any;
    aaMats: any[];
};
export function applyAa(rig: any, opts: any): any;
export function renderBeautyAa(rig: any, cfg: any): void;
export function renderFinal(rig: any, cfg: any): void;
export const AA_MODES: string[];
export namespace AA_PARAMS {
    export { AA_MODES as aa };
    export let bandaa: string[];
}
export function parseAa(v: any): any;
