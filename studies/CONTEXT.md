# studies
> Isolated WebGL style studies (Study #1 Illustrative, Study #2 Advanced Toon): pages, shaders, GLB assets, asset-build and verify tools.

Static ES-module pages, no build step. Relative paths (`vendor/`, `controls.js`, `study-toon-assets/`, `lab-portraits/`) resolve inside this folder.

## Serve

The Observatório server (`outputs/isoroll-travessia/server.mjs`, port 8765, root `dist/`) serves this folder through the symlink `dist/studies -> code/isoroll-content/studies` (the only symlinked root its containment check allows). Restart it after editing `server.mjs`.

- Study #2: `http://localhost:8765/studies/study-toon.html` (`?preset=orbitals|hades|frieren&stage=s0|s1&actor=glb`)
- Study #1: `http://localhost:8765/studies/study-illustrative.html`

## Files

- `study-toon*.{html,css,js,d.ts}` (app + `-materials`, `-motion`, `-params`, `-ui`), `study-toon-assets/` (4 GLBs, `textures/`, `CREDITS.txt`): Study #2.
- `study-illus*.{css,js,d.ts}`, `study-illustrative.html`: Study #1.
- `npr-telemetry.js`: telemetry + freeze mode. `golden/`: verifier goldens and `budget.json` (tracked).
- `controls.js`, `vendor/` (three.js, GLTFLoader, fonts + licenses): shared by both. Copies of the Observatório's own.
- `tools/`: `build_toon_assets.py` (Blender, GLBs), `generate_char_atlases.py`, `generate_floor_textures.py`, `gen_orbitals_deck.py` (textures), `verify_studies.py` + `verify_shots.py` (Playwright).

## Verify

`make verify-studies` (needs a browser; not in verify-fast) runs `tools/verify_studies.py`: its own static server rooted here (`STUDIES_BASE=http://host:port` overrides), 10 frozen shots (`freeze=1.5&dock=0`), waits for `window.__studyReady`, then compares the canvas alone (half size) with `golden/<name>.png` (fail: mean diff > 1.5 or > 1% of pixels off by > 24) and `window.__studyStats.draws` with `golden/budget.json` (fail if higher). Page/console errors and HTTP >= 400 fail, except `lab-refs-media/*`. `--update` rewrites goldens and budgets (run it after an intended visual change or an optimization). `STUDIES_EXTRA_QS=bands=3` appends params to every shot (negative test). Debug captures go to `_shots/`.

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
| [`npr-telemetry.js`](npr-telemetry.js) | [`npr-telemetry.d.ts`](npr-telemetry.d.ts) | `parseFreeze`, `createTelemetry`, `FROZEN_SPELL_AGE`, `createGpuTimer` | Honest per-frame telemetry (draws, triangles, GPU time) and deterministic freeze mode shared by both studies. |
| [`npr-viewport.js`](npr-viewport.js) | [`npr-viewport.d.ts`](npr-viewport.d.ts) | `createSizeSync` | Orthographic camera framing and render-target resize shared by both studies. |
| [`study-illus-actors.js`](study-illus-actors.js) | [`study-illus-actors.d.ts`](study-illus-actors.d.ts) | `createIllustrativeActors`, `createGraphicVfx` | Articulated 0-UV Traveler hero, 2nd-asset Stone Guardian proof, and 60fps graphic ink-rimmed spell VFX. |
| [`study-illus-app.js`](study-illus-app.js) | [`study-illus-app.d.ts`](study-illus-app.d.ts) | `triggerSpell`, `applyPalette`, `setLineScale`, `updateLabels`, `tick` | Standalone engine + UI wiring for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D). |
| [`study-illus-scene.js`](study-illus-scene.js) | [`study-illus-scene.d.ts`](study-illus-scene.d.ts) | `buildPartMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildIllustrativeScene` | Clean 0-UV diorama builder for Isolated Study #1: stepped terrace, ruin arch, smooth trees, pier & water. |
| [`study-illus-shaders.js`](study-illus-shaders.js) | [`study-illus-shaders.d.ts`](study-illus-shaders.d.ts) | `createIllustrativePipeline`, `PALETTES` | Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR. |
| [`study-illus.css`](study-illus.css) | — | — | Clean UI styling for Isolated Study #1 (Illustrative) across desktop and 390px mobile. |
| [`study-illustrative.html`](study-illustrative.html) | — | — | ← add first-line comment |
| [`study-toon-actors.js`](study-toon-actors.js) | [`study-toon-actors.d.ts`](study-toon-actors.d.ts) | `createToonActors`, `createToonVfx`, `prepGlbHierarchy` | Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback + 60fps cel/Hades VFX. |
| [`study-toon-app.js`](study-toon-app.js) | [`study-toon-app.d.ts`](study-toon-app.d.ts) | `tick` | Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling). |
| [`study-toon-assets/CREDITS.txt`](study-toon-assets/CREDITS.txt) | — | — | ← add first-line comment |
| [`study-toon-materials.js`](study-toon-materials.js) | [`study-toon-materials.d.ts`](study-toon-materials.d.ts) | `createStageMats` | Study #2 stage surface materials: repeating floor/stone textures with their normal maps. |
| [`study-toon-motion.js`](study-toon-motion.js) | [`study-toon-motion.d.ts`](study-toon-motion.d.ts) | `createSim`, `startSpell`, `stepSim`, `BEARINGS`, `PATROL` | Study #2 motion: patrol, input walking, spell timing and yaw/pitch smoothing (frozen-mode aware). |
| [`study-toon-params.js`](study-toon-params.js) | [`study-toon-params.d.ts`](study-toon-params.d.ts) | `createToonState`, `applyQueryParams` | Study #2 initial state and URL query parsing (preset, stage, toggles, view, mobile, fire, dock). |
| [`study-toon-scene.js`](study-toon-scene.js) | [`study-toon-scene.d.ts`](study-toon-scene.d.ts) | `buildToonMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildToonScene` | Custom 0-UV sanctuary (S0) + reference-matched low-detail stages (S1), welded smooth normals, and 60fps motes for Study #2 Phase 2. |
| [`study-toon-shaders.js`](study-toon-shaders.js) | [`study-toon-shaders.d.ts`](study-toon-shaders.d.ts) | `createToonPipeline`, `PALETTES` | Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, MSAA+FXAA, continuous thin hierarchical outlines. |
| [`study-toon-ui.js`](study-toon-ui.js) | [`study-toon-ui.d.ts`](study-toon-ui.d.ts) | `createToonUi` | Study #2 DOM wiring: labels, preset switching, buttons, sliders and the verdict export. |
| [`study-toon.css`](study-toon.css) | — | — | Clean UI styling for Isolated Study #2 v2 (Advanced Toon) across desktop and 390px mobile. |
| [`study-toon.html`](study-toon.html) | — | — | ← add first-line comment |
| [`tools/build_toon_assets.py`](tools/build_toon_assets.py) | [`tools/build_toon_assets.pyi`](tools/build_toon_assets.pyi) | `make_atlas_material`, `remap_uvs_to_quads`, `assign_swatch_uv`, `set_single_material`, `decimate_obj` | Build 4 reference-matched stylized GLB characters in Blender 5.0.1 (<15k tris, Data-Transferred face normals, articulated parts). |
| [`tools/gen_orbitals_deck.py`](tools/gen_orbitals_deck.py) | [`tools/gen_orbitals_deck.pyi`](tools/gen_orbitals_deck.pyi) | — | ← add first-line comment |
| [`tools/generate_char_atlases.py`](tools/generate_char_atlases.py) | [`tools/generate_char_atlases.pyi`](tools/generate_char_atlases.pyi) | `tint_image`, `paint_body`, `paint_eyes`, `paint_hair`, `paint_wear` | Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes. |
| [`tools/generate_floor_textures.py`](tools/generate_floor_textures.py) | [`tools/generate_floor_textures.pyi`](tools/generate_floor_textures.pyi) | `height_to_normal_rgba`, `build_orbitals_floor`, `build_hades_floor`, `build_hades_stone_ink`, `build_frieren_floor_iso` | Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2. |
| [`tools/verify_shots.py`](tools/verify_shots.py) | [`tools/verify_shots.pyi`](tools/verify_shots.pyi) | `start_server`, `is_local_only`, `half`, `capture`, `diff_stats` | Helpers for verify_studies.py: shot list, static server, canvas capture, golden comparison. |
| [`tools/verify_studies.py`](tools/verify_studies.py) | [`tools/verify_studies.pyi`](tools/verify_studies.pyi) | `run_shot`, `main` | Playwright verifier for Study #1 (illustrative) and Study #2 (toon): errors, golden images, draw budget. |
<!-- routing:end -->
