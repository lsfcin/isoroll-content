# isoroll-content Roadmap
> Live scene-creation plan. Spec and kill-log: [SCENE-CREATION.md](SCENE-CREATION.md); frozen decisions: [design/](design/CONTEXT.md). Read the kill-log before reviving retired work; git holds superseded strategies.

## Agora

- [art-direction] — choose how a player brings their own art to the table.

## Art direction

**🔵 [art-direction] Player artwork in nine views**

Lucas approved Observatório's spatial feel, rejected flat low-poly and continuous 60 fps, and locked the **translated** reading (Hades: portrait in UI, house-style actor on board). Options & Lab v2 verdict: [design/art-direction-memo.md](design/art-direction-memo.md). [src: agent 2026-11-28]
  - **[art-direction-v2] Isolated Style Studies (2 Routes × 1 Active Study at a Time) (`[art-direction]`):**
    - **Acceptance gate (every study):** (1) Lucas eyeball vs canon refs (PC + `390 px`); (2) `<= 16.7 ms` p95 on `390 px`; (3) all 8+1 views legible; (4) priced 2nd-asset cost (minutes for 2nd hero/monster/biome).
    - **Route A #2 `Advanced Toon` locked** (`studies/study-toon.html`, recipe `design/art-direction-memo.md`). Next: choose `#3 Painterly` vs `2D-Feel / koma-otoshi` research. [src: agent 2026-11-29]
    - **[studies-npr-core] Study #2 NPR core (gate `make verify-studies`):** variant = URL param + dock button. Picked 2026-12-01: split shadows, full-mesh caster, `aa=ss15c`, yaw 22.5° (top off), desktop zoom ≥ 0.4. Next: (1) **shadow fade** (Lucas): brazier shadow opacity falls log-like with blocker→receiver distance, never to 0 (0 extra taps); sun/spot stay crisp; then pick `shedge=hard|aa|soft|ch|pcss` (`soft` +1–2 ms may pay; `ch` reads as tail rounding); (2) perf lever pass (ISSUES.md); (3) phone ink 0.75/0.67/1.0 px per AA mode; (4) files under cap. [src: Lucas 2026-12-01]
    - **[studies-npr-refs] Refs adoption (12 refs read 2026-12-01), one toggle each, by look per ms:** outline wider on depth jumps/grazing (one clamped term), vignette, 12 fps ink wobble, cast shadow warmer than form, terraced normals, per-vertex ILM (shadow/spec thresholds), sun-side far-edge rim (~0.5–1 ms), ground cloud shadows, precomputed sky clouds. First an offline example on one view (Lucas): grass shade + Kuwahara baked into floor albedo. [src: agent 2026-12-01]
    - **[view-yaw-22] 8+1 under the 22.5° yaw:** two 90°-symmetric families (22.5+90k, 67.5+90k) replace dimetric/cardinal 1:1; remapping holds. Validate per scene in `../isoroll-module`: wall sorting, doors, ruler/token facing. [src: agent 2026-12-01]
    - **Texture Craft, Vertex Painting & Lighting Penumbra (queued):** wall/pillar textures (*Orbitals*), beam/floor anti-repetition (*Hades*), `[vertex-paint]`, soft penumbra near pedestals. [src: Lucas 2026-11-29]
    - **Actor Modeling & Perf Backlog (queued after `#2`/`koma-otoshi`):** (1) dynamic vertex-sway hair; (2) eye blinking + gaze shifts; (3) distance LOD at wide tactical zoom. [src: Lucas 2026-11-29]
    - **Narrator Visual Presets & Configurable Filters (`#1 Illustrative` PASS PC):** Locked `1.0 px` black ink, `2-band` flat ramp, *Sable* preferred (`studies/study-illustrative.html`, `F` VFX redo queued); expose per-scene presets/filters (palette, 2-pass `edgeMask→dilate` ink width, ink tone, hatch) to narrators. Backport Study #2 `ss15c` + shadowed local lights.
    - **Queued Route A (`3D → 2D` 0-UV realtime):** `#3 Painterly` (*Brush Rush* + *Dédouze* `DgVYd36iAv0` + *Oil-Paint*), `#4A Pixel Art 3D` (*NOSTRA* / *t3ssel8r* / *Never's End* / *Garbage Country* `Df-3g5HlTBc`).
    - **Queued Route B (`2D → 3D-feel`, sequential after `#4A`):** `#4B Pixel Art 2D Enriched` + `#5 2D Painted/Illustrated Relit` — default **2A** (D4 bake → `albedo+normal+depth` 8+1 atlases + dynamic light); test **2B** micro-scale (10–18 px) inside `#4B`; measure `390 px` perf.
    - **Transversal Layer (on-demand):** Voronoi water (*Valdrin*), normal light (`Pixel Art Lighter`), `12 fps` actors + `60 fps` VFX ribbons, instanced grass (`nostra-grass`), **Tactical Wide-Zoom Profile** (*Land & Liege*). Matrix & gate: [design/npr-techniques-matrix.md](design/npr-techniques-matrix.md).
  - **2D-Feel Animation, Camera & Deformation Research (queued, research-first before implementing):**
    - Research NPR practice before A/B: (1) **8+1 camera transitions** (smooth / snap / ease-out→cut→ease-in); (2) **stepped key poses** (*koma-otoshi* vs FPS throttling); (3) **intentional 2D distortion** (*line boil*, *squash-and-stretch*, *smear*, silhouette cheats). [src: Lucas 2026-11-29]
  - **3D customizer candidate:** parametric articulated parts + sockets for humanoids/monsters (VLM portrait→preset; CSG/SDF for rigid gear only).
  - **D4 (offline bake) reopen gate:** reopen if live 3D + shaders + stepped acting pass Lucas's bar at real phone scale/frame time; keep rotation through geometry.
  - **Next after taste filter:** price the *second* asset (hands-on minutes, free limits, repairs, size, frame time). Platform comparison: `../isoroll-module/ROADMAP.md` [isoroll-2].

## Foundry production baseline (2026-07-29)

The Foundry baseline exports cell sprites and a manifest from one layout. PLAYABLE validates mechanics; BAKEOFF compares kits, world-position rendering and painted textures. Module-local textures repeat at joins.

### Decisions taken 2026-07-29 (Lucas)

| # | Decision | Consequence |
|---|---|---|
| D1 | MVP ships knowingly-ugly pixels (arm A: repeated stones, joins don't flow) | PLAYABLE needs no in-browser renderer and no bake round-trip; look is judged in BAKEOFF, not before |
| D2 | **Full 8+1 views in the MVP** (not 4+1) | cheap under deterministic renderer (cardinal = view-table entry + existing projection flags; no NB-sheet cost) |
| D4 | Quality lane = **offline Python bake**; any browser renderer is preview-only | shipped pixels are always supersampled + AO + ink from offline renderer |
| D5 | Aesthetic target = **Feather-3D / Tiny Glade**, not literal Hades | Hades is hand-painted at artist cost. Rule: non-photometric flat ramp + linework always on |
| D6 | Art cost is paid **once at texture scale** (~40 materials), never per tile | ~40 materials is AI-able/commissionable; 500 tiles is not. Props: mesh once, render 9 views |
| D7 | Perf deferred, with one guard | unique-pixel memory scales with map area × views (draws unchanged). Keep `px_per_voxel` and `chunk` in manifest |

### Decisions taken 2026-07-31 (Lucas, asked mid-PLAYABLE)

| # | Decision | Consequence |
|---|---|---|
| D8 | **No painter in the MVP — scenes are authored as text DSL**, baked by CLI, imported into Foundry | In-Foundry painter not in MVP path. `loop/painter-mvp-1` **PARKED** at `3987979`; P7a off critical path. Revisit after PLAYABLE |
| D9 | Rotation = **instant in-place swap, all 9 views preloaded** | All 9 views load up front; rotate re-textures/repositions in place and re-derives walls/vision (cardinal in same cycle). Prices D7 memory immediately |
| D10 | **Walls are THIN — 1 ft, on a cell EDGE, not a 5 ft cell-filling block** | After PARITY: update DSL, massing, kit, placement, segments; at junctions render large wall face, never thin ends |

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

## Research finding — Wang tiles (2026-07-30, Lucas asked)

Corner tiles (dual-grid) constrain diagonal neighbours, halving texture memory and solving corner joins (Lagae & Dutré 2006). Derouet-Jourdan et al. cover stone/brick `wall_band` procedurally ("no cross / no long lines"). `A′` selects a neighbour-matched variant in O(1) (3 projection families, murals stay decals), while `B` re-renders. Open at BAKEOFF-time:
- [ ] Define 3D cell matching unit (1×3 vertical edge vs face corners) and variant generation route (Derouet-Jourdan procedural brick vs Cohen graphcut).
- [ ] Measure `A′` vs `B` cross-cell edge energy at BAKEOFF.

## Backlog

Every item's ref is in [refs/REFS.md](refs/REFS.md).

- [ ] [ludo-directional] Assess Ludo concept→3D→rig→sheet (rights, exports, code/repro) vs geometry bake across 8+1 views (verify top).
- [ ] [diorama] Assess Diorama palette/dither/ink & per-entity checks on one offline bake; keep 9-view export contract.; platform: ../isoroll-module/ROADMAP.md [isoroll-2].
- [ ] [t3-video] Assess T3-Video hardware, licence & asset fit; keep geometry-to-sprite contract.
- [ ] [soundbox] Assess Soundbox offline SFX/ambience (compat, licence, export).
- [ ] [idol] Assess Gaussian-splat prop views vs frozen contract (hidden faces, scale, hardware, licence).
- [ ] [scenario-3d-os] Assess Scenario 3D OS & agent skills for offline 3D/iso sprite generation.
- [ ] [isoroll-environment-life] Compare one bounded env-life example vs geometry/sprite/playback constraints.
- [ ] [gpu-unlock] Assess compute-bound workload transfer to our GPU/pipeline (hardware, precision, whole-task).
- [ ] [anatomy] Assess Anatomy on one bounded iso/temporal example vs verified geometry & Foundry playback.
- [ ] [rated-tools] Assess Higgsfield media export/rights/repro for illustrations (no sprite/geometry contract).
- [ ] [web-motion] Assess web-motion preview/playback fit while keeping deterministic geometry.
- [ ] [pixelfx-sheets] Assess patch-gg/pixelfx sheet exporter & acting vocabulary (wind-up, freeze, recovery) for isoroll animations.
- [ ] [nvidia-motionbricks] Assess NVIDIA MotionBricks for offline character rig/animation.
- [ ] [qwen-turbo-comfy] Assess Qwen-Image-2.1-Turbo GGUF VRAM & ComfyUI compat vs SDXL/NB.
- **[animater]** Assess Animater compat with Isoroll projection, elevation & occlusion.
- **[modder-patterns]** Assess Universal Modder discovery/asset/live-verify patterns vs our workflow.
- **[object-brush]** Compare object-brush controls vs frozen painter grammar.
- **[unimate]** Assess UniMate (licence, rig, hardware, foot contact) for 8+1 geometry bake.
- **Assess CapCut & Drift** (promo/devlog vs session capture; neither alters sprite pipeline) — ../../core/ROADMAP.md.
- **Assess Beakman level-creation process** (Barrow-and-Blade reel) — small scoping pass.
- **Assess PixelLab & Sprite Sheet Creator** — compare Wang/dual-grid/sheet-layout vocabulary with painter grammar & arm A′ (generated views fail geometry rule).
- **Assess Craft RPGs** — 5ft maps, party tokens, AI GM dialogues (hosted; keeps offline pipeline).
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
- **Caster grids `c4|c8|c16` and a blob foot shadow:** dropped 2026-12-01 — Lucas picked the full mesh; the lost foot shadow was a bias bug, fixed at its root.
- **Study #2 variants dropped 2026-12-01 (Lucas):** AA `legacy|msaa|preink|analytic|ss15|ss15n` + `bandaa` (`ss15n`=`ss15c` to the eye, ss15c cheaper on high dpi; analytic jaggies; bandaa no effect); blob proxy (vanished near floor props); `shmode=legacy` (split casts brazier shadows); caster `c2` (self-shadow specks); `rscale<1` as default (reads as pixel art: weak-phone lever, `#4A`); TAA/TSR (ghosting under koma-otoshi).
- **#5 Stylized Realism (`D.O.R.F.`, `Shadowglass`):** dropped 2026-11-29 (Lucas Lab v2.5 verdict) — normal-map dynamic lighting (`Pixel Art Lighter`) promoted to Transversal Layer across the 4 remaining styles.
- **Multi-style NPR patched over Observatório's monolithic `MeshStandardMaterial` (`lab.html` v1–v3):** rejected 2026-11-29 (Lucas Lab v3 verdict: `#1` and `#2` both *Fraco*) — leaks PBR shadow gradients and reads as generic old cel-shading with high token burn; replaced by isolated per-style studies built from scratch against reference targets.
- **Relaxing 8+1 views inside a 2D narrator style (2C):** rejected 2026-11-29 (Lucas + outside panel) — Route B uses offline geometry bake (`albedo+normal+depth`) by default (**2A**); changing D2 requires a separate core architecture decision.
- **Single-pass ink dilation calling `edgeAt()` inside multi-ring kernel (`136` lookups/px at `3.0 px`):** rejected 2026-11-29 (Lucas feel test) — tanks GPU frame rate while JS-only CPU timers hid it; use 2-pass `edgeMask → dilate` for `>1 px` ink and real frame-to-frame `dt` telemetry.
- **Thick outlines (`>1.5 px`) & zoom-out outline thinning in Advanced Toon:** rejected 2026-11-29 (Lucas v1/v2 verdict) — canon refs use thin lines, zoom-out thinning makes them vanish; keep `1.00 px` in screen space.
- **Unoccluded local point lights (`max(0.32, dot(N,L))` without shadow map) & smooth 3D cel gradients (Gaussian SSS, linear vertex AO, cosine bounce):** rejected 2026-11-29 (Lucas v1 verdict) — bled onto beam roofs, read as 3D; use shadow-mapped local lights (`geoN·L > 0`) and hard bands.
- **Hard abrupt cutoff on local point-light floor pools:** rejected 2026-11-29 (Lucas Phase 2 verdict) — reads unnatural across all presets; local point lights must disperse smoothly with distance.
- **Directional 2D grass-blade floor textures on 8+1 views & rigid weight-split GLB limbs:** rejected 2026-11-29 (Lucas Phase 2 verdict) — directional grass flips on rotation (use isotropic ground + normal/height relief); rigid-split limbs walk stiffly (use `SkinnedMesh` + CC0 rigs).
- **Simple 3D instanced grass (`InstancedMesh` 220/650 tufts), planar grass shader, & `refFinish` film-grain/backdrop toggle:** rejected 2026-11-29 (Lucas eyeball) — tufts did not harmonize, grain read as screen static; bespoke grass/water/dust shaders wait for the Transversal Layer.
- **Study #2 shadow variants dropped 2026-11-30 (Lucas):** `shproxy=capsules` (not real-looking), `pcf=rot4` (no difference vs cross5), `shbias=slope` (simplifies the shadow).

## Verification

`make verify-fast`. Geometry by code, never by model eyes; style by Lucas's
eyeball on a board before any step that produced images advances — both rules in `core/skills/iso-visual.md`.
Gitflow: `main` ← `develop` ← `feature/*`; every image-producing step ends on a board.
