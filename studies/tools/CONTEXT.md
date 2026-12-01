# tools
> Asset builders (Blender GLBs, atlases, floor textures) and the Playwright verify and bench scripts for the studies pages.
> spec: none

<!-- routing:start -->
## Routing

| File | Interface | API | Description |
|------|-----------|-----|-------------|
| [`bench_studies.py`](bench_studies.py) | [`bench_studies.pyi`](bench_studies.pyi) | `matrix`, `run_state`, `run_once`, `fmt`, `table` | Benchmark Study #2: per-pass GPU ms for a matrix of page states |
| [`build_toon_assets.py`](build_toon_assets.py) | [`build_toon_assets.pyi`](build_toon_assets.pyi) | `make_atlas_material`, `remap_uvs_to_quads`, `assign_swatch_uv`, `set_single_material`, `decimate_obj` | Build 4 reference-matched stylized GLB characters in Blender 5.0.1 (<15k tris, Data-Transferred face normals, articulated parts). |
| [`gen_orbitals_deck.py`](gen_orbitals_deck.py) | [`gen_orbitals_deck.pyi`](gen_orbitals_deck.pyi) | — | ← add first-line comment |
| [`generate_char_atlases.py`](generate_char_atlases.py) | [`generate_char_atlases.pyi`](generate_char_atlases.pyi) | `tint_image`, `paint_body`, `paint_eyes`, `paint_hair`, `paint_wear` | Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes. |
| [`generate_floor_textures.py`](generate_floor_textures.py) | [`generate_floor_textures.pyi`](generate_floor_textures.pyi) | `height_to_normal_rgba`, `build_orbitals_floor`, `build_hades_floor`, `build_hades_stone_ink`, `build_frieren_floor_iso` | Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2. |
| [`verify_shots.py`](verify_shots.py) | [`verify_shots.pyi`](verify_shots.pyi) | `start_server`, `is_local_only`, `half`, `capture`, `diff_stats` | Helpers for verify_studies.py: shot list, static server, canvas capture, golden comparison. |
| [`verify_studies.py`](verify_studies.py) | [`verify_studies.pyi`](verify_studies.pyi) | `run_shot`, `main` | Playwright verifier for Study #1 (illustrative) and Study #2 (toon): errors, golden images, draw budget. |
<!-- routing:end -->
