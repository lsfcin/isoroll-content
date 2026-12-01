export function resolveAa(aa: any, dpr?: number): any;
export function createAaPasses(quadGeo: any, targets: any): {
    fxaaUniforms: {
        tComp: {
            value: any;
        };
        uTexel: {
            value: THREE.Vector2;
        };
    };
    fxaaScene: THREE.Scene;
    resolveUniforms: {
        tComp: {
            value: any;
        };
        uTexel: {
            value: THREE.Vector2;
        };
    };
    resolveScene: THREE.Scene;
    aaMats: THREE.ShaderMaterial[];
};
export function applyAa(rig: any, opts: any): any;
export function renderFinal(rig: any, cfg: any): void;
export const AA_MODES: string[];
export namespace AA_PARAMS {
    export { AA_MODES as aa };
    export let rscale: string[];
    export let rsup: string[];
}
export function parseAa(v: any): any;
import * as THREE from './vendor/index.js';
