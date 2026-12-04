# benchmarks
> Curated, tracked comparison images (checkpoint/anatomy/model tests) and QC dev output for the tile-guide generator. Each comparison folder carries its own `manifest.json` (model, seed, time_s, file — not the aspirational schema in SPECS.md, which is unused). Generator scripts (`run_anatomy_test.py`, `run_model_comparison.py`) live in `src/pipeline/`, not here — this folder holds data, not code.

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`tile-multiobject-test/`](tile-multiobject-test/CONTEXT.md) | Benchmark output — one NB multi-object tile comparison run. Images, not code. |

| File | Description |
|------|-------------|
| `README.md` | isorolling Benchmark Outputs |
| `anatomy-test/manifest.json` | ← add first-line comment |
| `hades-comparison/manifest.json` | ← add first-line comment |
| `model-comparison/EVALUATION.md` | Model Comparison — Evaluation |
| `model-comparison/manifest.json` | ← add first-line comment |
<!-- routing:end -->
