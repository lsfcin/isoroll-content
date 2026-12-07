# isoroll-content
> Offline asset generation pipeline for the isoroll Foundry VTT module
> goal: [rpg-isoroll](../../brain/goals/rpg-isoroll.md)

**Reference since 2026-12-03:** live real-time work is `../isoroll`; this repo is the offline sprite/tile bake pipeline (`DSL v2 → [renderer] → cell sprites + manifest → Foundry`, companion to `../isoroll-module`).

**Read order:** [`ROADMAP.md`](ROADMAP.md) (live state, milestones) · [`SCENE-CREATION.md`](SCENE-CREATION.md) (canonical scene contract + kill-log) · [`SPECS.md`](SPECS.md) (decisions D1–D10, pipeline/layout/workflow/manifest specs, working rules). Visual work: load `core/skills/iso-visual.md` first.

**Core invariants:** offline Python bake ships pixels; NB (Gemini Flash Image) generates textures/decals; ComfyUI (`COMFY_DIR`) is utility-only; anything that rotates passes through geometry; geometry verified by code, style by human eyeball. Generated PNGs under `assets/` are gitignored; curated comparisons live in `benchmarks/`.

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`assets/`](assets/CONTEXT.md) | Generated art output — characters and tiles. Not curated reference material (see `../benchmarks/` for that). |
| [`benchmarks/`](benchmarks/CONTEXT.md) | Curated, tracked comparison images (checkpoint/anatomy/model tests) and QC dev output for the tile-guide generator. Each comparison folder carries its own `manifest.json` (model, seed, time_s, file — not the aspirational schema in SPECS.md… |
| [`design/`](design/CONTEXT.md) | — |
| [`refs/`](refs/CONTEXT.md) | Captured references for isoroll-content — tier-1 links in [REFS.md](refs/REFS.md); promote to `<slug>.yaml` for deep study (schema: `academy/papers/*/refs/CONTEXT.md`). |
| [`src/`](src/CONTEXT.md) | Source code for the isoroll-content pipeline — CLI and art-generation scripts. Generated/tracked assets live in `../assets/` and `../benchmarks/`, not here. |
| [`test/`](test/CONTEXT.md) | — |

| File | Description |
|------|-------------|
| `ISSUES.md` | What is currently untrue that we know about in this repo: hand-written issues first, every measured number inside its own generated block. |
| `ROADMAP.md` | Live scene-creation plan. Spec and kill-log: [SCENE-CREATION.md](SCENE-CREATION.md); frozen decisions: [design/](design/CONTEXT.md). Read the kill-log before reviving retired work; git holds superseded strategies. |
| `SCENE-CREATION.md` | Single source of truth for isoroll scene creation: goal, architecture, seam, contract, kill-log. **Status-free by rule** — no phases, no task state, no "current focus". What's next lives only in [ROADMAP.md](ROADMAP.md). The superseded… |
| `SETUP-comfy.md` | Install it, point COMFY_DIR at it, and fetch the models and extensions it needs. |
| `SETUP-local.md` | Python deps, the low-VRAM SDXL settings for a 3050, and the Blender lane. |
| `SETUP-verify.md` | Probes that say whether the install works, node by node. |
| `SETUP.md` | Environment setup for the isorolling content pipeline and future Foundry module. |
| `SPECS-debt.md` | What the runtime assumes, the pattern to prefer, and the debt not yet paid. |
| `SPECS-layout.md` | What lives where, which CLI entry points exist, and how src/cli/ is arranged. |
| `SPECS-manifests.md` | The benchmark and asset manifests, and how a tile, variant and file are named. |
| `SPECS-pipeline.md` | The pipeline that was chosen, and the concept-art prompts fed into it. |
| `SPECS-render.md` | The Blender camera rig, the VRAM budget, and the style path it has to hold. |
| `SPECS-workflow.md` | What a ComfyUI workflow must expose, the render profiles, the detailer state. |
| `SPECS.md` | isorolling Specs |
<!-- routing:end -->
