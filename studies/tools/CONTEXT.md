# tools
> Asset builders (Blender GLBs, atlases, floor textures) and the Playwright verify and bench scripts for the studies pages.
> spec: none

<!-- routing:start -->
## Routing

| File | Interface | API | Description |
|------|-----------|-----|-------------|
| [`bench_studies.py`](bench_studies.py) | [`bench_studies.pyi`](bench_studies.pyi) | `matrix`, `run_state`, `run_once`, `fmt`, `table` | Benchmark Study #2: per-pass GPU ms for a matrix of page states |
| [`build_toon_assets.py`](build_toon_assets.py) | [`build_toon_assets.pyi`](build_toon_assets.pyi) | — | Build the 4 Study #2 GLB characters in Blender 5.0.1: `blender -b -P build_toon_assets.py` (TOON_BUILD_OUT=<dir> redirects the output). |
| [`floor_bake_painted.py`](floor_bake_painted.py) | [`floor_bake_painted.pyi`](floor_bake_painted.pyi) | `gaussian`, `shade_grass`, `kuwahara`, `wrap_edge_diff`, `bake` | Offline bake of the Frieren grass floor albedo: isotropic grass shading + wrap-around Kuwahara (painterly) filter. |
| [`floor_grass_normals.py`](floor_grass_normals.py) | [`floor_grass_normals.pyi`](floor_grass_normals.pyi) | `load_height`, `slope_stats`, `wrap_edge_diff_nm`, `bake_soft` | Offline soft normal map for the Frieren grass floor: broad mounds from a blurred height, no per-clump facets. |
| [`floor_tex_kit.py`](floor_tex_kit.py) | [`floor_tex_kit.pyi`](floor_tex_kit.pyi) | `height_to_normal_rgba`, `periodic_grid`, `Canvas`, `line`, `poly` | Shared canvas for the floor texture generators: wrapped (seamless) drawing + height-to-normal save. |
| [`gen_orbitals_deck.py`](gen_orbitals_deck.py) | [`gen_orbitals_deck.pyi`](gen_orbitals_deck.pyi) | — | ← add first-line comment |
| [`generate_char_atlases.py`](generate_char_atlases.py) | [`generate_char_atlases.pyi`](generate_char_atlases.pyi) | `tint_image`, `paint_body`, `paint_eyes`, `paint_hair`, `paint_wear` | Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes. |
| [`generate_floor_textures.py`](generate_floor_textures.py) | [`generate_floor_textures.pyi`](generate_floor_textures.pyi) | `build_orbitals_floor`, `build_hades_floor`, `build_hades_stone_ink`, `build_frieren_floor_iso`, `verify_textures` | Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2. |
| [`toon_build_config.py`](toon_build_config.py) | [`toon_build_config.pyi`](toon_build_config.pyi) | — | Paths and atlas UV boxes for the Study #2 Blender builders (TOON_BUILD_OUT redirects the GLB output). |
| [`toon_build_export.py`](toon_build_export.py) | [`toon_build_export.pyi`](toon_build_export.pyi) | `assert_no_skirt_clipping`, `finalize_and_export`, `render_preview` | Assemble a character's part hierarchy, ground and check it, export the GLB, render the workbench preview. |
| [`toon_build_frieren.py`](toon_build_frieren.py) | [`toon_build_frieren.pyi`](toon_build_frieren.pyi) | `build_frieren` | Frieren character: pointed elf ears, silver twin-tails, white+gold mantle, arcane staff. |
| [`toon_build_hades.py`](toon_build_hades.py) | [`toon_build_hades.pyi`](toon_build_hades.pyi) | `build_hades` | Hades character: heroic 1:6.2 proportions, spiky raven hair, crimson chiton + gold pauldron + Stygian blade. |
| [`toon_build_mesh.py`](toon_build_mesh.py) | [`toon_build_mesh.pyi`](toon_build_mesh.pyi) | `make_atlas_material`, `remap_uvs_to_quads`, `assign_swatch_uv`, `set_single_material`, `decimate_obj` | Blender helpers for the Study #2 builders: atlas material, UV remap, mesh primitives, join, origin, boots. |
| [`toon_build_orbitals.py`](toon_build_orbitals.py) | [`toon_build_orbitals.pyi`](toon_build_orbitals.pyi) | `build_orbitals` | Orbitals character: cyan topknot bun + cream top + yellow/teal mega-pack. |
| [`toon_build_seedsan.py`](toon_build_seedsan.py) | [`toon_build_seedsan.pyi`](toon_build_seedsan.pyi) | `load_posed_seedsan`, `prepare_seedsan`, `split_wear_into_parts` | Seed-san base for the Study #2 builders: import, relaxed arm pose, wear clean-up, per-bone split, head prep. |
| [`toon_build_sentinel.py`](toon_build_sentinel.py) | [`toon_build_sentinel.pyi`](toon_build_sentinel.pyi) | `build_sentinel` | Sentinel character: second-asset proof, a stylized chamfered runic construct built from primitives only. |
| [`verify_shots.py`](verify_shots.py) | [`verify_shots.pyi`](verify_shots.pyi) | `start_server`, `is_local_only`, `half`, `capture`, `diff_stats` | Helpers for verify_studies.py: shot list, static server, canvas capture, golden comparison. |
| [`verify_studies.py`](verify_studies.py) | [`verify_studies.pyi`](verify_studies.pyi) | `run_shot`, `main` | Playwright verifier for Study #1 (illustrative) and Study #2 (toon): errors, golden images, draw budget. |
<!-- routing:end -->
