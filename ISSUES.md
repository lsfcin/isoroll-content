# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## Study #2 goldens predate the 2026-12-01 shadow defaults

`make verify-studies` fails on every Study #2 shot: the defaults moved (`shcast=mid`, `shedge=soft`, `shrad=10`, `shstyle=brush`, `facedark=1`, `olgap=1` `olk=1`, `vignette` 0.2, compass) and `golden/` still holds the old look. Regenerate with `--update` once Lucas approves the `studies/_shots/s2fix-*` boards. [src: agent 2026-12-02]

## Study #2 brazier light floods the floor with flat colour

Lucas (2026-12-02): under a cloud shadow (`cloudsh=1`), the Hades floor lit by the green and red braziers turns one flat colour with no texture nuance. Likely cause: `evalOnePointLight` (`studies/toon-glsl-beauty-lib.js`) adds `ptCol * ... * (0.45 + 0.55 * baseAlb)`, so 45% of the light ignores albedo. The A/B exists: dock row `ptalb` (0 = today's mix, 1 = `ptCol * baseAlb * 3.6`, the gain keeps the pool near today's brightness on the dark Hades floor); it awaits Lucas's eye, then the loser goes. The white-brazier-under-a-cloud test is still open. [src: agent 2026-12-02]

## `studies/vendor/` has no vendored-code exemption

Every authored `studies/` file is under the cap since 2026-12-01. `studies/vendor/*` waits for a `core/hooks/vendored.txt` line (outbox note to the root repo); it also blocks `shproxy=decimated` (633-line `SimplifyModifier.js`). The hook's per-file tsc fails through `vendor/index.js`: broken `vendor/GLTFLoader.d.ts` stub and no `.d.ts` for `three.core.min.js` (TS9005). [src: agent 2026-11-30]

## Study #2 is over budget on the Intel iGPU (the GPU we test on, by Lucas's choice)

Hades s1 desktop, `aa=ss15c`: ~18 ms GPU on the Intel UHD (budget 16.7), ~0.6 ms on the RTX 3050. Beauty is ~54%; `aa=off` saves ~9 ms (it also drops the 1.5x supersample), `outline=off` ~8 ms, zoom 2 costs +12 ms. The iGPU is shared, so absolute numbers drift 2–5x between windows: compare interleaved runs by their minimum, never medians from separate windows. Reproduce: `studies/tools/bench_studies.py --flat-out --launch "--use-angle=gl --enable-gpu --ignore-gpu-blocklist" --states hades-s1-ss15c-desktop`. Fixed in `[studies-npr-stress]` (S3). [src: agent 2026-12-01]

## Study #2 desktop got ~4 ms slower during the 2026-12-01 morning session

Interleaved A/B by minimum on the Intel iGPU, Hades s1 `ss15c` (10 rounds): `7945905` → `d3b878a` desktop +4.4 ms (B slower in 8 of 10), mostly beauty +2.4 and edge +1.5; mobile +0.7 (not clear). The HUD costs nothing measurable. Option costs at `27b7576` (desktop / mobile Δ by min): `shedge=soft` +4.6 / +1.1, `shedge=ch` +6.5 / +0.3, `shstyle=brush` +1.8, `shstyle=dots` ~0, `ptorbit` ~0 frozen, `aa=off` −14.3 / −4.1. Absolute ms drifted 2× within a window (desktop min ~40 ms vs ~14 ms in the morning), so only deltas count. Find the beauty/edge commit and fix it in `[studies-npr-stress]` (S3). [src: agent 2026-12-01]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]

## Study #2 W+D at `yawshift=0` walks at -92.8°, not -90°

The 8-direction snap (`snapGridDir`, `studies/study-toon-motion.js`) returns exactly -90°, but the Playwright walk (hades s1, `patrol=0`) measured -92.8°. Suspected wall sliding, unconfirmed: repeat in open floor. [src: agent 2026-12-02]
