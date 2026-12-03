# studies
> Isolated WebGL style studies (Study #1 Illustrative, Study #2 Advanced Toon): pages, shaders, GLB assets, asset-build and verify tools.

Static ES-module pages, no build step. Relative paths (`vendor/`, `controls.js`, `study-toon-assets/`, `lab-portraits/`) resolve inside this folder.

## Serve

The Observatório server (`outputs/isoroll-travessia/server.mjs`, port 8765, root `dist/`) serves this folder through the symlink `dist/studies -> code/isoroll-content/studies` (the only symlinked root its containment check allows). Restart it after editing `server.mjs`.

- Study #2: `http://localhost:8765/studies/study-toon.html` (`?preset=orbitals|hades|frieren`)
- Study #1: `http://localhost:8765/studies/study-illustrative.html`

## Files

- `study-toon*.{html,css,js,d.ts}` (app + `-materials`, `-motion`, `-params`, `-ui`), `study-toon-assets/` (4 GLBs, `textures/`, `CREDITS.txt`): Study #2. Camera yaw: two independent toggles, `yawshift=0|22.5` (default 22.5, oblique views) and `yawtop=0|22.5` (default 0, top view); `state.overhead` picks the active one and the view eases to its own shift.
- Walking (keys, joystick) snaps to the 8 world grid directions (`snapGridDir` in `study-toon-motion.js`; under the 22.5° yaw one key goes to the nearest world axis, two keys to the nearest diagonal); patrol and click-to-move stay free. The top view turns in 4 steps (N/E/S/W) and rounds to one on entry. `#compass` (DOM, top-right of the stage; N L S O) turns with the yaw.
- `study-illus*.{css,js,d.ts}`, `study-illustrative.html`: Study #1 (GLSL in `study-illus-glsl-{beauty,post}.js`, colours in `study-illus-palettes.js`).
- `npr-shadows.js` (+ `npr-shadow-proxies.js`, `npr-shadow-taps-glsl.js`, `toon-glsl-shadows.js`): Study #2 shadows. Static maps hold mid-surface depth (2 passes), so the static sun needs no bias; the static brazier map keeps 1.5 cm (at 0 the floor shadows itself); actors cast from their full mesh. Dock: every simple control is a `DOCK_ROWS` row (`study-toon-params.js`, 7 groups: Cena, Luz, Sombra projetada, Sombreamento, Contorno, Acabamento, Desempenho), built by `study-toon-dock.js`, which pushes `uniform` rows to the shaders; old URL params (`lights`, `hier`, `rim`, `normalMap`, `outline=off`, ...) keep working. URL keys, first = default: `shedge=soft|hard|off` (`soft` = Study #1's `softShadowLit`, 12 Vogel taps turned per pixel by interleaved gradient noise, on sun and point-light maps; also the `cloudsh` edge), `shrad=<texels>` (1-24, default 10), `selfsh=1|0`, `brushworld`/`brushactor=0..1` (brush strength on scenery/actors, 0 = flat band; `toon-glsl-style.js`), `bandsoft=0..1` (A/B: soft cel band edge, default 0), `facedark=0..1` (default 1; mixes the lifted and body face colours), `ptmix=surface|paint` (point light: brightens the surface's own colour, or paints its own at 45%), `ptorbit=1|0` (lights follow their crystals; a moved light redraws only its static maps), `sunrim=lit|0` (rim only where sun-lit: the beauty alpha is 1.0 lit, 254/255 shadowed), `cloudsh`, `cloudshcover`, `cloudsize` (scale, 10-50 m), `cloudspeed` (m/s; JS accumulates the drift; one cloud read per pixel, its edge widened by `shrad` under `shedge=soft`), `olgap=1` + `olk`,  `vignette=1` + `vigamt=0.2`, `shwarm=0`, `stress=<N>` (0-200, default 0). Frieren floor: grass normal = the soft map, stone floors keep hard ones; one recipe, `tools/generate_floor_textures.py`.
- `npr-aa.js` (+ `npr-aa-glsl.js`): Study #2 anti-aliasing; URL params and dock buttons, first = default: `aa=ss15c|inkss|fxaa|off` (ss15c = beauty/edge/ink at 1.5x with dpr x scale <= 2; inkss = beauty 1x, edge/mask/ink 1.5x, capped like ss15c; no MSAA anywhere, no phone fallback), `rscale=1|0.75|0.5` (internal resolution, multiplies the aa scale; the last pass upscales and skips FXAA; ink stays 1 internal pixel) and `rsup=linear|nearest` (upscale filter).
- `npr-telemetry.js`: telemetry + freeze mode. `golden/`: verifier goldens and `budget.json` (tracked).
- `controls.js`, `vendor/` (three.js, GLTFLoader, fonts + licenses): shared by both. Copies of the Observatório's own.
- `tools/`: `build_toon_assets.py` + `toon_build_*.py` (Blender, GLBs: `blender -b -P tools/build_toon_assets.py`, `TOON_BUILD_OUT=<dir>` redirects the output), `generate_char_atlases.py`, `generate_floor_textures.py`, `gen_orbitals_deck.py` (textures), `verify_studies.py` + `verify_shots.py` (Playwright).

## Verify

`make verify-studies` (needs a browser; not in verify-fast) runs `tools/verify_studies.py`: its own static server rooted here (`STUDIES_BASE=http://host:port` overrides), 10 frozen shots (`freeze=1.5&dock=0`), waits for `window.__studyReady`, then compares the canvas alone (half size) with `golden/<name>.png` (fail: mean diff > 1.5 or > 1% of pixels off by > 24) and `window.__studyStats.draws` with `golden/budget.json` (fail if higher). Page/console errors and HTTP >= 400 fail, except `lab-refs-media/*`. `--update` rewrites goldens and budgets (run it after an intended visual change or an optimization). `STUDIES_EXTRA_QS=bandsoft=1` appends params to every shot (negative test). `STUDIES_EXACT=1` fails on any differing pixel: frozen shots are deterministic, so a change meant to keep the image proves it. Debug captures go to `_shots/`.

`npr-telemetry.js` (both pages): draws and triangles over the whole frame (`renderer.info.autoReset` off), GPU time via `EXT_disjoint_timer_query_webgl2` (`gpu n/a` if absent), fps/p95 are frame-to-frame intervals (vsync hits). `?freeze=<s>` fixes sim time, stops auto-patrol, forces the shadow pass every frame; `fire=1` holds a spell at a fixed progress.

`tools/bench_studies.py --label X [--qs ..] [--states ..] [--flat-out] [--sync] [--zooms 1,0.5,max] [--ab "QS_A|QS_B" --rounds N]`: per-pass GPU ms (`?prof=1` -> `__studyStats.passes`) over preset x aa x desktop/mobile on the Intel iGPU (ANGLE GL; the verifier's SwiftShader args are CPU), writes `_shots/bench-X.{json,md}`. Judge by `sync ms` (`?sync=1`: a 1-px readPixels ends each frame, so it is the true frame cost); headless flat-out fps is meaningless (rAF never waits for the GPU), while the `prof` pass sum agrees with sync minus ~4 ms CPU. `--ab` runs A/B interleaved and reports medians and B−A. Load: `stress=<N>` actors (0-200). Floor test: `dbg=compflat` (passthrough composite).

## Local-only (gitignored)

- `lab-refs-media`: symlink to `outputs/isoroll-travessia/dist/lab-refs-media` (third-party game art; the pages show it as target reference). Missing it only breaks the reference thumbnails.
- `tools/raw_bases/`: licensed VRM base (`Seed-san.glb`, `previews/`, `seed_inspect/`) read by the asset builders. Copy it from `outputs/isoroll-travessia/tools/raw_bases/`. Never commit.
- `_shots/`: verifier screenshots.

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`_shots/`](_shots/CONTEXT.md) | Local-only (gitignored) verifier and bench captures: screenshots, crops, bench JSON and markdown tables. |
| [`tools/`](tools/CONTEXT.md) | Asset builders (Blender GLBs, atlases, floor textures) and the Playwright verify and bench scripts for the studies pages. |
| [`vendor/`](vendor/CONTEXT.md) | — |

| File | Interface | API | Description |
|------|-----------|-----|-------------|
| [`controls.js`](controls.js) | [`controls.d.ts`](controls.d.ts) | `controls` | Camera and movement controls share screen-space axes between mouse, keys and touch. |
| [`golden/budget.json`](golden/budget.json) | — | — | Draw-call budget per verifier shot (name to draws), written by verify_studies.py --update; a shot that draws more fails. |
| [`jsconfig.json`](jsconfig.json) | — | — | Editor settings for the studies pages: tells tsc these are ES2020 browser modules, so the generated .d.ts stubs are correct. |
| [`npr-aa-glsl.js`](npr-aa-glsl.js) | [`npr-aa-glsl.d.ts`](npr-aa-glsl.d.ts) | `FXAA_FRAG`, `RESOLVE_FRAG` | GLSL for the Study #2 anti-aliasing passes: FXAA and the resolve/upscale pass. |
| [`npr-aa.js`](npr-aa.js) | [`npr-aa.d.ts`](npr-aa.d.ts) | `resolveAa`, `createAaPasses`, `applyAa`, `renderFinal`, `AA_MODES` | Study #2 anti-aliasing modes: mode table, URL parsing, the FXAA/resolve passes and the render-target scale. |
| [`npr-mesh-points.js`](npr-mesh-points.js) | [`npr-mesh-points.d.ts`](npr-mesh-points.d.ts) | `transformedPoints` | Shared by both studies' mesh builders: a primitive's positions moved by its transform, its height span (for contact AO) and normal matrix. |
| [`npr-shadow-casters.js`](npr-shadow-casters.js) | [`npr-shadow-casters.d.ts`](npr-shadow-casters.d.ts) | `createStaticCasters` | Study #2 static shadow casters (Woo's midpoint map): two depth draws (front and back faces), merged to their mean depth. |
| [`npr-shadow-proxies.js`](npr-shadow-proxies.js) | [`npr-shadow-proxies.d.ts`](npr-shadow-proxies.d.ts) | `actorBounds`, `withDepthSwap`, `LAYER_ACTOR`, `includeCasterBounds` | Actor shadow casters: the visible world bounds that fit the dynamic sun map, and the material swap that draws only the casters |
| [`npr-shadow-taps-glsl.js`](npr-shadow-taps-glsl.js) | [`npr-shadow-taps-glsl.d.ts`](npr-shadow-taps-glsl.d.ts) | `SHADOW_TAPS`, `SOFT_SHADOW` | GLSL shared by both studies' shadow maps: one packed-depth tap, the Vogel disk, and the soft edge of Study #1 (shedge=soft in Study #2). |
| [`npr-shadows.js`](npr-shadows.js) | [`npr-shadows.d.ts`](npr-shadows.d.ts) | `createShadows`, `PT_SHADOW_SIZE`, `PT_LIGHT_RADIUS`, `tagActorTree`, `tagAddedActor` | Study shadow system: static scenery sun and brazier maps, per-frame actor sun and brazier maps, and the depth passes |
| [`npr-telemetry.js`](npr-telemetry.js) | [`npr-telemetry.d.ts`](npr-telemetry.d.ts) | `parseFreeze`, `createGpuTimer`, `parseProf`, `parseSync`, `createTelemetry` | Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies. |
| [`npr-viewport.js`](npr-viewport.js) | [`npr-viewport.d.ts`](npr-viewport.d.ts) | `createGroundPicker`, `createSizeSync`, `VIEW_EASE_RATE`, `PITCH_OBLIQUE`, `PITCH_TOP` | Orthographic camera framing, render-target resize and click-to-ground picking shared by both studies. |
| [`study-illus-actors.js`](study-illus-actors.js) | [`study-illus-actors.d.ts`](study-illus-actors.d.ts) | `createIllustrativeActors`, `createGraphicVfx` | Articulated 0-UV Traveler hero, 2nd-asset Stone Guardian proof, and 60fps graphic ink-rimmed spell VFX. |
| [`study-illus-app.js`](study-illus-app.js) | [`study-illus-app.d.ts`](study-illus-app.d.ts) | `triggerSpell`, `applyPalette`, `setLineScale`, `setToggle`, `updateLabels` | Standalone engine + UI wiring for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D). |
| [`study-illus-glsl-beauty.js`](study-illus-glsl-beauty.js) | [`study-illus-glsl-beauty.d.ts`](study-illus-glsl-beauty.d.ts) | `BEAUTY_VERT`, `BEAUTY_FRAG` | GLSL for the Study #1 beauty pass: banded sun lighting (hard or soft terminator), sun shadow (hard 5-tap or soft Vogel PCF), pen hatching, water. |
| [`study-illus-glsl-post.js`](study-illus-glsl-post.js) | [`study-illus-glsl-post.d.ts`](study-illus-glsl-post.d.ts) | `SUN_DEPTH_VERT`, `SUN_DEPTH_FRAG`, `EDGE_VERT`, `EDGE_FRAG`, `COMP_VERT` | GLSL for the Study #1 sun depth, edge-id and ink composite passes. |
| [`study-illus-palettes.js`](study-illus-palettes.js) | [`study-illus-palettes.d.ts`](study-illus-palettes.d.ts) | `PALETTES` | The three Study #1 colour palettes (Sable / Moebius / Feather-3D): every colour the scene, actors, VFX and shaders read. |
| [`study-illus-scene.js`](study-illus-scene.js) | [`study-illus-scene.d.ts`](study-illus-scene.d.ts) | `buildPartMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildIllustrativeScene` | Clean 0-UV diorama builder for Isolated Study #1: stepped terrace, ruin arch, smooth trees, pier & water. |
| [`study-illus-shaders.js`](study-illus-shaders.js) | [`study-illus-shaders.d.ts`](study-illus-shaders.d.ts) | `createIllustrativePipeline` | Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR. |
| [`study-illus.css`](study-illus.css) | — | — | Clean UI styling for Isolated Study #1 (Illustrative) across desktop and 390px mobile. |
| [`study-illustrative.html`](study-illustrative.html) | — | — | ← add first-line comment |
| [`study-toon-actors.js`](study-toon-actors.js) | [`study-toon-actors.d.ts`](study-toon-actors.d.ts) | `poseHeroParts`, `poseSentinelParts`, `createToonActors` | Articulated GLB heroes and Sentinel, posed per frame. |
| [`study-toon-app.js`](study-toon-app.js) | [`study-toon-app.d.ts`](study-toon-app.d.ts) | `followLamps`, `tick` | Study #2 app: scene setup, input, simulation, canvas sizing and the render loop. |
| [`study-toon-assets/CREDITS.txt`](study-toon-assets/CREDITS.txt) | — | — | ← add first-line comment |
| [`study-toon-dock.js`](study-toon-dock.js) | [`study-toon-dock.d.ts`](study-toon-dock.d.ts) | `createDockRows`, `buttonRow`, `uniformOf`, `sliderRow` | Study #2 dock rows generated from DOCK_ROWS (study-toon-params.js): button rows and sliders, their refresh and the shared-uniform sync. |
| [`study-toon-materials.js`](study-toon-materials.js) | [`study-toon-materials.d.ts`](study-toon-materials.d.ts) | `createStageMats` | Study #2 stage surface materials: repeating floor/stone textures with their normal maps. |
| [`study-toon-motion.js`](study-toon-motion.js) | [`study-toon-motion.d.ts`](study-toon-motion.d.ts) | `createSim`, `syncYawShift`, `setYawShift`, `startSpell`, `snapGridDir` | Study #2 motion: patrol, input walking, spell timing and yaw/pitch smoothing (frozen-mode aware). |
| [`study-toon-params.js`](study-toon-params.js) | [`study-toon-params.d.ts`](study-toon-params.d.ts) | `createToonState`, `applyQueryParams`, `DOCK_ROWS`, `TOGGLES`, `SLIDERS` | Study #2 initial state and URL query parsing (preset, toggles, view, mobile, fire, dock). |
| [`study-toon-scene.js`](study-toon-scene.js) | [`study-toon-scene.d.ts`](study-toon-scene.d.ts) | `buildToonScene` | Study #2 stage facade: builds the reference stage for each preset and animates the brazier crystals. |
| [`study-toon-shaders.js`](study-toon-shaders.js) | [`study-toon-shaders.d.ts`](study-toon-shaders.d.ts) | `createToonPipeline` | Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, the AA modes of npr-aa.js, continuous thin hierarchical outlines. |
| [`study-toon-stress.js`](study-toon-stress.js) | [`study-toon-stress.d.ts`](study-toon-stress.d.ts) | `createToonStress`, `collectParts`, `spiralCells`, `pickCell` | Study #2 actor stress copies: clones hero/Sentinel GLBs onto a walkable grid and poses them per frame. |
| [`study-toon-ui.js`](study-toon-ui.js) | [`study-toon-ui.d.ts`](study-toon-ui.d.ts) | `createToonUi` | Study #2 DOM wiring: labels, preset switching, buttons, sliders and the verdict export. |
| [`study-toon.css`](study-toon.css) | — | — | Clean UI styling for Isolated Study #2 v2 (Advanced Toon) across desktop and 390px mobile. |
| [`study-toon.html`](study-toon.html) | — | — | ← add first-line comment |
| [`toon-cloud-tex.js`](toon-cloud-tex.js) | [`toon-cloud-tex.d.ts`](toon-cloud-tex.d.ts) | `makeCloudTexture`, `noise` | Tileable cloud mask for the ground cloud shadows (cloudsh): fBm built once in JS, so the shader needs a single texture read. |
| [`toon-cutout.js`](toon-cutout.js) | [`toon-cutout.d.ts`](toon-cutout.d.ts) | `createCutoutVariants`, `cutoutMap` | Study #2 alpha cut-out: which meshes have one, and one cached material per cut-out albedo map for the depth and edge passes. |
| [`toon-glb.js`](toon-glb.js) | [`toon-glb.d.ts`](toon-glb.d.ts) | `loadToonGlbs`, `prepGlbHierarchy` | Study #2 GLB actors: loads the character files and wires their glTF hierarchies to toon materials and attributes. |
| [`toon-glsl-beauty-lib.js`](toon-glsl-beauty-lib.js) | [`toon-glsl-beauty-lib.d.ts`](toon-glsl-beauty-lib.d.ts) | `BEAUTY_VERT`, `BEAUTY_FRAG_DECLS`, `BEAUTY_FRAG_POINT` | GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations and point lights. |
| [`toon-glsl-beauty.js`](toon-glsl-beauty.js) | [`toon-glsl-beauty.d.ts`](toon-glsl-beauty.d.ts) | `BEAUTY_FRAG` | GLSL for the Study #2 beauty pass, part 2: fragment main (albedo, normals, cel shading) joined into BEAUTY_FRAG. |
| [`toon-glsl-cloudsh.js`](toon-glsl-cloudsh.js) | [`toon-glsl-cloudsh.d.ts`](toon-glsl-cloudsh.d.ts) | `CLOUDSH_FRAG` | GLSL for the Study #2 ground cloud shadows (cloudsh, cloudshcover, cloudsize, cloudspeed): the cloud mask (toon-cloud-tex.js) read in world space, as a drifting extra occluder of the sun. |
| [`toon-glsl-gbuffer.js`](toon-glsl-gbuffer.js) | [`toon-glsl-gbuffer.d.ts`](toon-glsl-gbuffer.d.ts) | `ALPHA_CUT`, `ALPHA_DECLS`, `ALPHA_TEST`, `DEPTH_PACK_VERT`, `DEPTH_PACK_FRAG` | GLSL for the Study #2 depth-pack, edge G-buffer and edge-mask passes. |
| [`toon-glsl-ink-tiles.js`](toon-glsl-ink-tiles.js) | [`toon-glsl-ink-tiles.d.ts`](toon-glsl-ink-tiles.d.ts) | `INK_TILE_SIZE`, `INK_TILE_CLASSIFY_FRAG`, `INK_TILE_DILATE_FRAG` | GLSL for Study #2 ink-tile classification (16x16 max mask, min/max depth) and 3x3 tile dilation. |
| [`toon-glsl-olgap.js`](toon-glsl-olgap.js) | [`toon-glsl-olgap.d.ts`](toon-glsl-olgap.d.ts) | `OLGAP_MASK`, `OLGAP_COMP` | GLSL for wider ink at depth jumps (olgap): the mask pass packs the jump into its actor channel, the composite widens the line by it. |
| [`toon-glsl-post.js`](toon-glsl-post.js) | [`toon-glsl-post.d.ts`](toon-glsl-post.d.ts) | `COMP_FLAT_FRAG`, `COMP_FRAG` | GLSL for the Study #2 composite pass (sky, outlines); the FXAA and resolve passes live in npr-aa-glsl.js. |
| [`toon-glsl-shadows.js`](toon-glsl-shadows.js) | [`toon-glsl-shadows.d.ts`](toon-glsl-shadows.d.ts) | `SHADOW_FRAG` | GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | soft | off). |
| [`toon-glsl-style.js`](toon-glsl-style.js) | [`toon-glsl-style.d.ts`](toon-glsl-style.d.ts) | `withObjectSpace`, `STYLE_FRAG` | GLSL for the Study #2 brush shadow-band style (brushworld, brushactor) and the cel band edges. |
| [`toon-glsl-sunrim.js`](toon-glsl-sunrim.js) | [`toon-glsl-sunrim.d.ts`](toon-glsl-sunrim.d.ts) | `SUNRIM_COMP` | GLSL for the sun-side rim (sunrim=0|lit), a hard bright band on sun-facing silhouette edges that uses beauty alpha passed by toon-glsl-post.js. |
| [`toon-glsl-vignette.js`](toon-glsl-vignette.js) | [`toon-glsl-vignette.d.ts`](toon-glsl-vignette.d.ts) | `VIGNETTE_COMP` | GLSL for the vignette (vignette=1): a two-band, ink-tinted frame darkening drawn in the composite, before the AA and resolve passes. |
| [`toon-glsl-warm.js`](toon-glsl-warm.js) | [`toon-glsl-warm.d.ts`](toon-glsl-warm.d.ts) | `WARM_FRAG` | GLSL for the Study #2 warm cast shadow (shwarm, shwarmamt): a shadow cast by another object takes a warmer hue than the form shadow. |
| [`toon-ink-tiles.js`](toon-ink-tiles.js) | [`toon-ink-tiles.d.ts`](toon-ink-tiles.d.ts) | `parseInkTileEnabled`, `createInkTilesPass`, `makeFloatTileTarget`, `makeTilePass` | Study #2 16x16 ink-tile classification and 3x3 dilation pass, gated by ?inktile=1 and EXT_color_buffer_float. |
| [`toon-mesh.js`](toon-mesh.js) | [`toon-mesh.d.ts`](toon-mesh.d.ts) | `reserveObjId`, `allocObjId`, `buildToonMesh`, `UNTAGGED_ID`, `releaseObjId` | Study #2 stage mesh builder: merges primitives with normals, UVs, AO and emissive masks. |
| [`toon-palettes.js`](toon-palettes.js) | [`toon-palettes.d.ts`](toon-palettes.d.ts) | `PALETTES` | Study #2 look presets: sky, stone, tints, ink, light and VFX colours for orbitals, hades and frieren. |
| [`toon-particles.js`](toon-particles.js) | [`toon-particles.d.ts`](toon-particles.d.ts) | `createAmbientParticles` | Study #2 optional 1-draw-call 60fps dust/ember motes (off by default). |
| [`toon-pipeline-materials.js`](toon-pipeline-materials.js) | [`toon-pipeline-materials.d.ts`](toon-pipeline-materials.d.ts) | `createSharedUniforms`, `createEdgeMatCache`, `createSurfaceMaterialFactory` | Study #2 pipeline materials: shared uniforms, cached edge G-buffer and beauty surface materials. |
| [`toon-pipeline-post.js`](toon-pipeline-post.js) | [`toon-pipeline-post.d.ts`](toon-pipeline-post.d.ts) | `createPass`, `createPostPasses`, `createPostMaterial` | Study #2 full-screen passes: edge mask and composite, each a quad scene with its own uniforms. |
| [`toon-pipeline-render.js`](toon-pipeline-render.js) | [`toon-pipeline-render.d.ts`](toon-pipeline-render.d.ts) | `renderFrame`, `syncFrameUniforms`, `writesDepth`, `setupEdgeMeshes`, `restoreEdgeMeshes` | Study #2 per-frame passes: shadows (npr-shadows.js), edge G-buffer / inkss depth prepass + mask, beauty, composite, then AA (npr-aa.js). |
| [`toon-pipeline-targets.js`](toon-pipeline-targets.js) | [`toon-pipeline-targets.d.ts`](toon-pipeline-targets.d.ts) | `makeTargets`, `disposeTargets`, `rebuildTargets`, `resizeRig` | Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or scale change. |
| [`toon-stage-ctx.js`](toon-stage-ctx.js) | [`toon-stage-ctx.d.ts`](toon-stage-ctx.d.ts) | `createStageCtx` | Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper. |
| [`toon-stage-s1.js`](toon-stage-s1.js) | [`toon-stage-s1.d.ts`](toon-stage-s1.d.ts) | `buildStageS1` | Study #2 reference-matched low-detail stages (S1): orbitals walkway, hades courtyard, frieren clearing. |
| [`toon-terrain.js`](toon-terrain.js) | [`toon-terrain.d.ts`](toon-terrain.d.ts) | `clearTerrain`, `addSlab`, `LIGHT_POSITIONS`, `groundHeightAt`, `isWalkableAt` | Study #2 stage layout: brazier light positions plus ground height and walkability queries read from the registered slabs. |
| [`toon-vfx.js`](toon-vfx.js) | [`toon-vfx.d.ts`](toon-vfx.d.ts) | `createToonVfx` | Study #2 60fps ShaderMaterial VFX: polar cel crescent slash plus an optional Hades 5-step hit-juice. |
<!-- routing:end -->
