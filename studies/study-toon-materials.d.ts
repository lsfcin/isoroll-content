/** Resolve raw URL values to a valid {grassnm, floorbake}; unknown values fall back to the defaults. */
export function floorVariantFromParams(params: any): {
    grassnm: any;
    floorbake: any;
};
export function createStageMats(pipeline: any, markShadowDirty: any): {
    orbitalsFloor: any;
    hadesFloor: any;
    hadesStone: any;
    frierenFloor: any;
    setFloorVariant: (next?: {}) => {
        grassnm: any;
        floorbake: any;
    };
    flagMat: any;
};
