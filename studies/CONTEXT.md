# studies
> Isolated WebGL style studies (Study #1 Illustrative, Study #2 Advanced Toon): pages, shaders, GLB assets, asset-build and verify tools.

Static ES-module pages, no build step. Relative paths (`vendor/`, `controls.js`, `study-toon-assets/`, `lab-portraits/`) resolve inside this folder.

## Serve

The Observatório server (`outputs/isoroll-travessia/server.mjs`, port 8765, root `dist/`) serves this folder through the symlink `dist/studies -> code/isoroll-content/studies` (the only symlinked root its containment check allows). Restart it after editing `server.mjs`.

- Study #2: `http://localhost:8765/studies/study-toon.html` (`?preset=orbitals|hades|frieren&stage=s0|s1&actor=glb`)
- Study #1: `http://localhost:8765/studies/study-illustrative.html`

## Files

- `study-toon*.{html,css,js,d.ts}` (app + `-materials`, `-motion`, `-params`, `-ui`), `study-toon-assets/` (4 GLBs, `textures/`, `CREDITS.txt`): Study #2. Camera yaw: two independent toggles, `yawshift=0|22.5` (default 22.5, oblique views) and `yawtop=0|22.5` (default 0, top view); `state.overhead` picks the active one and the view eases to its own shift.
- `study-illus*.{css,js,d.ts}`, `study-illustrative.html`: Study #1 (GLSL in `study-illus-glsl-{beauty,post}.js`, colours in `study-illus-palettes.js`).
- `npr-shadows.js` (+ `npr-shadow-proxies.js`, `npr-ground-shadow.js`, `npr-shadow-taps-glsl.js`, `toon-glsl-shadows.js`, `toon-glsl-ground.js`): Study #2 shadows (actors cast from their full mesh; depth bias is set in metres per map, and scenery gets only an epsilon against the actor-only maps); URL params and dock buttons, first = default: `selfsh=1|0` (0 = performance option), `shedge=hard|soft|ch` (shadow edge; `soft` = Study #1's recipe, one GLSL function `softShadowLit` shared through `npr-shadow-taps-glsl.js`: 12 Vogel taps turned per pixel by interleaved gradient noise, on sun and brazier maps; `ch` = contact-hardening: 4 blocker + 6 filter taps live, and static sun shadow on up-facing ground baked once per static redraw by `npr-ground-shadow.js`), `shrad=<texels>` (`soft` disk radius, 1-24, default 16), `shsize=<m>` (light size, `ch` only; dock slider). Dock rows are generated from `DOCK_ROWS` in `study-toon-params.js` by `study-toon-dock.js`, which also pushes the `uniform` rows to the shaders. Shadow style (`toon-glsl-style.js`, default = today's look): `shstyle=flat|dots|brush` (how the shadow band is drawn: dots = world-space halftone, dot size from the shade amount, `dotpitch` m; brush = band threshold and sun-map lookup moved by one world-space stroke-noise tap). The light stays hard. Brazier lights follow their floating crystals (`ptorbit=1|0`, default 1: bob plus a 0.25 m circle every 8 s, lamps half a turn apart; 0 = static lights); a moved light redraws only its static brazier maps, and point-light N.L is banded like the sun. Frieren floor: grass normal = the soft map, stone floors keep hard ones; one recipe, `tools/generate_floor_textures.py`.
- `npr-aa.js` (+ `npr-aa-glsl.js`): Study #2 anti-aliasing; URL params and dock buttons, first = default: `aa=ss15c|ssink|fxaa|off` (ss15c = no MSAA, beauty/edge/ink at 1.5x with dpr x scale <= 2; ssink = beauty 1x + MSAA, edge/mask/ink 1.5x; no phone fallback), `rscale=1|0.75|0.5` (internal resolution, multiplies the aa scale; the last pass upscales and skips FXAA; ink stays 1 internal pixel) and `rsup=linear|nearest` (upscale filter).
- `npr-telemetry.js`: telemetry + freeze mode. `golden/`: verifier goldens and `budget.json` (tracked).
- `controls.js`, `vendor/` (three.js, GLTFLoader, fonts + licenses): shared by both. Copies of the Observatório's own.
- `tools/`: `build_toon_assets.py` + `toon_build_*.py` (Blender, GLBs: `blender -b -P tools/build_toon_assets.py`, `TOON_BUILD_OUT=<dir>` redirects the output), `generate_char_atlases.py`, `generate_floor_textures.py`, `gen_orbitals_deck.py` (textures), `verify_studies.py` + `verify_shots.py` (Playwright).

## Verify

`make verify-studies` (needs a browser; not in verify-fast) runs `tools/verify_studies.py`: its own static server rooted here (`STUDIES_BASE=http://host:port` overrides), 11 frozen shots (`freeze=1.5&dock=0`), waits for `window.__studyReady`, then compares the canvas alone (half size) with `golden/<name>.png` (fail: mean diff > 1.5 or > 1% of pixels off by > 24) and `window.__studyStats.draws` with `golden/budget.json` (fail if higher). Page/console errors and HTTP >= 400 fail, except `lab-refs-media/*`. `--update` rewrites goldens and budgets (run it after an intended visual change or an optimization). `STUDIES_EXTRA_QS=bands=3` appends params to every shot (negative test). Debug captures go to `_shots/`.

`npr-telemetry.js` (both pages): draws and triangles over the whole frame (`renderer.info.autoReset` off), GPU time via `EXT_disjoint_timer_query_webgl2` (`gpu n/a` if absent), fps/p95 are frame-to-frame intervals (vsync hits). `?freeze=<s>` fixes sim time, stops auto-patrol, forces the shadow pass every frame; `fire=1` holds a spell at a fixed progress.

`tools/bench_studies.py --label X [--qs ..] [--states ..] [--flat-out]`: per-pass GPU ms (`?prof=1` -> `__studyStats.passes`) over aa x desktop/mobile x stages on the real GPU (ANGLE Vulkan; the verifier's SwiftShader args are CPU), writes `_shots/bench-X.{json,md}`.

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
| [`npr-ground-shadow.js`](npr-ground-shadow.js) | [`npr-ground-shadow.d.ts`](npr-ground-shadow.d.ts) | `createGroundShadow`, `GROUND_SIZE` | Ground shadow bake (shedge=ch): static scenery sun shadow on the ground, soft with blocker distance, computed once per static redraw |
| [`npr-shadow-casters.js`](npr-shadow-casters.js) | [`npr-shadow-casters.d.ts`](npr-shadow-casters.d.ts) | `createStaticCasters` | Study #2 static shadow casters (shcast): which scenery faces the sun and brazier maps hold, and the depth bias that goes with each choice. |
| [`npr-shadow-proxies.js`](npr-shadow-proxies.js) | [`npr-shadow-proxies.d.ts`](npr-shadow-proxies.d.ts) | `actorBounds`, `withDepthSwap`, `LAYER_ACTOR` | Actor shadow casters: the visible world bounds that fit the dynamic sun map, and the material swap that draws only the casters |
| [`npr-shadow-taps-glsl.js`](npr-shadow-taps-glsl.js) | [`npr-shadow-taps-glsl.d.ts`](npr-shadow-taps-glsl.d.ts) | `SHADOW_TAPS`, `SOFT_SHADOW` | GLSL shared by both studies' shadow maps: one packed-depth tap, the Vogel disk, and the soft edge of Study #1 (shedge=soft in Study #2). |
| [`npr-shadows.js`](npr-shadows.js) | [`npr-shadows.d.ts`](npr-shadows.d.ts) | `createShadows`, `PT_SHADOW_SIZE`, `PT_LIGHT_RADIUS`, `SH_SIZE_DEFAULT`, `clearTo` | Study shadow system: static scenery sun and brazier maps, per-frame actor sun and brazier maps, and the depth passes |
| [`npr-telemetry.js`](npr-telemetry.js) | [`npr-telemetry.d.ts`](npr-telemetry.d.ts) | `parseFreeze`, `createGpuTimer`, `parseProf`, `createTelemetry`, `FROZEN_SPELL_AGE` | Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies. |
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
| [`study-toon-actors.js`](study-toon-actors.js) | [`study-toon-actors.d.ts`](study-toon-actors.d.ts) | `createToonActors` | Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback, posed per frame. |
| [`study-toon-app.js`](study-toon-app.js) | [`study-toon-app.d.ts`](study-toon-app.d.ts) | `followLamps`, `tick` | Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling). |
| [`study-toon-assets/CREDITS.txt`](study-toon-assets/CREDITS.txt) | — | — | ← add first-line comment |
| [`study-toon-dock.js`](study-toon-dock.js) | [`study-toon-dock.d.ts`](study-toon-dock.d.ts) | `createDockRows`, `buttonRow`, `sliderRow` | Study #2 dock rows generated from DOCK_ROWS (study-toon-params.js): button rows and sliders, their refresh and the shared-uniform sync. |
| [`study-toon-materials.js`](study-toon-materials.js) | [`study-toon-materials.d.ts`](study-toon-materials.d.ts) | `createStageMats` | Study #2 stage surface materials: repeating floor/stone textures with their normal maps. |
| [`study-toon-motion.js`](study-toon-motion.js) | [`study-toon-motion.d.ts`](study-toon-motion.d.ts) | `createSim`, `syncYawShift`, `setYawShift`, `startSpell`, `stepSim` | Study #2 motion: patrol, input walking, spell timing and yaw/pitch smoothing (frozen-mode aware). |
| [`study-toon-params.js`](study-toon-params.js) | [`study-toon-params.d.ts`](study-toon-params.d.ts) | `createToonState`, `applyQueryParams`, `DOCK_ROWS`, `TOGGLES`, `SLIDERS` | Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock). |
| [`study-toon-scene.js`](study-toon-scene.js) | [`study-toon-scene.d.ts`](study-toon-scene.d.ts) | `buildToonScene` | Study #2 stage facade: builds the S0 sanctuary or an S1 reference stage per preset, plus the pennant flag and brazier crystals. |
| [`study-toon-shaders.js`](study-toon-shaders.js) | [`study-toon-shaders.d.ts`](study-toon-shaders.d.ts) | `createToonPipeline` | Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, the AA modes of npr-aa.js, continuous thin hierarchical outlines. |
| [`study-toon-ui.js`](study-toon-ui.js) | [`study-toon-ui.d.ts`](study-toon-ui.d.ts) | `createToonUi` | Study #2 DOM wiring: labels, preset switching, buttons, sliders and the verdict export. |
| [`study-toon.css`](study-toon.css) | — | — | Clean UI styling for Isolated Study #2 v2 (Advanced Toon) across desktop and 390px mobile. |
| [`study-toon.html`](study-toon.html) | — | — | ← add first-line comment |
| [`toon-cutout.js`](toon-cutout.js) | [`toon-cutout.d.ts`](toon-cutout.d.ts) | `createCutoutVariants`, `cutoutMap` | Study #2 alpha cut-out: which meshes have one, and one cached material per cut-out albedo map for the depth and edge passes. |
| [`toon-flag.js`](toon-flag.js) | [`toon-flag.d.ts`](toon-flag.d.ts) | `createToonFlag` | Study #2 animated 12fps pennant flag (stage S0 only, double-sided cloth). |
| [`toon-glb-ilm.js`](toon-glb-ilm.js) | [`toon-glb-ilm.d.ts`](toon-glb-ilm.d.ts) | `addIlm` | Per-vertex ILM data for GLB actors (aIlm): the GLBs carry no baked AO, so the cavity is measured from the rest-pose geometry once at load. |
| [`toon-glb.js`](toon-glb.js) | [`toon-glb.d.ts`](toon-glb.d.ts) | `prepGlbHierarchy`, `loadToonGlbs` | Study #2 GLB actors: wires a loaded glTF hierarchy to toon materials, attributes and hulls, and loads the character files. |
| [`toon-glsl-beauty-lib.js`](toon-glsl-beauty-lib.js) | [`toon-glsl-beauty-lib.d.ts`](toon-glsl-beauty-lib.d.ts) | `BEAUTY_VERT`, `BEAUTY_FRAG_DECLS`, `BEAUTY_FRAG_POINT` | GLSL for the Study #2 beauty pass, part 1: vertex shader plus the fragment declarations and point lights. |
| [`toon-glsl-beauty.js`](toon-glsl-beauty.js) | [`toon-glsl-beauty.d.ts`](toon-glsl-beauty.d.ts) | `BEAUTY_FRAG` | GLSL for the Study #2 beauty pass, part 2: fragment main (albedo, normals, water, cel shading) joined into BEAUTY_FRAG. |
| [`toon-glsl-cloudsh.js`](toon-glsl-cloudsh.js) | [`toon-glsl-cloudsh.d.ts`](toon-glsl-cloudsh.d.ts) | `CLOUDSH_FRAG` | GLSL for the Study #2 ground cloud shadows (cloudsh, cloudshcover): the sky's cloud mask read in world space, as a drifting extra occluder of the sun. |
| [`toon-glsl-gbuffer.js`](toon-glsl-gbuffer.js) | [`toon-glsl-gbuffer.d.ts`](toon-glsl-gbuffer.d.ts) | `ALPHA_CUT`, `ALPHA_DECLS`, `ALPHA_TEST`, `DEPTH_PACK_VERT`, `DEPTH_PACK_FRAG` | GLSL for the Study #2 depth-pack, edge G-buffer, inverted-hull and edge-mask passes. |
| [`toon-glsl-ground.js`](toon-glsl-ground.js) | [`toon-glsl-ground.d.ts`](toon-glsl-ground.d.ts) | `GROUND_HALF`, `GROUND_CAM`, `GROUND_LOOKUP`, `GROUND_VERT`, `GROUND_FRAG` | GLSL for the Study #2 ground shadow bake (shedge=ch): the bake pass and the one-tap lookup the beauty pass reads |
| [`toon-glsl-ilm.js`](toon-glsl-ilm.js) | [`toon-glsl-ilm.d.ts`](toon-glsl-ilm.d.ts) | `ILM_FRAG` | GLSL for per-vertex ILM (ilm=1): a per-vertex bias on the sun N.L before the cel band, so creases drop into shadow sooner and protruding parts stay lit. |
| [`toon-glsl-inkboil.js`](toon-glsl-inkboil.js) | [`toon-glsl-inkboil.d.ts`](toon-glsl-inkboil.d.ts) | `INKBOIL_COMP` | GLSL for the 12 fps line boil (inkboil): the composite reads the ink mask through a small screen-space offset that changes pose 12 times a second. |
| [`toon-glsl-olgap.js`](toon-glsl-olgap.js) | [`toon-glsl-olgap.d.ts`](toon-glsl-olgap.d.ts) | `OLGAP_MASK`, `OLGAP_COMP` | GLSL for wider ink at depth jumps (olgap): the mask pass packs the jump into its actor channel, the composite widens the line by it. |
| [`toon-glsl-post.js`](toon-glsl-post.js) | [`toon-glsl-post.d.ts`](toon-glsl-post.d.ts) | `COMP_FRAG` | GLSL for the Study #2 composite pass (sky, outlines); the FXAA and resolve passes live in npr-aa-glsl.js. |
| [`toon-glsl-shadows.js`](toon-glsl-shadows.js) | [`toon-glsl-shadows.d.ts`](toon-glsl-shadows.d.ts) | `CH_CHAIN`, `SHADOW_FRAG` | GLSL for the Study #2 shadow sampling: sun maps, brazier maps and one shared edge filter (hard | soft | ch). |
| [`toon-glsl-skycloud.js`](toon-glsl-skycloud.js) | [`toon-glsl-skycloud.d.ts`](toon-glsl-skycloud.d.ts) | `SKYCLOUD_GLSL` | GLSL spliced into the composite pass: toon clouds painted over the sky colour from one read of the precomputed cloud mask. |
| [`toon-glsl-style.js`](toon-glsl-style.js) | [`toon-glsl-style.d.ts`](toon-glsl-style.d.ts) | `withObjectSpace`, `STYLE_FRAG` | GLSL for the Study #2 shadow-band style (shstyle = flat | dots | brush, dotpitch) and the cel band edges. |
| [`toon-glsl-sunrim.js`](toon-glsl-sunrim.js) | [`toon-glsl-sunrim.d.ts`](toon-glsl-sunrim.d.ts) | `SUNRIM_COMP` | GLSL for the sun-side rim (sunrim=1), in the composite: a hard bright band on a silhouette edge, only where the sun is on that side. |
| [`toon-glsl-terrace.js`](toon-glsl-terrace.js) | [`toon-glsl-terrace.d.ts`](toon-glsl-terrace.d.ts) | `TERRACE_FRAG` | GLSL for terraced normals (terrace=1): snaps the shade normal to a grid of angles so curves light in flat facets, like painted planes. |
| [`toon-glsl-vignette.js`](toon-glsl-vignette.js) | [`toon-glsl-vignette.d.ts`](toon-glsl-vignette.d.ts) | `VIGNETTE_COMP` | GLSL for the vignette (vignette=1): a two-band, ink-tinted frame darkening drawn in the composite, before the AA and resolve passes. |
| [`toon-glsl-warm.js`](toon-glsl-warm.js) | [`toon-glsl-warm.d.ts`](toon-glsl-warm.d.ts) | `WARM_FRAG` | GLSL for the Study #2 warm cast shadow (shwarm, shwarmamt): a shadow cast by another object takes a warmer hue than the form shadow. |
| [`toon-mesh.js`](toon-mesh.js) | [`toon-mesh.d.ts`](toon-mesh.d.ts) | `reserveObjId`, `allocObjId`, `buildToonMesh`, `setToonAttributes`, `UNTAGGED_ID` | Study #2 mesh builder: merges primitives with proxy normals, welded smooth normals, UVs, spec and emissive masks. |
| [`toon-palettes.js`](toon-palettes.js) | [`toon-palettes.d.ts`](toon-palettes.d.ts) | `PALETTES` | Study #2 look presets: sky, stone, tints, ink, light and VFX colours for orbitals, hades and frieren. |
| [`toon-particles.js`](toon-particles.js) | [`toon-particles.d.ts`](toon-particles.d.ts) | `createAmbientParticles` | Study #2 optional 1-draw-call 60fps dust/ember motes (off by default). |
| [`toon-pipeline-materials.js`](toon-pipeline-materials.js) | [`toon-pipeline-materials.d.ts`](toon-pipeline-materials.d.ts) | `createSharedUniforms`, `createEdgeMatCache`, `createSurfaceMaterialFactory`, `createHullMaterialFactory` | Study #2 pipeline materials: shared uniforms, cached edge G-buffer, beauty surface and hull materials. |
| [`toon-pipeline-post.js`](toon-pipeline-post.js) | [`toon-pipeline-post.d.ts`](toon-pipeline-post.d.ts) | `createPass`, `createPostPasses` | Study #2 full-screen passes: edge mask and composite, each a quad scene with its own uniforms. |
| [`toon-pipeline-render.js`](toon-pipeline-render.js) | [`toon-pipeline-render.d.ts`](toon-pipeline-render.d.ts) | `renderFrame`, `syncFrameUniforms`, `renderEdgePass` | Study #2 per-frame passes: shadows (npr-shadows.js), beauty, edge G-buffer and mask, composite, then the AA passes of npr-aa.js. |
| [`toon-pipeline-targets.js`](toon-pipeline-targets.js) | [`toon-pipeline-targets.d.ts`](toon-pipeline-targets.d.ts) | `makeTargets`, `disposeTargets`, `rebuildTargets`, `resizeRig` | Study #2 render targets: the beauty/edge/mask/comp stack, and their rebuild on resize or MSAA change. |
| [`toon-primitives.js`](toon-primitives.js) | [`toon-primitives.d.ts`](toon-primitives.d.ts) | `buildV2Hero`, `buildV2Sentinel` | Study #2 v2 primitive actors: the Astra hero and Sentinel built from toon primitives (GLB fallback). |
| [`toon-skycloud-tex.js`](toon-skycloud-tex.js) | [`toon-skycloud-tex.d.ts`](toon-skycloud-tex.d.ts) | `makeCloudTexture`, `noise` | Tileable cloud mask for the sky pass (skycloud): fBm built once in JS, so the shader needs a single texture read. |
| [`toon-stage-ctx.js`](toon-stage-ctx.js) | [`toon-stage-ctx.d.ts`](toon-stage-ctx.d.ts) | `createStageCtx` | Study #2 stage builder context: the tagged-mesh root, slot bookkeeping and the shared brazier-crystal helper. |
| [`toon-stage-s0.js`](toon-stage-s0.js) | [`toon-stage-s0.d.ts`](toon-stage-s0.d.ts) | `buildStageS0`, `addWaterDisc` | Study #2 custom 0-UV sanctuary stage (S0): terrace, pillars, arch, braziers, pier, trees and the water disc. |
| [`toon-stage-s1.js`](toon-stage-s1.js) | [`toon-stage-s1.d.ts`](toon-stage-s1.d.ts) | `buildStageS1` | Study #2 reference-matched low-detail stages (S1): orbitals walkway, hades courtyard, frieren clearing. |
| [`toon-terrain.js`](toon-terrain.js) | [`toon-terrain.d.ts`](toon-terrain.d.ts) | `clearTerrain`, `addSlab`, `addWater`, `LIGHT_POSITIONS`, `groundHeightAt` | Study #2 stage layout: brazier light positions plus ground height, water and walkability queries read from the registered slabs. |
| [`toon-vfx.js`](toon-vfx.js) | [`toon-vfx.d.ts`](toon-vfx.d.ts) | `createToonVfx` | Study #2 60fps ShaderMaterial VFX: polar cel crescent slash plus an optional Hades 5-step hit-juice. |
<!-- routing:end -->
