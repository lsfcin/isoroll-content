# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## Study #2 is over budget on the Intel iGPU (the GPU we test on, by Lucas's choice)

Desktop `aa=ss15c` (hades): 40.5 ms real frame cost (`sync=1`), budget 16.7; phone 12 ms. Composite 13.1 ms, of which `olgap` (12 mask reads per pixel) is 8.1 ms and `sunrim` 1.4 ms; beauty 18.3 ms. Per-pass `prof=1` timers agree with `sync=1` (sum + ~4 ms CPU); headless flat-out fps does not (rAF never waits for the GPU), so judge by `sync ms`, never fps. Any open page on the same iGPU inflates every pass: close it. Reproduce: `studies/tools/bench_studies.py --flat-out --sync --states hades-ss15c --ab "|olgap=0"` (`_shots/bench-s3c-*`). At 32 actors (`stress=32`): 60.0 ms (zoom 0.5 35.1, max 123.0), 200 actors 94.8; beauty is per covered pixel (48.9 ms at max zoom with 2 actors), and in it shadow lookups cost 19.1, point lights 6.1, soft vs hard 6.1, `cloudsh` 4.7, brush 2.7. `aa=off` saves 25.4 ms at zoom 1 and 42.9 at max (an older "1.6" came from a bench bug: the `--ab` arm lost to the state's own param). After S3 wave 2 (stress=32, sync mean, no browser open, `_shots/bench-s3w2-*`): zoom 0.5 23.4, 0.8 29.0, 1 33.7, max 57.3 (beauty 13.9 / 34.3 at zoom 1 / max). Per lever (zoom 1 / max): depth prepass −12.4 / −33.4, L4a (brush once, no unused shadow maps) −7.3 / −17.3, `olgap` radius cut −5.5 / −17.7, one cloud read −6.2 / −12.1. Wave 3 (`_shots/bench-s3w3-*`): `inkss` depth prepass −8.4 / −19.0 (hades `inkss` 26.0 ms at zoom 1, now below `ss15c`), particles no longer block it −7.5 / −22.1 (frieren), `tPtDyn` skip −0.4 / −2.2. Upper bounds (B−A, zoom 1 / max, `_shots/bench-s3w3-decomp-*`): every shadow read (`shedge=off`) −4.1 / −9.8, point lights −3.6 / −6.6, composite logic (`dbg=compflat`) −5.6 / −6.2, of which `olgap` ≈ 2.5. Wave 4 (`_shots/bench-s3w4-*`, base 32.5 / 55.3): sun-map lookups alone −2.7 / −8.1 (the rest of `shedge=off` is brazier maps and the cloud edge); `shmm` ±0.2 (rejected); `inktile` comp −2.0 / −0.6 but frame +3.9 / +5.5 even with a two-level reduction (rejected). Fixed in `[studies-npr-perf]` (S3). [src: agent 2026-12-03]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]

## Study #2 W+D at `yawshift=0` walks at -92.8°, not -90°

The 8-direction snap (`snapGridDir`, `studies/study-toon-motion.js`) returns exactly -90°, but the Playwright walk (hades s1, `patrol=0`) measured -92.8°. Suspected wall sliding, unconfirmed: repeat in open floor. [src: agent 2026-12-02]
