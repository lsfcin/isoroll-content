# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## Study #2 is over budget on the Intel iGPU (the GPU we test on, by Lucas's choice)

Desktop `aa=ss15c` with today's defaults: 37–46 ms GPU on the Intel iGPU (budget 16.7), phone 8–9 ms; the composite alone is ~14.5 ms (2026-12-02, `studies/_shots/bench-s3b-*`). Any open page on the same iGPU (Lucas's browser tab) inflates every pass, so close it, and compare interleaved runs, never separate windows. Reproduce: `studies/tools/bench_studies.py --flat-out --states ss15c-desktop` (defaults to the Intel GPU). Fixed in `[studies-npr-perf]` (S3). [src: agent 2026-12-02]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]

## Study #2 W+D at `yawshift=0` walks at -92.8°, not -90°

The 8-direction snap (`snapGridDir`, `studies/study-toon-motion.js`) returns exactly -90°, but the Playwright walk (hades s1, `patrol=0`) measured -92.8°. Suspected wall sliding, unconfirmed: repeat in open floor. [src: agent 2026-12-02]
