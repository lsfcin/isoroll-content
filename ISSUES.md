# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## `studies/` entered git over the size cap (`--no-verify`, Lucas OK 2026-11-30)

Still over: `study-illus-shaders.js` (490), `tools/build_toon_assets.py` (871), `tools/generate_floor_textures.py` (336); a commit that stages one is refused. Study #2 toon went under the cap 2026-11-30 (`a1e1e45`); `[studies-npr-core]` (5) cuts the rest. `studies/vendor/*` waits for a `core/hooks/vendored.txt` line (outbox note to the root repo); it also blocks `shproxy=decimated` (633-line `SimplifyModifier.js`). The hook's per-file tsc fails through `vendor/index.js`: broken `vendor/GLTFLoader.d.ts` stub and no `.d.ts` for `three.core.min.js` (TS9005). [src: agent 2026-11-30]

## Study #2 is over budget on the Intel iGPU (the GPU we test on, by Lucas's choice)

Hades s1 desktop, `aa=ss15c`: ~18 ms GPU on the Intel UHD (budget 16.7), ~0.6 ms on the RTX 3050. Beauty is ~54%; `aa=off` saves ~9 ms (it also drops the 1.5x supersample), `outline=off` ~8 ms, zoom 2 costs +12 ms. The iGPU is shared, so absolute numbers drift 2–5x between windows: compare interleaved runs by their minimum, never medians from separate windows. Reproduce: `studies/tools/bench_studies.py --flat-out --launch "--use-angle=gl --enable-gpu --ignore-gpu-blocklist" --states hades-s1-ss15c-desktop`. `[studies-npr-core]` (2). [src: agent 2026-12-01]

## Lucas saw the HUD's p95 grow during the 2026-12-01 session (unconfirmed)

The HUD's p95 is the frame-to-frame interval (GPU + CPU + vsync), not CPU time. Headless benches were running on the same Intel iGPU while he looked, which alone inflates it. Settle it with an interleaved A/B by minimum between `7945905` (session start) and the session's last commit, no other GPU load. [src: agent 2026-12-01]

## S1 stages log "Texture marked for update but no image data found"

Every `stage=s1` load logs 4–8 three.js warnings, in every AA and shadow variant. Their source has not been traced yet. The verifier does not fail on warnings. [src: agent 2026-12-01]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]
