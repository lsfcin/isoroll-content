# benchmarks
> Curated comparison images and tile-guide QC outputs (data only, no code).

Each folder holds its own `manifest.json` (`model, seed, time_s, file`), not the unused root manifest schema.
Generator scripts (`run_anatomy_test.py`, `run_model_comparison.py`) live in `../src/pipeline/`; rules in [README.md](README.md) · [SPECS.md](SPECS.md).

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
