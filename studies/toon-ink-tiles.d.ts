export function parseInkTileEnabled(): boolean;
export function createInkTilesPass(quadGeo: any, compUniforms: any): {
    enabled: boolean;
    render: (rig: any, timed: any, outlineOn: any) => boolean;
    dispose: () => void;
};
