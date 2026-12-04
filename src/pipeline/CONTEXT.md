# pipeline
> Guide rendering + kit assembly + Blender legacy. Spec: [../../SCENE-CREATION.md](../../SCENE-CREATION.md).
> Status tags: `[OBSOLETE-MESH]` = quarantined legacy (kept only as P-Kit fallback lane — don't extend, don't delete without a cleanup loop). `guide_marks.py`/`scene_anchors.py` = **PARKED at scene scale** (single-pass scene generation killed 2026-07-08); still live at tile/kit-sheet scale.
> Known scale caveat: `tile_guide_render.py::fit_scale` autofits per cell — cross-view px-per-voxel drifts; fix spec'd in SCENE-CREATION.md § Scale-consistency (program P3).

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`prompts/`](prompts/CONTEXT.md) | — |

| File | API | Description |
|------|-----|-------------|
| `blender_camera.py` | `get_or_create_origin_target`, `create_iso_camera` | [OBSOLETE-MESH] blender_camera.py — Isometric orthographic camera + target-empty creation for blender_iso_rig. |
| `blender_fbx_import.py` | `import_fbx`, `report` | [OBSOLETE-MESH] blender_fbx_import.py — Mixamo FBX import, normalization, and lighting for blender_iso_rig. |
| `blender_iso_rig.py` | `parse_args`, `main` | [OBSOLETE-MESH] blender_iso_rig.py — Isometric camera rig for isoroll asset rendering. |
| `blender_materials.py` | `mesh_z_range`, `mesh_x_range`, `apply_character_materials`, `apply_uv_texture`, `apply_solid_material` | [OBSOLETE-MESH] blender_materials.py — Zone-color and UV-texture materials for blender_iso_rig. |
| `blender_render.py` | `render_all` | [OBSOLETE-MESH] blender_render.py — Main per-direction, per-frame render loop for blender_iso_rig. |
| `blender_scene_setup.py` | `setup_render`, `setup_depth_compositor` | [OBSOLETE-MESH] blender_scene_setup.py — Render engine and depth-compositor setup for blender_iso_rig. |
| `calibrate2.py` | `parse_args`, `setup`, `load_fbx`, `render_one`, `main` | [OBSOLETE-MESH] calibrate2.py — Focused sweep: scale 0.02-0.06, z -0.10 to +0.05, all 4 cardinal views. |
| `calibrate3.py` | `parse_args`, `load_fbx`, `render_one`, `main`, `report` | [OBSOLETE-MESH] calibrate3.py — Sweep camera Z translation at fixed scale=0.020, no constraint rotation. |
| `calibrate4.py` | `parse_args`, `load_fbx`, `render_one`, `main`, `report` | [OBSOLETE-MESH] calibrate4.py — Sweep camera shift_y (vertical pan) and ortho_scale (size). |
| `calibrate_camera.py` | `parse_args`, `import_fbx`, `apply_solid_material`, `setup_scene`, `make_camera` | [OBSOLETE-MESH] calibrate_camera.py — Batch render to find correct ortho_scale + frame_center_z. |
| `enclosure_masks.py` | `composite_enclosure`, `save_enclosure_masks` | one `enclosure` mask per module+view = the wall-fill |
| `face_edges.py` | `stroke_edges`, `edge_width`, `draw_face_edges` | thin dark ink edge lines along face-polygon boundaries |
| `face_masks.py` | `face_mask`, `save_mask` | id-indexed occlusion masks from the SAME ordered faces |
| `face_project.py` | `panel_family`, `yaw_deg`, `panel_cam`, `ordered_front_faces`, `ordered_faces` | the projected-face seam: yaw a module's faces, project them through a camera |
| `generate_sheet_template.py` | `load_font`, `total_size`, `cell_origin`, `generate` | Generate the character sheet template PNG. |
| `guide_marks.py` | `MarkParams`, `apply_marks`, `residue_count`, `tile_panels`, `main` | registration-mark post-pass over guide sheets (muralist technique, A/B parameterized). |
| `kit_arm_a.py` | `piece_specs`, `shared_px_per_voxel`, `render_piece`, `build_kit`, `build_all` | arm A's cell sprites: one textured sprite per assembly piece, per camera family. |
| `kit_assets.py` | `candidates`, `resolve`, `asset_name` | resolve a tile's sprite name against whatever kit is in play. |
| `kit_module_render.py` | `panel_extent`, `shared_scale`, `render_panel`, `render_module`, `enclosure_faces` | flat panel render + one shared px-per-voxel scale across a sheet (T2/T3). |
| `kit_modules.py` | — | the KIT V2 module catalogue: one builder per piece, at world origin (T1). |
| `kit_modules_face.py` | `Face`, `extrude`, `from_boxes` | what a kit face IS, and the two ways to build one. |
| `kit_modules_stair.py` | `cover`, `stair_45`, `stair_half` | the stair module's zigzag solid, as faces at world origin. |
| `kit_render.py` | `piece_boxes`, `render_piece`, `build_kit` | camera-fixed guide kit: one sprite per piece type (wall/door/window/floor) + alignment manifest. |
| `layout_dsl_v2.py` | `parse_text_v2` | v2 grammar: "level N:"/"layer X:"/"roof:"/"stair:" blocks -> Layout. |
| `layout_groups.py` | `diag_solid`, `grp_base_data`, `grp_cell_voxels` | pure geometry helpers for sloped-surface GROUPS (roofs/stairs), ported from |
| `layout_massing.py` | `Opening`, `Box`, `massing` | Layout grid → box list: merged wall runs with openings, floor strips, stair steps. |
| `layout_material.py` | `cell_material`, `wall_material`, `level_attrs` | which material a cell is made of, per the v2 attr overlays. |
| `layout_parse.py` | `Level`, `Group`, `Layout`, `rotate_cw`, `rotate_point` | text-grid scene layout DSL → validated Layout model (F1 input). |
| `layout_rotate.py` | `rotate_arrow`, `rotate_grid_cw`, `rotate_cells`, `rotate_attrs` | clockwise grid rotation primitives, on plain data (no Layout dataclasses, so |
| `layout_serialize.py` | `to_dsl` | Layout -> canonical DSL v2 text, ported from rig.frag updateDsl (L1088-1119). |
| `layouts/cabin.txt` | — | ← add first-line comment |
| `layouts/l-room.txt` | — | ← add first-line comment |
| `layouts/one-cell.txt` | — | ← add first-line comment |
| `layouts/open-room.txt` | — | ← add first-line comment |
| `linework.py` | `floor_stone`, `wall_wood_side`, `wall_wood_top`, `wall_stone_side`, `wall_stone_top` | seeded SVG texture generator in the technical-linework |
| `linework_doors.py` | `door` | door decals for the /linework set (Lucas's door-sheet |
| `linework_extra.py` | `floor_wood`, `roof_shingle`, `stair_tread`, `stair_riser`, `grass` | remaining painter-vocabulary materials for /linework: |
| `make_tile_guide.py` | `generate` | Generate the color-coded multiview schematic guide for a wall tile (S0-E1). |
| `paint_faces.py` | `texture_png`, `paint_panel` | arm A's painter: warp real textures onto one panel's ordered face quads. |
| `panel_geometry.py` | `fit_scale`, `content_extent`, `panel_fit_scale` | pure dimetric/orthographic geometry math shared by |
| `preprocess.py` | `remove_background`, `resize_with_padding`, `find_content_root`, `main` | Step 1 of the art pipeline: background removal + resize for concept art. |
| `render_iso.py` | `parse_args`, `load_fbx`, `render_one`, `main`, `report` | [OBSOLETE-MESH] render_iso.py — Isometric sprite render (all 8 directions, fixed config). |
| `render_scene.py` | `kit_dir_for`, `render_scene`, `render_image`, `bake`, `build_kits` | THE SEAM. `render_scene(layout, view) -> {cell sprites, manifest}`. |
| `rotate_mesh.py` | `rotate_y`, `rotate_axis`, `main` | [OBSOLETE-MESH] |
| `run_anatomy_test.py` | `load_workflow`, `submit`, `wait_for_output`, `main` | bare-hands anatomy test: dreamshaper, toonyou, lyriel |
| `run_model_comparison.py` | `load_workflow`, `submit`, `wait_for_output`, `main` | generates one image per checkpoint, saves to benchmarks/model-comparison/ |
| `s3_batch.sh` | — | [OBSOLETE-MESH] s3_batch.sh — S3 full pipeline: TripoSR mesh → Blender renders → ComfyUI style pass |
| `scene_anchors.py` | `anchors`, `project`, `apply_anchored` | stable 3D anchors on layout geometry, projected per view; attached registration marks. |
| `scene_assemble.py` | `piece_of`, `load_kit_meta`, `load_kit`, `paint_key`, `assemble` | tinyglade-style deterministic assembly: kit sprites pasted per cell in painter order. |
| `scene_guide_render.py` | `Cam`, `scene_cam`, `render_boxes`, `render_scene_panel`, `render_plan_panel` | one guide panel of a whole scene: dimetric view of the massing boxes, or TOP plan. |
| `scene_guide_sheet.py` | `compose_sheet`, `main` | compose the 6-cell NB scene-guide sheet (views + plan + caption + marks) and CLI. |
| `scene_manifest.py` | `build_manifest`, `count_hud` | build_manifest: layout + kit alignment → scene manifest dict. |
| `scene_plan.py` | `plan`, `sizes_of` | WHERE every sprite goes, as data. The parity ground truth. |
| `sheet_to_tpose.py` | `cell_box`, `extract` | Crop panels from a GPT-generated character sheet. |
| `stage_kit_modules.py` | `sheet_grid`, `arm_b`, `arm_bc`, `arm_a`, `stage` | compose one 5x2 sheet PER MODULE per arm |
| `texture_map.py` | `load_textures`, `FAMILY`, `variant`, `face_texture`, `texture_png_path` | face(kind,mat) -> texture FAMILY/variant lookup (T1, C2, |
| `texture_resample.py` | `tile_source`, `match_source_density`, `supersample_transform` | resampling/density policy for texture_warp.py (P2, |
| `texture_warp.py` | `face_axes`, `warp_tiling`, `warp_decal` | warp a texture PNG onto a projected face quad/tri (T2, |
| `tile_guide_matrix.py` | `CellSpec`, `draw_panel`, `draw_caption`, `parse_spec`, `render_cells` | generic per-cell orientation/dims tile guide matrix renderer. |
| `tile_guide_render.py` | `draw_iso_panel`, `draw_square_grid`, `draw_flat_grid` | dimetric box-face geometry and single-panel drawing for tile guides. |
| `triposr_mesh.py` | `parse_args`, `main` | [OBSOLETE-MESH] triposr_mesh.py — Generate a 3D mesh from a single concept image using TripoSR. |
| `view_table.py` | `family`, `turns`, `matrix`, `cull_axis`, `project` | the 8+1 view table: one entry per view (projection matrix + backface-cull axis). |
<!-- routing:end -->
