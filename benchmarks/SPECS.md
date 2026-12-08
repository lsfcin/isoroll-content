# benchmarks — Specs
> Manifest convention and script boundary for curated comparison outputs.

- Each comparison folder carries its own `manifest.json` (`model`, `seed`, `time_s`, `file`) — not the unused aspirational root schema in `SPECS-manifests.md`.
- Generator scripts (`run_anatomy_test.py`, `run_model_comparison.py`) live in `../src/pipeline/`, not here — this folder holds data, not code.
- Folder layout and addition rules: see [README.md](README.md).
