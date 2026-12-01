export function createStageCtx(scene: any, surfaceMat: any, waterMat: any, stageMats: any): {
    root: THREE.Group;
    slots: any[];
    crystalMeshes: any[];
    addTagged: (role: any, objId: any, buildFn: any, mat?: any, cast?: boolean) => THREE.Mesh;
    addBrazierCrystal: (idx: any, lp: any, coreHex: any, octa: any, lift: any) => void;
    clearSlots: () => void;
    surfaceMat: any;
    waterMat: any;
    stageMats: any;
};
import * as THREE from './vendor/three.module.min.js';
