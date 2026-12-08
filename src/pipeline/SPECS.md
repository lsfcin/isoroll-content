# pipeline — Specs
> Legacy quarantine status and known scale caveats for guide rendering and kit assembly.

- **Canonical spec:** [../../SCENE-CREATION.md](../../SCENE-CREATION.md).
- **Status tags:** `[OBSOLETE-MESH]` = quarantined legacy (kept only as P-Kit fallback lane — don't extend, don't delete without a cleanup pass). `guide_marks.py`/`scene_anchors.py` = **PARKED at scene scale** (single-pass scene generation killed 2026-07-08); still live at tile/kit-sheet scale.
- **Known scale caveat:** `tile_guide_render.py::fit_scale` autofits per cell — cross-view px-per-voxel drifts; fix spec'd in `SCENE-CREATION.md § Scale-consistency` (program P3).
