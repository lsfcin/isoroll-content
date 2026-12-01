# studies
> Isolated WebGL style studies (Study #1 Illustrative, Study #2 Advanced Toon): pages, shaders, GLB assets, asset-build and verify tools.

Static ES-module pages, no build step. Relative paths (`vendor/`, `controls.js`, `study-toon-assets/`, `lab-portraits/`) resolve inside this folder.

## Serve

The Observatório server (`outputs/isoroll-travessia/server.mjs`, port 8765, root `dist/`) serves this folder through the symlink `dist/studies -> code/isoroll-content/studies` (the only symlinked root its containment check allows). Restart it after editing `server.mjs`.

- Study #2: `http://localhost:8765/studies/study-toon.html` (`?preset=orbitals|hades|frieren&stage=s0|s1&actor=glb`)
- Study #1: `http://localhost:8765/studies/study-illustrative.html`

## Files

- `study-toon*.{html,css,js,d.ts}`, `study-toon-assets/` (4 GLBs, `textures/`, `CREDITS.txt`): Study #2.
- `study-illus*.{css,js,d.ts}`, `study-illustrative.html`: Study #1.
- `controls.js`, `vendor/` (three.js, GLTFLoader, fonts + licenses): shared by both. Copies of the Observatório's own.
- `tools/`: `build_toon_assets.py` (Blender, GLBs), `generate_char_atlases.py`, `generate_floor_textures.py`, `gen_orbitals_deck.py` (textures), `verify_studies.py` (Playwright).

## Verify

`/mnt/workspace/.venv/bin/python -I studies/tools/verify_studies.py` screenshots both studies to `_shots/` and fails on any page error, console error or HTTP 4xx. `STUDIES_BASE=http://localhost:PORT` overrides the server origin.

## Local-only (gitignored)

- `lab-refs-media`: symlink to `outputs/isoroll-travessia/dist/lab-refs-media` (third-party game art; the pages show it as target reference). Missing it only breaks the reference thumbnails.
- `tools/raw_bases/`: licensed VRM base (`Seed-san.glb`, `previews/`, `seed_inspect/`) read by the asset builders. Copy it from `outputs/isoroll-travessia/tools/raw_bases/`. Never commit.
- `_shots/`: verifier screenshots.

<!-- routing:start -->
## Routing

| File | Interface | API | Description |
|------|-----------|-----|-------------|
| [`controls.js`](controls.js) | [`controls.d.ts`](controls.d.ts) | `controls` | Camera and movement controls share screen-space axes between mouse, keys and touch. |
| [`study-illus-actors.js`](study-illus-actors.js) | [`study-illus-actors.d.ts`](study-illus-actors.d.ts) | `createIllustrativeActors`, `createGraphicVfx` | Articulated 0-UV Traveler hero, 2nd-asset Stone Guardian proof, and 60fps graphic ink-rimmed spell VFX. |
| [`study-illus-app.js`](study-illus-app.js) | [`study-illus-app.d.ts`](study-illus-app.d.ts) | `triggerSpell`, `applyPalette`, `setLineScale`, `updateLabels`, `syncSize` | Standalone engine + UI wiring for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D). |
| [`study-illus-scene.js`](study-illus-scene.js) | [`study-illus-scene.d.ts`](study-illus-scene.d.ts) | `buildPartMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildIllustrativeScene` | Clean 0-UV diorama builder for Isolated Study #1: stepped terrace, ruin arch, smooth trees, pier & water. |
| [`study-illus-shaders.js`](study-illus-shaders.js) | [`study-illus-shaders.d.ts`](study-illus-shaders.d.ts) | `createIllustrativePipeline`, `PALETTES` | Pure NPR ShaderMaterial pipeline for Isolated Study #1 (Illustrative: Sable / Moebius / Feather-3D) — zero PBR. |
| [`study-illus.css`](study-illus.css) | — | — | Clean UI styling for Isolated Study #1 (Illustrative) across desktop and 390px mobile. |
| [`study-illustrative.html`](study-illustrative.html) | — | — | ← add first-line comment |
| [`study-toon-actors.js`](study-toon-actors.js) | [`study-toon-actors.d.ts`](study-toon-actors.d.ts) | `createToonActors`, `createToonVfx`, `prepGlbHierarchy` | Phase 2 GLB articulated anime/heroic actors + Sentinel 2nd-asset + v2 primitive fallback + 60fps cel/Hades VFX. |
| [`study-toon-app.js`](study-toon-app.js) | [`study-toon-app.d.ts`](study-toon-app.d.ts) | `loadRepeatTex`, `triggerSpell`, `applyPreset`, `updateLabels`, `syncSize` | Standalone engine + UI wiring for Isolated Study #2 Phase 2 (GLB actors, UV textures, S0/S1 stages, 12fps shadow throttling). |
| [`study-toon-assets/CREDITS.txt`](study-toon-assets/CREDITS.txt) | — | — | ← add first-line comment |
| [`study-toon-scene.js`](study-toon-scene.js) | [`study-toon-scene.d.ts`](study-toon-scene.d.ts) | `buildToonMesh`, `groundHeightAt`, `isWaterAt`, `isWalkableAt`, `buildToonScene` | Custom 0-UV sanctuary (S0) + reference-matched low-detail stages (S1), welded smooth normals, and 60fps motes for Study #2 Phase 2. |
| [`study-toon-shaders.js`](study-toon-shaders.js) | [`study-toon-shaders.d.ts`](study-toon-shaders.d.ts) | `createToonPipeline`, `PALETTES` | Pure NPR ShaderMaterial v2 pipeline for Isolated Study #2: zero gradients, real shadowed local lights, MSAA+FXAA, continuous thin hierarchical outlines. |
| [`study-toon.css`](study-toon.css) | — | — | Clean UI styling for Isolated Study #2 v2 (Advanced Toon) across desktop and 390px mobile. |
| [`study-toon.html`](study-toon.html) | — | — | ← add first-line comment |
| [`tools/build_toon_assets.py`](tools/build_toon_assets.py) | [`tools/build_toon_assets.pyi`](tools/build_toon_assets.pyi) | `make_atlas_material`, `remap_uvs_to_quads`, `assign_swatch_uv`, `set_single_material`, `decimate_obj` | Build 4 reference-matched stylized GLB characters in Blender 5.0.1 (<15k tris, Data-Transferred face normals, articulated parts). |
| [`tools/gen_orbitals_deck.py`](tools/gen_orbitals_deck.py) | [`tools/gen_orbitals_deck.pyi`](tools/gen_orbitals_deck.pyi) | — | ← add first-line comment |
| [`tools/generate_char_atlases.py`](tools/generate_char_atlases.py) | [`tools/generate_char_atlases.pyi`](tools/generate_char_atlases.pyi) | `tint_image`, `paint_body`, `paint_eyes`, `paint_hair`, `paint_wear` | Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes. |
| [`tools/generate_floor_textures.py`](tools/generate_floor_textures.py) | [`tools/generate_floor_textures.pyi`](tools/generate_floor_textures.pyi) | `height_to_normal_rgba`, `build_orbitals_floor`, `build_hades_floor`, `build_hades_stone_ink`, `build_frieren_floor_iso` | Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2. |
| [`tools/verify_studies.py`](tools/verify_studies.py) | [`tools/verify_studies.pyi`](tools/verify_studies.pyi) | — | Playwright verification + screenshot capture for Study #1 (illustrative) and Study #2 (toon). |
| [`vendor/BufferGeometryUtils.js`](vendor/BufferGeometryUtils.js) | [`vendor/BufferGeometryUtils.d.ts`](vendor/BufferGeometryUtils.d.ts) | `computeMikkTSpaceTangents`, `mergeGeometries`, `mergeAttributes`, `deepCloneAttribute`, `interleaveAttributes` | ← add first-line comment |
| [`vendor/GLTFLoader.js`](vendor/GLTFLoader.js) | [`vendor/GLTFLoader.d.ts`](vendor/GLTFLoader.d.ts) | `GLTFRegistry`, `createDefaultMaterial`, `addUnknownExtensionsToUserData`, `assignExtrasToUserData`, `addMorphTargets` | ← add first-line comment |
| [`vendor/cormorantgaramond-OFL.txt`](vendor/cormorantgaramond-OFL.txt) | — | — | ← add first-line comment |
| [`vendor/dmsans-OFL.txt`](vendor/dmsans-OFL.txt) | — | — | ← add first-line comment |
| [`vendor/three.core.min.js`](vendor/three.core.min.js) | — | — | ← add first-line comment |
| [`vendor/three.module.min.js`](vendor/three.module.min.js) | [`vendor/three.module.min.d.ts`](vendor/three.module.min.d.ts) | — | ← add first-line comment |
<!-- routing:end -->
