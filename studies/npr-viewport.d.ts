export function createGroundPicker(canvas: any, camera: any, heightAt: any): (sx: any, sy: any) => THREE.Vector3 | null;
export function createSizeSync({ camera, renderer, pipeline, state, getPitch, onResize }: {
    camera: any;
    renderer: any;
    pipeline: any;
    state: any;
    getPitch: any;
    onResize?: (() => void) | undefined;
}): (w: any, h: any) => void;
export const VIEW_EASE_RATE: 14;
export const PITCH_OBLIQUE: number;
export const PITCH_TOP: 1.48;
export function easeToward(value: any, target: any, dt: any): any;
export function easePitch(pitch: any, overhead: any, dt: any): any;
export function isMobileView(stageWrap: any): any;
export function clampZoom(zoom: any, stageWrap: any): number;
import * as THREE from './vendor/index.js';
