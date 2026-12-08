# isorolling Specs

This file documents the current code and source structure so future agents can modify the project
without rediscovering the same constraints.

## Decisions

Lucas's rulings for the Foundry production baseline (D1–D7 2026-07-29, D8–D10 2026-07-31). `ROADMAP.md` cites them by id.

| # | Decision | Consequence |
|---|---|---|
| D1 | MVP ships knowingly-ugly pixels (arm A: repeated stones, joins don't flow) | PLAYABLE needs no in-browser renderer and no bake round-trip; look is judged in BAKEOFF |
| D2 | **Full 8+1 views in the MVP** (not 4+1) | cheap under the deterministic renderer: cardinal = view-table entry + projection flags |
| D4 | Quality lane = **offline Python bake**; any browser renderer is preview-only | shipped pixels are supersampled + AO + ink from the offline renderer |
| D5 | Aesthetic target = **Feather-3D / Tiny Glade**, not literal Hades | non-photometric flat ramp + linework always on |
| D6 | Art cost is paid **once at texture scale** (~40 materials), never per tile | props: mesh once, render 9 views |
| D7 | Perf deferred, with one guard | unique-pixel memory scales with map area × views; keep `px_per_voxel` and `chunk` in the manifest |
| D8 | **No painter in the MVP — scenes are authored as text DSL**, baked by CLI, imported into Foundry | `loop/painter-mvp-1` parked at `3987979`; revisit after PLAYABLE |
| D9 | Rotation = **instant in-place swap, all 9 views preloaded** | rotate re-textures/repositions in place and re-derives walls/vision; prices D7 memory now |
| D10 | **Walls are THIN — 1 ft, on a cell EDGE**, not a 5 ft block | after PARITY: update DSL, massing, kit, placement, segments; render the large face at junctions |

<!-- routing:start -->
## Routing

| Part | Description | Governs |
|------|-------------|---------|
| [`SPECS-debt.md`](SPECS-debt.md) | What the runtime assumes, the pattern to prefer, and the debt not yet paid. | src/ |
| [`SPECS-layout.md`](SPECS-layout.md) | What lives where, which CLI entry points exist, and how src/cli/ is arranged. | src/ |
| [`SPECS-manifests.md`](SPECS-manifests.md) | The benchmark and asset manifests, and how a tile, variant and file are named. | benchmarks/, assets/ |
| [`SPECS-pipeline.md`](SPECS-pipeline.md) | The pipeline that was chosen, and the concept-art prompts fed into it. | src/pipeline/ |
| [`SPECS-render.md`](SPECS-render.md) | The Blender camera rig, the VRAM budget, and the style path it has to hold. | src/pipeline/ |
| [`SPECS-workflow.md`](SPECS-workflow.md) | What a ComfyUI workflow must expose, the render profiles, the detailer state. | src/cli/workflows/ |
<!-- routing:end -->


## Pipeline Scope & Core Invariants

- **Reference since 2026-12-03:** live real-time work is `../isoroll`; this repo is the offline sprite/tile bake pipeline (`DSL v2 → [renderer] → cell sprites + manifest → Foundry`, companion to `../isoroll-module`).
- **Read order:** [`ROADMAP.md`](ROADMAP.md) (live state, milestones) · [`SCENE-CREATION.md`](SCENE-CREATION.md) (canonical scene contract + kill-log) · [`SPECS.md`](SPECS.md) (decisions D1–D10, pipeline/layout/workflow/manifest specs, working rules). Visual work: load `core/skills/iso-visual.md` first.
- **Core invariants:** offline Python bake ships pixels; NB (Gemini Flash Image) generates textures/decals; ComfyUI (`COMFY_DIR`) is utility-only; anything that rotates passes through geometry; geometry verified by code, style by human eyeball. Generated PNGs under `assets/` are gitignored; curated comparisons live in `benchmarks/`.
