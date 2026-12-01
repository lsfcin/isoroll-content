export function parseActorShadow(search: any): {
    proj: boolean;
    contact: boolean;
};
export function createActorShadow(renderer: any, shared: any): {
    prepare(scene: any, beauty: any, opts: any): void;
    draw(scene: any, camera: any, opts: any, beauty: any): void;
    dispose(): void;
} | null;
