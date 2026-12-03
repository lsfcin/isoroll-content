# isoroll-content Roadmap
> Live scene-creation plan. Spec and kill-log: [SCENE-CREATION.md](SCENE-CREATION.md); frozen decisions: [design/](design/CONTEXT.md). Read the kill-log before reviving retired work; git holds superseded strategies.

## Agora

- The style studies, the art direction and the frame-time work moved to `../isoroll` (Lucas, 2026-12-03: our own app, Foundry as the reference). This repo is the Foundry-era sprite pipeline, kept as reference.

## Foundry production baseline (2026-07-29)

The Foundry baseline exports cell sprites and a manifest from one layout. PLAYABLE validates mechanics; BAKEOFF compares kits, world-position rendering and painted textures. Module-local textures repeat at joins. Decisions D1–D10: [SPECS.md](SPECS.md) § Decisions.

## Workflow and parity

Milestones are user actions; visual catches become code invariants. Lucas judges PLAYABLE usability and BAKEOFF style. Reuse feel-rig v16.2; load `/foundry` for module code, `iso-visual` for visuals.

Python `scene_assemble.assemble()` is ground truth (compare rect, position, identity, presence) one checkpoint at a time (`one cell → l-room → cabin` → side-by-side board → Lucas approval). Frame contract: scale `a * gridSize / pxPerVoxel`, `a = cos(rotation + skewY)`; anchor `originPx` at screen-top corner; `Y = u, X = -v`; `cells: [l,d]` transposes. Wall bboxes derive centerline along `dir` and assert axis alignment + sampled points; keep independent checks. Open divergence: TS `massing.ts` still strip-merges render-lane floors; kit `wall_h=3` vs layout `wall_h=2`.

| Checkpoint | Fixture | Pending behavior | Oracle |
|---|---|---|---|
| Elevation | cabin | Import native document.elevation rather than an unread baseElevation flag | platform/roof rects match Python |
| Walls | cabin | Verify vision, fog and movement; remove arbitrary createdTiles[0] frame dependency | blocking matches layout; walls survive frame-tile movement |
| Z-order | cabin | Activate DepthSorter; include unsliced tiles in dump | no violations; token occludes/is occluded correctly |
| Rotation | cabin | Instant in-place swap, all nine views | parity green in every view |

Then D10 thin walls, then PLAYABLE.

## PLAYABLE — walk the cabin in Foundry

- [ ] D9: preload nine views, swap tile textures and positions in place, and derive walls and vision per view. Dimetric uses cell remapping; cardinal uses the custom projection flags.
- [ ] CP-6: verify cabin vision, fog and movement. The live import test `test/e2e/import-cabin.spec.mjs` round-trips tile/wall counts at 51 wall cells in every view. CP-4 covers segment geometry.
- [ ] Activate `DepthSorter` and implement eight-direction token selection in `object-transform.ts`.
- [ ] Gate (Lucas, D8): write a layout, bake with one command, import, walk and rotate. First run `verify:full` live, check `dumpZOrderJSON()` across all views and compare wall counts with the layout. Lucas judges the interaction.
## BAKEOFF — content variants behind the export contract

- [ ] [vertex-paint] At BAKEOFF, compare per-instance mortar/efflorescence/grime masks with Wang variants and world-position baking on one repeated wall. Check cross-cell joins, nine-view consistency and variant memory; keep the frozen export contract. Ref: [refs/REFS.md](refs/REFS.md) [vertex-paint].

- [ ] arm A: as-is (baseline, already baked by PLAYABLE).
- [ ] A′: corner-matched sets (~16 variants per piece/material/family) keep neighbour-based lookup and continuous joins. Compare B's edit latency before investing in variant baking.
- [ ] arm B: scene-cell world-uv render — each cell rendered at its **real world position**, cropped by
      its own face mask. Continuity exact by construction. Invariant test: crop-and-recompose ==
      full-scene render, pixel-identical.
- [ ] arm C: NB-restyled textures (~3 first: wall stone, floor wood, roof shingle) dropped into whichever
      arm wins geometry. Code gate before eyeball: half-shift wrap-edge energy test per texture.
- [ ] Pre-registered decision rule (touchpoint 2 of 2): Lucas style score 1–5 **and** a code continuity check (cross-cell
      edge energy). Winner becomes the default arm; losers get a kill-log line.
- [ ] Wang/corner tiles for `A′` (refs/REFS.md § Wang): define the 3D cell matching unit (1×3 vertical edge vs face corners) and the variant route (Derouet-Jourdan procedural brick vs Cohen graphcut).
- ☐ **Gate (Lucas):** three arms boarded side by side on the identical cabin geometry.

## RICHNESS — after a winner exists

- [ ] Props + characters: image→3D (Hunyuan3D 2.1 / TripoSR, see refs/REFS.md) → render 9 views with the
      **same** camera/light/palette as the scene. Multiview by geometry, never by generation.
- [ ] Lighting/atmosphere pass: baked AO, ink linework, edge highlight, colour grade, clutter density —
      this is where the perceived style budget actually lives (D5).
- [ ] [spritefusion-normals] Planned (Lucas, 2026-11-16): emit normal+depth maps from known bake geometry for a moving light. Compare Sprite Fusion and Pixel Art Lighter; check channels, alpha and facing across nine views (inferred maps are not geometric truth). [style-tests] Same bake: brush shader; low-res 3D upscaled to pixel art. Refs: [refs/REFS.md](refs/REFS.md); runtime: ../isoroll-module/ROADMAP.md.
- [ ] Scene generators (HunyuanWorld / NB scene images) as **art bible, not asset**: harvest palette,
      crop material patches → make tileable, extract prop inventory, use as the eyeball target. Never
      extract tiles from them (kill-log).

## Parked

- S1 anchored-kit-marks and S0-E4/E5/E6a/E6b/E6c batches wait with the NB-sheet regime; the 8+1 view decision survives as D2.
- S4 enclosure masks, S4t and S4b dimensional vocabulary are container-specific to arm A; work is preserved at 92b6c50 and resumes only if arm A wins BAKEOFF.
- S6 slice/stitch, edge alpha ramps and ground transitions return only if arm A wins. Cross-view sprite checks stay with the arm A baseline; rendered arm B is consistent by construction.

## Backlog

Unassessed tools and references for this repo: [refs/REFS.md](refs/REFS.md) (ids shared with `../../core/ROADMAP.md` stay live there).

## Chores (independent of scene creation)

- [ ] `README.md` once the CLI contract stabilizes.
- [ ] `iso-cli`: `--seed` for reproducible generations; `argparse` instead of manual `sys.argv` indexing;
      `doctor` command (ComfyUI connectivity, `COMFY_DIR`, required node classes); output tracking via
      ComfyUI `/history` + `prompt_id`; batch mode (multiple prompts / seed range).
- [ ] Brightness QC post-batch: opaque-mean < 10 → flag (PIL).
- [ ] `getdata` deprecated (Pillow 14): `sheet_grid.py:63`, `sheet_qc.py:34`, and tests.
- [ ] `cli/sprite_splitter.py`: 5-panel layouts → `tiles/{name}/{name}_{facing}.png` + rembg (character
      lane, unaffected by the replan).

## Rejected

- **Relaxing 8+1 views in a 2D narrator style (2C):** 2026-11-29 — Route B bakes `albedo+normal+depth` (2A); changing D2 needs its own decision.

## Verification

`make verify-fast`. Geometry by code, never by model eyes; style by Lucas's
eyeball on a board before any step that produced images advances — both rules in `core/skills/iso-visual.md`.
Gitflow: `main` ← `develop` ← `feature/*`; every image-producing step ends on a board.
