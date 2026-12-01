export function createSharedUniforms(shadows: any): any;
export function createEdgeMatCache(): {
    edgeMats: Map<any, any>;
    getEdgeMat: (objId: any, doubleSide?: boolean) => any;
};
export function createSurfaceMaterialFactory(shared: any, dummyTex: any): (opts?: {}) => THREE.ShaderMaterial;
export function createHullMaterialFactory(shared: any): () => THREE.ShaderMaterial;
import * as THREE from './vendor/index.js';
