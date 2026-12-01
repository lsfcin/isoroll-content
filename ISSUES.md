# isoroll-content issues
> What is currently untrue that we know about in this repo: hand-written issues
> first, every measured number inside its own generated block.

## Player artwork has no entry point in the Observatório prototype

Its character builder chooses a coded model by player index. Its lightweight renderer reads baked images of those same models. A player can bring a finished portrait but cannot select it as their character. Reproduce by joining a room and looking for a way to use a new image. Follow [art-direction] in ROADMAP.md to test identity, hidden views and the cost of adding another asset. [src: agent 2026-11-28]

## `studies/` entered git over the size cap (`--no-verify`, Lucas OK 2026-11-30)

Still over: `study-illus-shaders.js` (490), `tools/build_toon_assets.py` (871), `tools/generate_floor_textures.py` (336); a commit that stages one is refused. Study #2 toon went under the cap 2026-11-30 (`a1e1e45`); `[studies-npr-core]` (3) cuts the rest. `studies/vendor/*` waits for a `core/hooks/vendored.txt` line (outbox note to the root repo). [src: agent 2026-11-30]

## Study #2 render pipeline defects (measured 2026-11-30)

- Shadow 12 fps throttle is defeated while the actor moves (`study-toon-app.js` sets `shadowDirty` on any x/z/heading change): shadow passes run every frame, ~50% of draw calls (orbitals 73 vs 35 draws/frame).
- Actor alpha-cutout `discard` on every fragment while depth/edge passes ignore alpha; sRGB decoded with `pow(2.2)` after filtering; objId collisions in stage S0 (auto ids overrun 46–49); walkable/height functions re-describe slab geometry by hand (0.05–0.1 m drift); dead backdrop/grain uniforms and per-frame flag normals.
[src: agent 2026-11-30]

## Study #2 AA blurs ink and texture (measured 2026-11-30)

With `aa=1` (the default) the ~1 px ink outline nearly vanishes and floor texture and faces go soft, worst zoomed out (frieren s1, zoom 0.55 and 1.0, `aa=0` vs `aa=1`). Cause: the final FXAA pass runs on the composite after ink is drawn and its contrast threshold catches every 1 px line. MSAA covers only geometry edges, the edge G-buffer is not multisampled, and cel band/shadow edges were only smoothed by FXAA. Variants to test: `[studies-npr-core]` (2). [src: agent 2026-11-30]

## Sawtooth shadow on grazing surfaces (Lucas, 2026-11-30)

Jagged triangle-like shadow bands appear on surfaces near-parallel to the sun: the Sentinel's yellow belt, Frieren's dress sides, and the stair-stepped edge of the stone block's cast shadow (frieren s1, zoomed in). Likely causes: one 1536² sun map covering the whole ~15 m scene (texels 3–5 px at zoom), constant depth bias (`0.0022` + `0.025` normal offset) without slope scaling, and BackSide depth on thin SOLIDIFY shells. Planned fix with [studies-npr-core] D1: tight actor-only shadow frustum (or shadow proxies), slope-scaled bias, rotated-grid 4-tap PCF with a narrow smoothstep (hard but clean edge). Acceptance: a golden shot of this case shows no stair-steps. [src: agent 2026-11-30]

## Shortlinks `lucassf.pages.dev/isoroll/*` in `refs/REFS.md` return HTTP 404

Ten `isoroll/*` shortlinks in `refs/REFS.md` (and `../isoroll-module/refs/REFS.md`) resolve to HTTP 404 on `lucassf.pages.dev`. Their targets live in `code/wos/core/tools/links/links.txt` and are missing from root `core/tools/links/links.txt` (or unpublished via `cfpages build --push`). Reproduce with `curl -sI https://lucassf.pages.dev/isoroll/oil-paint`. [src: agent 2026-11-28]
