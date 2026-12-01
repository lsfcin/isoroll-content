export function createToonPipeline(renderer: any): {
    createSurfaceMaterial: (opts?: {}) => THREE.ShaderMaterial;
    createHullMaterial: () => THREE.ShaderMaterial;
    resize: (cssW: any, cssH: any, dpr: any) => void;
    applyPalette: (key: any) => void;
    setLightPositions: (positions: any) => void;
    setBackdropTexture: (tex: any) => void;
    getSharedUniforms: () => {
        tShadow: {
            value: any;
        };
        tPtShadow0: {
            value: any;
        };
        tPtShadow1: {
            value: any;
        };
        uInkCrush: {
            value: number;
        };
        uShadowTexel: {
            value: THREE.Vector2;
        };
        uPtShadowTexel: {
            value: THREE.Vector2;
        };
        uLightVP: {
            value: THREE.Matrix4;
        };
        uPtVP0: {
            value: THREE.Matrix4;
        };
        uPtVP1: {
            value: THREE.Matrix4;
        };
        uSunDir: {
            value: THREE.Vector3;
        };
        uViewDir: {
            value: THREE.Vector3;
        };
        uLitTint: {
            value: THREE.Color;
        };
        uMidTint: {
            value: THREE.Color;
        };
        uShadowTint: {
            value: THREE.Color;
        };
        uBounceTint: {
            value: THREE.Color;
        };
        uTermColor: {
            value: THREE.Color;
        };
        uRimColor: {
            value: THREE.Color;
        };
        uRimThresh: {
            value: number;
        };
        uSpecColor: {
            value: THREE.Color;
        };
        uWaterColor: {
            value: THREE.Color;
        };
        uWaterFoam: {
            value: THREE.Color;
        };
        uInkColor: {
            value: THREE.Color;
        };
        uPtPos0: {
            value: THREE.Vector3;
        };
        uPtPos1: {
            value: THREE.Vector3;
        };
        uPtCol0: {
            value: THREE.Color;
        };
        uPtCol1: {
            value: THREE.Color;
        };
        uPtRad: {
            value: number;
        };
        uPtLightStrength: {
            value: number;
        };
        uNormalOn: {
            value: number;
        };
        uBands: {
            value: number;
        };
        uProxyStrength: {
            value: number;
        };
        uTermOn: {
            value: number;
        };
        uRimOn: {
            value: number;
        };
        uSpecOn: {
            value: number;
        };
        uLocalLightsOn: {
            value: number;
        };
        uHullWorldWidth: {
            value: number;
        };
        uTintStrength: {
            value: number;
        };
        uTime: {
            value: number;
        };
    };
    render: (scene: any, camera: any, sunCam: any, opts: any) => any;
    dispose: () => void;
};
export namespace PALETTES {
    namespace orbitals {
        let id: string;
        let name: string;
        let refImg: string;
        let skyTop: string;
        let skyBot: string;
        let ground: string;
        let groundAlt: string;
        let stone: string;
        let stoneTrim: string;
        let wood: string;
        let foliage: string;
        let foliageHi: string;
        let water: string;
        let waterFoam: string;
        let litTint: string;
        let midTint: string;
        let shadowTint: string;
        let bounceTint: string;
        let termColor: string;
        let rimColor: string;
        let rimThresh: number;
        let specColor: string;
        let ink: string;
        let brazierCore0: string;
        let brazierCore1: string;
        let brazierLight0: string;
        let brazierLight1: string;
        let ptLightStrength: number;
        let particleCol: string;
        let vfxCore: string;
        let vfxAccent: string;
        let defaultBands: number;
        let defaultWorldOutline: number;
        let defaultLineScale: number;
        let defaultTintStrength: number;
    }
    namespace hades {
        let id_1: string;
        export { id_1 as id };
        let name_1: string;
        export { name_1 as name };
        let refImg_1: string;
        export { refImg_1 as refImg };
        let skyTop_1: string;
        export { skyTop_1 as skyTop };
        let skyBot_1: string;
        export { skyBot_1 as skyBot };
        let ground_1: string;
        export { ground_1 as ground };
        let groundAlt_1: string;
        export { groundAlt_1 as groundAlt };
        let stone_1: string;
        export { stone_1 as stone };
        let stoneTrim_1: string;
        export { stoneTrim_1 as stoneTrim };
        let wood_1: string;
        export { wood_1 as wood };
        let foliage_1: string;
        export { foliage_1 as foliage };
        let foliageHi_1: string;
        export { foliageHi_1 as foliageHi };
        let water_1: string;
        export { water_1 as water };
        let waterFoam_1: string;
        export { waterFoam_1 as waterFoam };
        let litTint_1: string;
        export { litTint_1 as litTint };
        let midTint_1: string;
        export { midTint_1 as midTint };
        let shadowTint_1: string;
        export { shadowTint_1 as shadowTint };
        let bounceTint_1: string;
        export { bounceTint_1 as bounceTint };
        let termColor_1: string;
        export { termColor_1 as termColor };
        let rimColor_1: string;
        export { rimColor_1 as rimColor };
        let rimThresh_1: number;
        export { rimThresh_1 as rimThresh };
        let specColor_1: string;
        export { specColor_1 as specColor };
        let ink_1: string;
        export { ink_1 as ink };
        let brazierCore0_1: string;
        export { brazierCore0_1 as brazierCore0 };
        let brazierCore1_1: string;
        export { brazierCore1_1 as brazierCore1 };
        let brazierLight0_1: string;
        export { brazierLight0_1 as brazierLight0 };
        let brazierLight1_1: string;
        export { brazierLight1_1 as brazierLight1 };
        let ptLightStrength_1: number;
        export { ptLightStrength_1 as ptLightStrength };
        let particleCol_1: string;
        export { particleCol_1 as particleCol };
        let vfxCore_1: string;
        export { vfxCore_1 as vfxCore };
        let vfxAccent_1: string;
        export { vfxAccent_1 as vfxAccent };
        let defaultBands_1: number;
        export { defaultBands_1 as defaultBands };
        let defaultWorldOutline_1: number;
        export { defaultWorldOutline_1 as defaultWorldOutline };
        let defaultLineScale_1: number;
        export { defaultLineScale_1 as defaultLineScale };
        let defaultTintStrength_1: number;
        export { defaultTintStrength_1 as defaultTintStrength };
    }
    namespace frieren {
        let id_2: string;
        export { id_2 as id };
        let name_2: string;
        export { name_2 as name };
        let refImg_2: string;
        export { refImg_2 as refImg };
        let skyTop_2: string;
        export { skyTop_2 as skyTop };
        let skyBot_2: string;
        export { skyBot_2 as skyBot };
        let ground_2: string;
        export { ground_2 as ground };
        let groundAlt_2: string;
        export { groundAlt_2 as groundAlt };
        let stone_2: string;
        export { stone_2 as stone };
        let stoneTrim_2: string;
        export { stoneTrim_2 as stoneTrim };
        let wood_2: string;
        export { wood_2 as wood };
        let foliage_2: string;
        export { foliage_2 as foliage };
        let foliageHi_2: string;
        export { foliageHi_2 as foliageHi };
        let water_2: string;
        export { water_2 as water };
        let waterFoam_2: string;
        export { waterFoam_2 as waterFoam };
        let litTint_2: string;
        export { litTint_2 as litTint };
        let midTint_2: string;
        export { midTint_2 as midTint };
        let shadowTint_2: string;
        export { shadowTint_2 as shadowTint };
        let bounceTint_2: string;
        export { bounceTint_2 as bounceTint };
        let termColor_2: string;
        export { termColor_2 as termColor };
        let rimColor_2: string;
        export { rimColor_2 as rimColor };
        let rimThresh_2: number;
        export { rimThresh_2 as rimThresh };
        let specColor_2: string;
        export { specColor_2 as specColor };
        let ink_2: string;
        export { ink_2 as ink };
        let brazierCore0_2: string;
        export { brazierCore0_2 as brazierCore0 };
        let brazierCore1_2: string;
        export { brazierCore1_2 as brazierCore1 };
        let brazierLight0_2: string;
        export { brazierLight0_2 as brazierLight0 };
        let brazierLight1_2: string;
        export { brazierLight1_2 as brazierLight1 };
        let ptLightStrength_2: number;
        export { ptLightStrength_2 as ptLightStrength };
        let particleCol_2: string;
        export { particleCol_2 as particleCol };
        let vfxCore_2: string;
        export { vfxCore_2 as vfxCore };
        let vfxAccent_2: string;
        export { vfxAccent_2 as vfxAccent };
        let defaultBands_2: number;
        export { defaultBands_2 as defaultBands };
        let defaultWorldOutline_2: number;
        export { defaultWorldOutline_2 as defaultWorldOutline };
        let defaultLineScale_2: number;
        export { defaultLineScale_2 as defaultLineScale };
        let defaultTintStrength_2: number;
        export { defaultTintStrength_2 as defaultTintStrength };
    }
}
import * as THREE from './vendor/three.module.min.js';
