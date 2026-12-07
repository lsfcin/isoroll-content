# cli
> `iso-cli.py` entry point — submits ComfyUI API workflows for character generation, styling, and post-processing

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`workflows/`](workflows/CONTEXT.md) | ComfyUI workflow JSON definitions submitted by `iso-cli.py` for character, tile, and post-processing profiles. |

| File | API | Description |
|------|-----|-------------|
| `bake_commands.py` | `run_bake` | bake-scene verb: layout -> arm-A cell sprites + one manifest per view. |
| `batch_rembg.sh` | — | Batch detail-image --rembg on all 8 stylized direction outputs Picks the newest pathA_*.png in each dir |
| `batch_stylize.sh` | — | Batch blender-stylize: all 8 isometric directions, frame 0001 Usage: bash batch_stylize.sh [--frame 0001] |
| `blender_commands.py` | `blender_stylize`, `blender_ipadapter` | Blender render stylization commands: Path A and Path A+B hybrid. |
| `comfy_client.py` | `get_comfy_dir`, `get_output_dir`, `upload_image`, `send_prompt`, `snapshot_pngs` | ComfyUI API client helpers for the isoroll pipeline. |
| `export_commands.py` | `run_export` | export-manifest verb: layout + kit → scene manifest JSON. |
| `gen_commands.py` | `gen_character`, `style_concept`, `ipadapter_ref` | Generation commands: txt2img, style-concept, IP-Adapter ref. |
| `image_commands.py` | `detail_image`, `face_restore` | Image processing commands: upscale, rembg, face restore. |
| `imagegen_client.py` | `generate`, `drop_manual`, `collect_manual` | Nano Banana (Gemini image) client: API call, daily ledger, manual web-app fallback contract. |
| `iso-cli.py` | `get_arg`, `main` | isoroll content pipeline CLI. Run with -h for usage. |
| `multiview_commands.py` | `run_mv_command` | mv-tile / mv-scene / mv-restyle verbs: render guide, fill prompt template, call the image provider or stage manual. |
| `sheet_grid.py` | `magenta_mask`, `white_mask`, `line_mask`, `detect_boundaries`, `detect_grid` | Grid-line detection and cleanup for NB tile-sheets. |
| `sheet_postproc.py` | `parse_watermark_region`, `parse_args`, `run`, `main` | nb_sheet_processor.py — CLI for Nano Banana tile-sheet processing. |
| `sheet_qc.py` | `silhouette_mask`, `mask_iou`, `silhouette_iou`, `cross_view_dims` | silhouette-vs-guide-box IoU QC for NB tile-sheet output cells, |
| `sheet_utils.py` | `SheetLayout`, `load_image`, `split_cells`, `even_boundaries`, `split_grid` | Shared utilities for sprite/pipeline sheet processing. |
| `sprite_splitter.py` | `parse_args`, `split_sheet`, `remove_bg`, `next_index`, `main` | Split external sprite sheets into individual direction sprites. |
| `wall_schema.py` | `validate_manifest` | validate_manifest: structural check mirroring wall-types.d.ts WallDef. |
| `workflow_ops.py` | `apply_random_seeds`, `inject_prompt`, `inject_input_image`, `inject_concept_image`, `set_base_denoise` | Workflow mutation helpers for the isoroll ComfyUI pipeline. |
<!-- routing:end -->
