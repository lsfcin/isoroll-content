# fixtures
> Committed inputs and expected outputs the suite asserts against, so a regression is a diff.
> spec: none

Everything here is read, never written, by a test. Three kinds live in [`golden/`](golden/):
the v2 DSL sources (`dsl_v2_*.txt`, including the two `invalid_*` cases that must raise), the
PNG sheets the postproc tests measure, and the cabin manifests the PLAYABLE fixture checks per
view.

A fixture is regenerated only when the contract it pins changes on purpose — re-baking one to
make a red test green is how a golden stops being an oracle.

<!-- routing:start -->
## Routing

| Subdirectory | Description |
|--------------|-------------|
| [`golden/`](golden/CONTEXT.md) | — |
<!-- routing:end -->
