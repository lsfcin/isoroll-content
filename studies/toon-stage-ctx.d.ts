export function createStageCtx(scene: any, surfaceMat: any, stageMats: any): {
    crystalMeshes: any[];
    addTagged: (role: any, objId: any, buildFn: any, mat?: any) => void;
    addBrazierCrystal: (idx: any, lp: any, coreHex: any, octa: any, lift: any) => void;
    clearSlots: () => void;
    surfaceMat: any;
    stageMats: any;
};
