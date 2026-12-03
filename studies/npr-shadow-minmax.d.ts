export function neededMinMaxLevel(shEdge: any, shRad: any): number;
export function createMinMaxPyramid(renderer: any): {
    supported: any;
    level: number;
    build(srcRT: any, srcSize: any, level: any): {
        texture: any;
        size: any;
        level: number;
    } | null;
    dispose(): void;
};
export const MAX_MINMAX_LEVEL: 5;
