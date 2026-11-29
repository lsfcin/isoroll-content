# isoroll-content Roadmap
> Live scene-creation plan. Spec and kill-log: [SCENE-CREATION.md](SCENE-CREATION.md); frozen decisions: [design/](design/CONTEXT.md). Read the kill-log before reviving retired work; git holds superseded strategies.

## Agora

- [art-direction] — choose how a player brings their own art to the table.

## Art direction

**🔵 [art-direction] Player artwork in nine views**

Lucas approved Observatório's spatial feel, rejected flat low-poly and continuous 60 fps, and locked the **translated** reading (Hades: portrait in UI, house-style actor on board). Options & Lab v2 verdict: [design/art-direction-memo.md](design/art-direction-memo.md). [src: agent 2026-11-28]
  - **[art-direction-v2] Isolated Style Studies (2 Routes × 1 Active Study at a Time) (`[art-direction]`):**
    - **Acceptance gate (every study):** (1) Lucas eyeball vs canon refs (PC + `390 px`); (2) `<= 16.7 ms` p95 on `390 px`; (3) all 8+1 views legible; (4) priced 2nd-asset cost (minutes for 2nd hero/monster/biome).
    - **Active — Route A #2 (`Advanced Toon` v2 Engine PC PASS · `94 fps`, `p95 16.7 ms`, `34 draws` → Phase 2 Modeling):** Standalone zero-PBR `ShaderMaterial` (`outputs/isoroll-travessia/dist/study-toon.html`) approved by Lucas on PC (`orbitals` / `hades` / `frieren`, `2-band` hard cel, MSAA+FXAA, `hier=true`, shadowed local lights, `1.00 px` dark ink). Next: remove `zoomThin` (keep `1.00 px` constant in screen space), run Phase 2 cost-benefit character modeling/texturing (low-detail scenery) vs `orbitals-test.jpg`, `hades-test.png`, `frieren-test.jpg`, and measure physical `390 px` phone GPU `p95`. [src: agent 2026-11-29]
    - **Narrator Visual Presets & Configurable Filters (`#1 Illustrative` PASS PC):** Locked `1.0 px` black ink, `2-band` flat ramp, *Sable* preferred (`outputs/isoroll-travessia/dist/study-illustrative.html`, `F` VFX redo queued); expose per-scene presets/filters (palette, 2-pass `edgeMask→dilate` ink width, ink tone, hatch) to narrators. Backport Transversal MSAA/FXAA + shadowed local lights after Study #2 v2 check.
    - **Queued Route A (`3D → 2D` 0-UV realtime):** `#3 Painterly` (*Brush Rush* + *Dédouze* `DgVYd36iAv0` + *Oil-Paint*), `#4A Pixel Art 3D` (*NOSTRA* / *t3ssel8r* / *Never's End* / *Garbage Country* `Df-3g5HlTBc`).
    - **Queued Route B (`2D → 3D-feel`, sequential after `#4A`):** `#4B Pixel Art 2D Enriched` + `#5 2D Painted/Illustrated Relit` — default **2A** (offline D4 bake → `albedo+normal+depth` 8+1 atlases + dynamic light); test **2B** micro-scale (*Land & Liege*, 10–18 px) for 8-dir legibility inside `#4B`; measure 3-atlas `390 px` perf.
    - **Transversal Layer (on-demand):** Voronoi 0-frame water (*Valdrin* `Deb7phGMK-m`) + reactive `@thirteen_autumns`, normal light (`Pixel Art Lighter`/`Undershine`), `12 fps` actors + `60 fps` code VFX (ribbons + `patch.gg/pixel-effects` `DgTtfWuB5-a`), instanced grass (`nostra-grass`), and **Tactical Wide-Zoom Profile** (*Land & Liege* `Df6eR-JALrt`). Matrix & gate: [design/npr-techniques-matrix.md](design/npr-techniques-matrix.md).
  - **2D-Feel Animation, Camera & Deformation Research (queued, research-first before implementing):**
    - Research cinema/game NPR practices before prototyping A/B tests: (1) **8+1 camera transitions** (smooth vs instant snap vs *ease-out → cut → ease-in* hybrid); (2) **stepped key-pose jumps** (*koma-otoshi* / no interpolation between poses vs simple FPS throttling); (3) **intentional 2D geometric distortion** (cheap, consistent rules for hand-drawn irregularity / *line boil* and artistic exaggeration like *squash-and-stretch*, *smear* frames, and camera-angle silhouette cheats). [src: Lucas 2026-11-29]
  - **3D customizer candidate:** parametric articulated parts + sockets for humanoids/monsters (VLM portrait→preset; CSG/SDF for rigid gear only).
  - **D4 (offline bake) reopen gate:** reopen if live 3D + shaders + stepped acting pass Lucas's bar at real phone scale/frame time; keep rotation through geometry.
  - **Next after taste filter:** price the *second* asset (hands-on minutes, free limits, repairs, size, frame time). Platform comparison: `../isoroll-module/ROADMAP.md` [isoroll-2].

## Foundry production baseline (2026-07-29)

The Foundry baseline exports cell sprites and a manifest from one layout. PLAYABLE validates mechanics; BAKEOFF compares kits, world-position rendering and painted textures. Module-local textures repeat at joins.

### Decisions taken 2026-07-29 (Lucas)

| # | Decision | Consequence |
|---|---|---|
| D1 | MVP ships knowingly-ugly pixels (arm A: repeated stones, joins don't flow) | PLAYABLE needs no in-browser renderer and no bake round-trip; look is judged in BAKEOFF, not before |
| D2 | **Full 8+1 views in the MVP** (not 4+1) | cheap under a deterministic renderer: cardinal = one view-table entry (projection + backface-cull axis) + the module's existing custom-projection flags. The "new art regime" price was an NB-paints-sheets cost and does not apply |
| D4 | Quality lane = **offline Python bake**; any browser renderer is preview-only | kills the "bad-quality-3D" risk: shipped pixels are always supersampled + AO + ink from the offline renderer |
| D5 | Aesthetic target = **Feather-3D / Tiny Glade**, not literal Hades | Hades is hand-painted at artist cost. Style rule to hold: non-photometric shading (flat per-face ramp, no gradients/speculars) + linework always on |
| D6 | Art cost is paid **once at texture scale** (~40 materials), never per tile | ~40 painted materials is AI-able or commissionable; 500 stitched tiles is not. Same logic for props: mesh once, render 9 views |
| D7 | Perf deferred, with one guard | unique-pixel memory scales with map area × views (draw calls do NOT change between arms). Keep `px_per_voxel` and `chunk` as manifest fields so chunking + per-view lazy bake stay possible without a format break |

### Decisions taken 2026-07-31 (Lucas, asked mid-PLAYABLE)

| # | Decision | Consequence |
|---|---|---|
| D8 | **No painter in the MVP — scenes are authored as text DSL**, baked by CLI, imported into Foundry | The in-Foundry painter is not assumed to be the way scenes get built. `loop/painter-mvp-1` is **PARKED, not closed** (work preserved at `3987979`); P7a leaves the critical path. This *changes the PLAYABLE user action* — see the milestone below — and removes the largest remaining module task. Revisit the painter only after the play loop has been felt, when it is a convenience question rather than an architecture one |
| D9 | Rotation = **instant in-place swap, all 9 views preloaded** | No rebuild pause on rotate: every family's sprites load up front, a rotate re-textures + repositions each tile in place, and walls/vision are re-derived per view. Cardinal views stay in the same rotation cycle as dimetric (not a separate mode). Prices D7's guard immediately — memory = map area × 3 sprite families — so `chunk`/`px_per_voxel` stop being theoretical the moment maps grow |
| D10 | **Walls are THIN — 1 ft, on a cell EDGE, not a 5 ft cell-filling block** | After PARITY: change DSL, massing, kit geometry, tile placement and wall segments. At junctions render each wall's large face, never its thin end faces |

## Workflow and parity

Milestones are user actions. Every visual catch becomes a code invariant. Lucas judges PLAYABLE usability and BAKEOFF style; ask about design premises early, use tests for what tests can decide. Reuse feel-rig v16.2. Load /foundry before module code and iso-visual before visual work; verify behavior live and geometry numerically.

Python scene_assemble.assemble() is the ground truth: compare each module sprite's rect, position, identity and presence. One checkpoint at a time: smallest fixture (one cell → l-room → cabin), green oracle → side-by-side Python/Foundry board → Lucas approval. Never present a red board; each catch joins the parity tests.

Frame contract: scale by `a * gridSize / pxPerVoxel`, `a = cos(rotation + skewY)`; anchor on `originPx` at the footprint's screen-top corner; map `Y = u, X = -v`. `cells: [l,d]` transposes: l is world height, d world width. Wall definitions are bounding boxes: derive centerline along dir, apply the same turn, and assert axis alignment plus sampled points on wall tiles. A shared derivation can hide a shared error; retain independent checks and the human style gate.

Open divergence: the TypeScript massing.ts twin still strip-merges render-lane floors; its old Python goldens conceal it. Open height mismatch: kit wall_h=3 versus layout wall_h=2; align rendering or make the manifest's boundHeight describe the actual sprite.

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
- ☐ **Gate (Lucas):** three arms boarded side by side on the identical cabin geometry.

## RICHNESS — after a winner exists

- [ ] Props + characters: image→3D (Hunyuan3D 2.1 / TripoSR, see refs/REFS.md) → render 9 views with the
      **same** camera/light/palette as the scene. Multiview by geometry, never by generation.
- [ ] Lighting/atmosphere pass: baked AO, ink linework, edge highlight, colour grade, clutter density —
      this is where the perceived style budget actually lives (D5).
- [ ] [spritefusion-normals] Planned (Lucas, 2026-11-16): emit normal+depth maps from known bake geometry for a moving light. Compare Sprite Fusion and Pixel Art Lighter's editable normals/light masks; check channels, alpha and facing across nine views. Inferred maps are candidates, not geometric truth. [style-tests] Same bake: brush shader; low-res 3D upscaled to pixel art. Refs: [refs/REFS.md](refs/REFS.md); runtime: ../isoroll-module/ROADMAP.md.
- [ ] Scene generators (HunyuanWorld / NB scene images) as **art bible, not asset**: harvest palette,
      crop material patches → make tileable, extract prop inventory, use as the eyeball target. Never
      extract tiles from them (kill-log).

## Parked

- S1 anchored-kit-marks and S0-E4/E5/E6a/E6b/E6c batches wait with the NB-sheet regime; the 8+1 view decision survives as D2.
- S4 enclosure masks, S4t and S4b dimensional vocabulary are container-specific to arm A; work is preserved at 92b6c50 and resumes only if arm A wins BAKEOFF.
- S6 slice/stitch, edge alpha ramps and ground transitions return only if arm A wins. Cross-view sprite checks stay with the arm A baseline; rendered arm B is consistent by construction.

## Research finding — Wang tiles (2026-07-30, Lucas asked)

Corner tiles (dual-grid) constrain diagonal neighbours, halving texture memory and solving corner joins (Lagae & Dutré 2006). Derouet-Jourdan et al. cover stone/brick `wall_band` procedurally ("no cross / no long lines"). `A′` selects a neighbour-matched variant in O(1) (3 projection families, murals stay decals), while `B` re-renders. Open at BAKEOFF-time:
- [ ] Define 3D cell matching unit (1×3 vertical edge vs face corners) and variant generation route (Derouet-Jourdan procedural brick vs Cohen graphcut).
- [ ] Measure `A′` vs `B` cross-cell edge energy at BAKEOFF.

## Backlog

- [ ] [ludo-directional] Assess Ludo concept→3D→rig→sheet (rights, exports, code/repro) vs geometry bake across 8+1 views (verify top). Ref: [refs/REFS.md](refs/REFS.md).
- [ ] [diorama] Assess Diorama palette/dither/ink & per-entity checks on one offline bake; keep 9-view export contract. Ref: [refs/REFS.md](refs/REFS.md); platform: ../isoroll-module/ROADMAP.md [isoroll-2].
- [ ] [t3-video] Assess T3-Video hardware, licence & asset fit; keep geometry-to-sprite contract. Ref: refs/REFS.md.
- [ ] [soundbox] Assess Soundbox offline SFX/ambience (compat, licence, export). Ref: refs/REFS.md.
- [ ] [idol] Assess Gaussian-splat prop views vs frozen contract (hidden faces, scale, hardware, licence). Ref: refs/REFS.md.
- [ ] [scenario-3d-os] Assess Scenario 3D OS & agent skills for offline 3D/iso sprite generation. Ref: refs/REFS.md.
- [ ] [isoroll-environment-life] Compare one bounded env-life example vs geometry/sprite/playback constraints. Ref: refs/REFS.md.
- [ ] [gpu-unlock] Assess compute-bound workload transfer to our GPU/pipeline (hardware, precision, whole-task). Ref: refs/REFS.md.
- [ ] [anatomy] Assess Anatomy on one bounded iso/temporal example vs verified geometry & Foundry playback. Ref: refs/REFS.md.
- [ ] [rated-tools] Assess Higgsfield media export/rights/repro for illustrations (no sprite/geometry contract). Ref: refs/REFS.md.
- [ ] [web-motion] Assess web-motion preview/playback fit while keeping deterministic geometry. Ref: refs/REFS.md.
- [ ] [pixelfx-sheets] Assess patch-gg/pixelfx sheet exporter & acting vocabulary (wind-up, freeze, recovery) for isoroll animations. Ref: refs/REFS.md.
- [ ] [nvidia-motionbricks] Assess NVIDIA MotionBricks for offline character rig/animation. Ref: refs/REFS.md.
- [ ] [qwen-turbo-comfy] Assess Qwen-Image-2.1-Turbo GGUF VRAM & ComfyUI compat vs SDXL/NB. Ref: refs/REFS.md.
- **[animater]** Assess Animater compat with Isoroll projection, elevation & occlusion; refs/REFS.md.
- **[modder-patterns]** Assess Universal Modder discovery/asset/live-verify patterns vs our workflow; refs/REFS.md.
- **[object-brush]** Compare object-brush controls vs frozen painter grammar; refs/REFS.md.
- **[unimate]** Assess UniMate (licence, rig, hardware, foot contact) for 8+1 geometry bake; refs/REFS.md.
- **Assess CapCut & Drift** (promo/devlog vs session capture; neither alters sprite pipeline) — refs/REFS.md; ../../core/ROADMAP.md.
- **Assess Beakman level-creation process** (Barrow-and-Blade reel) — small scoping pass; refs/REFS.md.
- **Assess PixelLab & Sprite Sheet Creator** — compare Wang/dual-grid/sheet-layout vocabulary with painter grammar & arm A′ (generated views fail geometry rule); refs/REFS.md.
- **Assess Craft RPGs** — 5ft maps, party tokens, AI GM dialogues (hosted; keeps offline pipeline); refs/REFS.md.
- **Brightness QC post-batch** — opaque-mean < 10 → flag (PIL).
- **`getdata` deprecated (Pillow 14)** — `sheet_grid.py:63`, `sheet_qc.py:34`, and tests.

## Chores (independent of scene creation)

- [ ] `README.md` once the CLI contract stabilizes.
- [ ] `iso-cli`: `--seed` for reproducible generations; `argparse` instead of manual `sys.argv` indexing;
      `doctor` command (ComfyUI connectivity, `COMFY_DIR`, required node classes); output tracking via
      ComfyUI `/history` + `prompt_id`; batch mode (multiple prompts / seed range).
- [ ] `cli/sprite_splitter.py`: 5-panel layouts → `tiles/{name}/{name}_{facing}.png` + rembg (character
      lane, unaffected by the replan).

## Rejected

- **Neural 3D runtime stylization (`AnyStyle 3DGS`, `StyleGaussian`, `Diffutoon-2` / `arXiv:2611.30945`, Disney multi-layer 3DGS):** killed 2026-11-28 (N1 gate, `design/npr-techniques-matrix.md`) — 12–24 GB VRAM exceeds 3050 6 GB; breaks 9-view geometry and 16.7 ms mobile budget.
- **2D cutout puppets (`Animated Drawings`):** killed 2026-11-28 (T3a + Lucas `nao`) — mirror fails 8+1 views.
- **Per-frame hand-drawn 2D (`Eternal Life of Goldman` workflow):** rejected 2026-11-28 (`DfIuElQAQcN`) — up to 1 year/area violates minute-scale content generation (kept as visual bar only).
- **#5 Stylized Realism (`D.O.R.F.`, `Shadowglass`):** dropped 2026-11-29 (Lucas Lab v2.5 verdict) — normal-map dynamic lighting (`Pixel Art Lighter`) promoted to Transversal Layer across the 4 remaining styles.
- **Multi-style NPR patched over Observatório's monolithic `MeshStandardMaterial` (`lab.html` v1–v3):** rejected 2026-11-29 (Lucas Lab v3 verdict: `#1` and `#2` both *Fraco*) — leaks PBR shadow gradients and reads as generic old cel-shading with high token burn; replaced by isolated per-style studies built from scratch against reference targets.
- **Relaxing 8+1 views inside a 2D narrator style (2C):** rejected 2026-11-29 (Lucas + outside panel) — Route B uses offline geometry bake (`albedo+normal+depth`) by default (**2A**); changing D2 requires a separate core architecture decision.
- **Single-pass ink dilation calling `edgeAt()` inside multi-ring kernel (`136` lookups/px at `3.0 px`):** rejected 2026-11-29 (Lucas feel test) — tanks GPU frame rate while JS-only CPU timers hid it; use 2-pass `edgeMask → dilate` for `>1 px` ink and real frame-to-frame `dt` telemetry.
- **Thick outlines (`>1.5 px`) & zoom-out outline thinning in Advanced Toon:** rejected 2026-11-29 (Lucas v1/v2 verdict) — none of the 3 canon refs use thick lines, and zoom-out thinning makes lines vanish; keep thin `1.00 px` constant in screen space.
- **Unoccluded local point lights (`max(0.32, dot(N,L))` without shadow map) & smooth 3D cel gradients (Gaussian SSS, linear vertex AO, cosine bounce):** rejected 2026-11-29 (Lucas v1 verdict) — bled light onto beam roofs and read as 3D; use `512²` real shadow-mapped local lights (`geoN·L > 0`) and hard `fwidth` bands.

## Verification

`make verify-fast`. Geometry by code, never by model eyes; style by Lucas's
eyeball on a board before any step that produced images advances — both rules in `core/skills/iso-visual.md`.
Gitflow: `main` ← `develop` ← `feature/*`; every image-producing step ends on a board.
