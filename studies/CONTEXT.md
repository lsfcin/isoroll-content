# studies
> Isolated WebGL style studies (Study #1 Illustrative, Study #2 Advanced Toon): pages, shaders, GLB assets, asset-build and verify tools.

Static ES-module pages, no build step. Relative paths (`vendor/`, `controls.js`, `study-toon-assets/`, `lab-portraits/`) resolve inside this folder.

## Serve

The Observatório server (`outputs/isoroll-travessia/server.mjs`, port 8765, root `dist/`) serves this folder through the symlink `dist/studies -> code/isoroll-content/studies` (the only symlinked root its containment check allows). Restart it after editing `server.mjs`.

- Study #2: `http://localhost:8765/studies/study-toon.html` (`?preset=orbitals|hades|frieren&stage=s0|s1&actor=glb`)
- Study #1: `http://localhost:8765/studies/study-illustrative.html`

## Files

- `study-toon*.{html,css,js,d.ts}` (app + `-materials`, `-motion`, `-params`, `-ui`), `study-toon-assets/` (4 GLBs, `textures/`, `CREDITS.txt`): Study #2. `yawshift=0..45` (degrees, dock slider "Giro câmera", snaps to 22.5) adds a constant angle to every camera bearing, TOP included.
- `study-illus*.{css,js,d.ts}`, `study-illustrative.html`: Study #1.
- `npr-shadows.js` (+ `npr-shadow-proxies.js`, `toon-glsl-shadows.js`): Study #2 shadows; URL params and dock buttons, first = default: `shmode=split|legacy` (legacy = the only mode where actors cast brazier shadows), `selfsh=1|0`, `shproxy=full|blob` (blob, selfsh=0 = performance options).
- `npr-aa.js` (+ `npr-aa-glsl.js`): Study #2 anti-aliasing; URL params and dock buttons, first = default: `aa=legacy|off|msaa|fxaa|preink|analytic|ss15` (`aa=1|0` = legacy|off; ss15 falls back to msaa under 650 css px), `bandaa=0|1` (fwidth cel bands, on in `analytic`).
- `npr-telemetry.js`: telemetry + freeze mode. `golden/`: verifier goldens and `budget.json` (tracked).
- `controls.js`, `vendor/` (three.js, GLTFLoader, fonts + licenses): shared by both. Copies of the Observatório's own.
- `tools/`: `build_toon_assets.py` (Blender, GLBs), `generate_char_atlases.py`, `generate_floor_textures.py`, `gen_orbitals_deck.py` (textures), `verify_studies.py` + `verify_shots.py` (Playwright).

## Verify

`make verify-studies` (needs a browser; not in verify-fast) runs `tools/verify_studies.py`: its own static server rooted here (`STUDIES_BASE=http://host:port` overrides), 11 frozen shots (`freeze=1.5&dock=0`), waits for `window.__studyReady`, then compares the canvas alone (half size) with `golden/<name>.png` (fail: mean diff > 1.5 or > 1% of pixels off by > 24) and `window.__studyStats.draws` with `golden/budget.json` (fail if higher). Page/console errors and HTTP >= 400 fail, except `lab-refs-media/*`. `--update` rewrites goldens and budgets (run it after an intended visual change or an optimization). `STUDIES_EXTRA_QS=bands=3` appends params to every shot (negative test). Debug captures go to `_shots/`.

`npr-telemetry.js` (both pages): draws and triangles over the whole frame (`renderer.info.autoReset` off), GPU time via `EXT_disjoint_timer_query_webgl2` (`gpu n/a` if absent), fps/p95 are frame-to-frame intervals (vsync hits). `?freeze=<s>` fixes sim time, stops auto-patrol, forces the shadow pass every frame; `fire=1` holds a spell at a fixed progress.

## Local-only (gitignored)

- `lab-refs-media`: symlink to `outputs/isoroll-travessia/dist/lab-refs-media` (third-party game art; the pages show it as target reference). Missing it only breaks the reference thumbnails.
- `tools/raw_bases/`: licensed VRM base (`Seed-san.glb`, `previews/`, `seed_inspect/`) read by the asset builders. Copy it from `outputs/isoroll-travessia/tools/raw_bases/`. Never commit.
- `_shots/`: verifier screenshots.

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`vendor/`](vendor/CONTEXT.md) | — |

| File | Interface | API | Description |
|------|-----------|-----|-------------|
| [`controls.js`](controls.js) | [`controls.d.ts`](controls.d.ts) | `controls` | Camera and movement controls share screen-space axes between mouse, keys and touch. |
| [`golden/budget.json`](golden/budget.json) | — | — | Draw-call budget per verifier shot (name to draws), written by verify_studies.py --update; a shot that draws more fails. |
| [`jsconfig.json`](jsconfig.json) | — | — | Editor settings for the studies pages: tells tsc these are ES2020 browser modules, so the generated .d.ts stubs are correct. |
| [`npr-aa-glsl.js`](npr-aa-glsl.js) | [`npr-aa-glsl.d.ts`](npr-aa-glsl.d.ts) | `fxaaFrag`, `RESOLVE_FRAG`, `INK_AA_FRAG`, `BAND_AA_FRAG` | GLSL for the Study #2 anti-aliasing variants: FXAA (opaque or with alpha), ss15 resolve, ink coverage and cel band width. |
| [`npr-aa.js`](npr-aa.js) | [`npr-aa.d.ts`](npr-aa.d.ts) | `resolveAa`, `createAaPasses`, `applyAa`, `renderBeautyAa`, `renderFinal` | Study #2 anti-aliasing variants: mode table, URL parsing, the preink/FXAA/resolve passes and the render-target scale. |
| [`npr-shadow-proxies.js`](npr-shadow-proxies.js) | [`npr-shadow-proxies.d.ts`](npr-shadow-proxies.d.ts) | `actorBounds`, `createBlobs` | Study shadow proxies for the dynamic actor map: visible bounds and ground blobs. |
| [`npr-shadows.js`](npr-shadows.js) | [`npr-shadows.d.ts`](npr-shadows.d.ts) | `createShadows`, `PT_SHADOW_SIZE`, `drawTo`, `createMap`, `fitDynamicCamera` | Study shadow system: static scenery sun map, fitted texel-snapped dynamic actor map, blob proxy and the shadow depth passes. |
| [`npr-telemetry.js`](npr-telemetry.js) | [`npr-telemetry.d.ts`](npr-telemetry.d.ts) | `parseFreeze`, `createTelemetry`, `FROZEN_SPELL_AGE`, `createGpuTimer` | Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies. |
| [`npr-viewport.js`](npr-viewport.js) | [`npr-viewport.d.ts`](npr-viewport.d.ts) | `createGroundPicker`, `createSizeSync` | Orthographic camera framing, render-target resize and click-to-ground picking shared by both studies. |
| [`study-illus-actors.js`](study-illus-actors.js) | [`study-illus-actors.d.ts`](study-illus-actors.d.ts) | `createIllustrativeActors`, `createGraphicVfx` | Articulated 0-UV Traveler hero, 2nd-asset Stone Guardian proof, and 60fps graphic ink-rimmed spell VFX. |
| [`study-illus-app.js`](study-illus-app.js) | [`study-illus-app.d.ts`](study-illus-app.d.ts) | `triggerSpell`, `applyPalette`, `setLineScale`, `updateLabels`, `tick` | Standalone engine + UI wiring for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D). |
| [`study-illus-scene.js`](study-illus-scene.js) | [`study-illus-scene.d.ts`](study-illus-scene.d.ts) | `buildPartMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildIllustrativeScene` | Clean 0-UV diorama builder for Isolated Study #1: stepped terrace, ruin arch, smooth trees, pier & water. |
| [`study-illus-shaders.js`](study-illus-shaders.js) | [`study-illus-shaders.d.ts`](study-illus-shaders.d.ts) | `createIllustrativePipeline`, `PALETTES` | Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR. |
| [`study-illus.css`](study-illus.css) | — | — | Clean UI styling for Isolated Study #1 (Illustrative) across desktop and 390px mobile. |
| [`study-illustrative.html`](study-illustrative.html) | — | — | ← add first-line comment |
| [`study-toon-actors.js`](study-toon-actors.js) | [`study-toon-actors.d.ts`](study-toon-actors.d.ts) | `createToonActors` | Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback, posed per frame. |
| [`study-toon-app.js`](study-toon-app.js) | [`study-toon-app.d.ts`](study-toon-app.d.ts) | `tick` | Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling). |
| [`study-toon-assets/CREDITS.txt`](study-toon-assets/CREDITS.txt) | — | — | ← add first-line comment |
| [`study-toon-materials.js`](study-toon-materials.js) | [`study-toon-materials.d.ts`](study-toon-materials.d.ts) | `createStageMats` | Study #2 stage surface materials: repeating floor/stone textures with their normal maps. |
| [`study-toon-motion.js`](study-toon-motion.js) | [`study-toon-motion.d.ts`](study-toon-motion.d.ts) | `createSim`, `setYawShift`, `startSpell`, `stepSim`, `BEARINGS` | Study #2 motion: patrol, input walking, spell timing and yaw/pitch smoothing (frozen-mode aware). |
| [`study-toon-params.js`](study-toon-params.js) | [`study-toon-params.d.ts`](study-toon-params.d.ts) | `createToonState`, `applyQueryParams`, `SHADOW_PARAMS` | Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock). |
| [`study-toon-scene.js`](study-toon-scene.js) | [`study-toon-scene.d.ts`](study-toon-scene.d.ts) | `buildToonScene` | Study #2 stage facade: builds the S0 sanctuary or an S1 reference stage per preset, plus the pennant flag and brazier crystals. |
| [`study-toon-shaders.js`](study-toon-shaders.js) | [`study-toon-shaders.d.ts`](study-toon-shaders.d.ts) | `createToonPipeline` | Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, MSAA/FXAA variants, continuous thin hierarchical outlines. |
| [`study-toon-ui.js`](study-toon-ui.js) | [`study-toon-ui.d.ts`](study-toon-ui.d.ts) | `createToonUi` | Study #2 DOM wiring: labels, preset switching, buttons, sliders and the verdict export. |
| [`study-toon.css`](study-toon.css) | — | — | Clean UI styling for Isolated Study #2 v2 (Advanced Toon) across desktop and 390px mobile. |
| [`study-toon.html`](study-toon.html) | — | — | ← add first-line comment |
| [`tools/build_toon_assets.py`](tools/build_toon_assets.py) | [`tools/build_toon_assets.pyi`](tools/build_toon_assets.pyi) | `make_atlas_material`, `remap_uvs_to_quads`, `assign_swatch_uv`, `set_single_material`, `decimate_obj` | Build 4 reference-matched stylized GLB characters in Blender 5.0.1 (<15k tris, Data-Transferred face normals, articulated parts). |
| [`tools/gen_orbitals_deck.py`](tools/gen_orbitals_deck.py) | [`tools/gen_orbitals_deck.pyi`](tools/gen_orbitals_deck.pyi) | — | ← add first-line comment |
| [`tools/generate_char_atlases.py`](tools/generate_char_atlases.py) | [`tools/generate_char_atlases.pyi`](tools/generate_char_atlases.pyi) | `tint_image`, `paint_body`, `paint_eyes`, `paint_hair`, `paint_wear` | Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes. |
| [`tools/generate_floor_textures.py`](tools/generate_floor_textures.py) | [`tools/generate_floor_textures.pyi`](tools/generate_floor_textures.pyi) | `height_to_normal_rgba`, `build_orbitals_floor`, `build_hades_floor`, `build_hades_stone_ink`, `build_frieren_floor_iso` | Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2. |
| [`tools/verify_shots.py`](tools/verify_shots.py) | [`tools/verify_shots.pyi`](tools/verify_shots.pyi) | `start_server`, `is_local_only`, `half`, `capture`, `diff_stats` | Helpers for verify_studies.py: shot list, static server, canvas capture, golden comparison. |
| [`tools/verify_studies.py`](tools/verify_studies.py) | [`tools/verify_studies.pyi`](tools/verify_studies.pyi) | `run_shot`, `main` | Playwright verifier for Study #1 (illustrative) and Study #2 (toon): errors, golden images, draw budget. |
| [`toon-cutout.js`](toon-cutout.js) | [`toon-cutout.d.ts`](toon-cutout.d.ts) | `createCutoutVariants`, `cutoutMap` | Study #2 alpha cut-out: which meshes have one, and one cached material per cut-out albedo map for the depth and edge passes. |
| [`toon-flag.js`](toon-flag.js) | [`toon-flag.d.ts`](toon-flag.d.ts) | `createToonFlag` | Study #2 animated 12fps pennant flag (stage S0 only, double-sided cloth). |
| [`toon-glb.js`](toon-glb.js) | [`toon-glb.d.ts`](toon-glb.d.ts) | `prepGlbHierarchy`, `loadToonGlbs` | Study #2 GLB actors: wires a loaded glTF hierarchy to toon materials, attributes and hulls, and loads the character files. |
| [`toon-glsl-beauty-lib.js`](toon-glsl-beauty-lib.js) | [`toon-glsl-beauty-lib.d.ts`](toon-glsl-beauty-lib.d.ts) | `BEAUTY_VERT`, `BEAUTY_FRAG_DECLS`, `BEAUTY_FRAG_POINT` | GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations and point lights. |
| [`toon-glsl-beauty.js`](toon-glsl-beauty.js) | [`toon-glsl-beauty.d.ts`](toon-glsl-beauty.d.ts) | `BEAUTY_FRAG` | GLSL for the Study #2 beauty pass, part 2: fragment main (albedo, normals, water, cel shading) joined into BEAUTY_FRAG. |
| [`toon-glsl-gbuffer.js`](toon-glsl-gbuffer.js) | [`toon-glsl-gbuffer.d.ts`](toon-glsl-gbuffer.d.ts) | `ALPHA_CUT`, `ALPHA_DECLS`, `ALPHA_TEST`, `DEPTH_PACK_VERT`, `DEPTH_PACK_FRAG` | GLSL for the Study #2 depth-pack, edge G-buffer, inverted-hull and edge-mask passes. |
| [`toon-glsl-post.js`](toon-glsl-post.js) | [`toon-glsl-post.d.ts`](toon-glsl-post.d.ts) | `COMP_FRAG` | GLSL for the Study #2 composite pass (sky, outlines); the FXAA and resolve passes live in npr-aa-glsl.js. |
| [`toon-glsl-shadows.js`](toon-glsl-shadows.js) | [`toon-glsl-shadows.d.ts`](toon-glsl-shadows.d.ts) | `SHADOW_FRAG` | GLSL for the Study #2 sun-shadow sampling: static scenery map, dynamic actor map, 5-tap cross PCF and a constant bias. |
| [`toon-mesh.js`](toon-mesh.js) | [`toon-mesh.d.ts`](toon-mesh.d.ts) | `reserveObjId`, `allocObjId`, `buildToonMesh`, `setToonAttributes`, `UNTAGGED_ID` | Study #2 mesh builder: merges primitives with proxy normals, welded smooth normals, UVs, spec and emissive masks. |
| [`toon-palettes.js`](toon-palettes.js) | [`toon-palettes.d.ts`](toon-palettes.d.ts) | `PALETTES` | Study #2 look presets: sky, stone, tints, ink, light and VFX colours for orbitals, hades and frieren. |
| [`toon-particles.js`](toon-particles.js) | [`toon-particles.d.ts`](toon-particles.d.ts) | `createAmbientParticles` | Study #2 optional 1-draw-call 60fps dust/ember motes (off by default). |
| [`toon-pipeline-materials.js`](toon-pipeline-materials.js) | [`toon-pipeline-materials.d.ts`](toon-pipeline-materials.d.ts) | `createSharedUniforms`, `createEdgeMatCache`, `createSurfaceMaterialFactory`, `createHullMaterialFactory` | Study #2 pipeline materials: shared uniforms, cached edge G-buffer, beauty surface and hull materials. |
| [`toon-pipeline-post.js`](toon-pipeline-post.js) | [`toon-pipeline-post.d.ts`](toon-pipeline-post.d.ts) | `createPass`, `createPostPasses` | Study #2 full-screen passes: edge mask and composite, each a quad scene with its own uniforms. |
| [`toon-pipeline-render.js`](toon-pipeline-render.js) | [`toon-pipeline-render.d.ts`](toon-pipeline-render.d.ts) | `renderFrame`, `syncFrameUniforms`, `renderEdgePass` | Study #2 per-frame passes: shadows (npr-shadows.js), beauty, edge G-buffer and mask, composite, then the AA passes of npr-aa.js. |
| [`toon-pipeline-targets.js`](toon-pipeline-targets.js) | [`toon-pipeline-targets.d.ts`](toon-pipeline-targets.d.ts) | `makeTargets`, `disposeTargets`, `rebuildTargets`, `resizeRig` | Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change. |
| [`toon-primitives.js`](toon-primitives.js) | [`toon-primitives.d.ts`](toon-primitives.d.ts) | `buildV2Hero`, `buildV2Sentinel` | Study #2 v2 primitive actors: the Astra hero and Sentinel built from toon primitives (GLB fallback). |
| [`toon-stage-ctx.js`](toon-stage-ctx.js) | [`toon-stage-ctx.d.ts`](toon-stage-ctx.d.ts) | `createStageCtx` | Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper. |
| [`toon-stage-s0.js`](toon-stage-s0.js) | [`toon-stage-s0.d.ts`](toon-stage-s0.d.ts) | `buildStageS0`, `addWaterDisc` | Study #2 custom 0-UV sanctuary stage (S0): terrace, pillars, arch, braziers, pier, trees and the water disc. |
| [`toon-stage-s1.js`](toon-stage-s1.js) | [`toon-stage-s1.d.ts`](toon-stage-s1.d.ts) | `buildStageS1` | Study #2 reference-matched low-detail stages (S1): orbitals walkway, hades courtyard, frieren clearing. |
| [`toon-terrain.js`](toon-terrain.js) | [`toon-terrain.d.ts`](toon-terrain.d.ts) | `clearTerrain`, `addSlab`, `addWater`, `LIGHT_POSITIONS`, `groundHeightAt` | Study #2 stage layout: brazier light positions plus ground height, water and walkability queries read from the registered slabs. |
| [`toon-vfx.js`](toon-vfx.js) | [`toon-vfx.d.ts`](toon-vfx.d.ts) | `createToonVfx` | Study #2 60fps ShaderMaterial VFX: polar cel crescent slash plus an optional Hades 5-step hit-juice. |
<!-- routing:end -->
