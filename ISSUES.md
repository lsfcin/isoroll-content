# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## `studies/` entered git over the size cap (`--no-verify`, Lucas OK 2026-11-30)

Still over: `study-illus-shaders.js` (490), `tools/build_toon_assets.py` (871), `tools/generate_floor_textures.py` (336); a commit that stages one is refused. Study #2 toon went under the cap 2026-11-30 (`a1e1e45`); `[studies-npr-core]` (5) cuts the rest. `studies/vendor/*` waits for a `core/hooks/vendored.txt` line (outbox note to the root repo); it also blocks `shproxy=decimated` (633-line `SimplifyModifier.js`). The hook's per-file tsc fails through `vendor/index.js`: broken `vendor/GLTFLoader.d.ts` stub and no `.d.ts` for `three.core.min.js` (TS9005). [src: agent 2026-11-30]

## Study #2 costs 2–3x the GPU time on the Intel iGPU, which Lucas's browser likely uses

This laptop has an Intel UHD iGPU and an RTX 3050 (prime `on-demand`). Hades s1 desktop, `aa=ss15c`: ~0.6 ms on the NVIDIA GPU, ~18–30 ms on the Intel one. The beauty pass is most of that cost, and the cost grows with zoom (more shaded pixels). Brave's GPU is unconfirmed: check `brave://gpu`. Reproduce with `studies/tools/bench_studies.py --flat-out`, once with the default launch (NVIDIA) and once with `--launch "--use-angle=gl --enable-gpu --ignore-gpu-blocklist"` (Intel). `[studies-npr-core]` (2). [src: agent 2026-12-01]

## S1 stages log "Texture marked for update but no image data found"

Every `stage=s1` load logs 4–8 three.js warnings, in every AA and shadow variant. Their source has not been traced yet. The verifier does not fail on warnings. [src: agent 2026-12-01]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]
