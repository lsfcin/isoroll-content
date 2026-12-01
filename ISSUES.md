# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## `studies/` entered git over the size cap (`--no-verify`, Lucas OK 2026-11-30)

Eight authored files were moved verbatim and committed once with `--no-verify` to keep a pre-refactor baseline: `study-toon-{shaders,scene,app,actors}.js`, `study-illus-{shaders,app}.js`, `tools/build_toon_assets.py`, `tools/generate_floor_textures.py`. The `[studies-npr-core]` refactor cuts them under the cap. `studies/vendor/*` waits for a `core/hooks/vendored.txt` line (outbox note to the root repo). [src: agent 2026-11-30]

## Study #2 render pipeline defects (measured 2026-11-30)

- Shadow 12 fps throttle is defeated while the actor moves (`study-toon-app.js` sets `shadowDirty` on any x/z/heading change): shadow passes run every frame, ~50% of draw calls (orbitals 73 vs 35 draws/frame).
- Telemetry draw count is beauty-pass only (`renderer.info` autoReset): UI 16/24/20 vs real 63/107/63. Frame gate is rAF delta under vsync, so it cannot show headroom.
- Actor alpha-cutout `discard` on every fragment while depth/edge passes ignore alpha; sRGB decoded with `pow(2.2)` after filtering; objId collisions in stage S0 (auto ids overrun 46–49); walkable/height functions re-describe slab geometry by hand (0.05–0.1 m drift); dead backdrop/grain uniforms and per-frame flag normals.
[src: agent 2026-11-30]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]
