export function buildToonScene(scene: any, surfaceMat: any, waterMat: any, stageMats?: {}): {
    setPalette: (key: any) => void;
    setStageMode: (mode: any) => void;
    update: (timeStepped: any) => void;
};
