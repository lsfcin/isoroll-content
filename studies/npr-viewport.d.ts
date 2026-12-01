export function createSizeSync({ camera, renderer, pipeline, state, onResize }: {
    camera: any;
    renderer: any;
    pipeline: any;
    state: any;
    onResize?: (() => void) | undefined;
}): (w: any, h: any) => void;
