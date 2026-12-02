export function createStaticCasters(renderer: any, mats: any, makeRT: any, drawTo: any): {
    draw(mode: any, scene: any, jobs: any): void;
    bias(opts: any): {
        sunM: number;
        noffM: number;
        ptM: number;
    };
    dispose(): void;
};
