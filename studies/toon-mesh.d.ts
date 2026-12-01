export function reserveObjId(id: any, label?: string): any;
export function allocObjId(label?: string): any;
export function buildToonMesh(material: any, hullMaterial: any, objId: any, buildFn: any, isShadowCaster?: boolean): THREE.Mesh;
export function setToonAttributes(geo: any, col: any, ao: any, prx: any, sm: any, sp: any, em: any): void;
export const UNTAGGED_ID: 119;
export function releaseObjId(id: any): void;
import * as THREE from './vendor/index.js';
