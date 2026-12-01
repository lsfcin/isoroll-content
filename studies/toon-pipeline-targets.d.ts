export function makeTargets(w: any, h: any, msaaSamples: any): {
    beauty: THREE.WebGLRenderTarget;
    beautyAA: THREE.WebGLRenderTarget;
    edge: THREE.WebGLRenderTarget;
    edgeMask: THREE.WebGLRenderTarget;
    comp: THREE.WebGLRenderTarget;
    depth: THREE.DepthTexture;
    w: any;
    h: any;
    samples: any;
};
export function disposeTargets(targets: any): void;
export function rebuildTargets(rig: any, pw: any, ph: any, samples: any): void;
export function resizeRig(rig: any, cssW: any, cssH: any, dpr: any): void;
import * as THREE from './vendor/index.js';
