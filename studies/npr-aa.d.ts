export function resolveAa(aa: any, bandaa: any, cssW: any, dpr?: number): any;
export function createAaPasses(quadGeo: any, targets: any): {
    preUniforms: {
        tComp: {
            value: any;
        };
        uTexel: {
            value: THREE.Vector2;
        };
    };
    preScene: THREE.Scene;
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
export function renderBeautyAa(rig: any, cfg: any): void;
export function renderFinal(rig: any, cfg: any): void;
export const AA_MODES: string[];
export namespace AA_PARAMS {
    export { AA_MODES as aa };
    export let bandaa: string[];
    export let rscale: string[];
    export let rsup: string[];
}
export function parseAa(v: any): any;
import * as THREE from './vendor/index.js';
