export function createGroundPicker(canvas: any, camera: any, heightAt: any): (sx: any, sy: any) => THREE.Vector3 | null;
export function createSizeSync({ camera, renderer, pipeline, state, onResize }: {
    camera: any;
    renderer: any;
    pipeline: any;
    state: any;
    onResize?: (() => void) | undefined;
}): (w: any, h: any) => void;
import * as THREE from './vendor/index.js';
