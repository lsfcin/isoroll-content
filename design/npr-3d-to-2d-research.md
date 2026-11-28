# NPR 3D → 2D Research Memo (Zero-UV Cheap Geometry)
> Technical synthesis for `[art-direction]` (2026-11-28): how deliberately simple, UV-free 3D geometry reads as crafted 2D art on PC and 390 px mobile screens.

## Why Lab v1 read as "3D with a filter"

1. **Flat vertex colors + faceted normals:** `flatShading: true` on spheres/cylinders exposed low-poly triangles before post-processing even ran.
2. **Screen-space texture overlays:** Grain and brushstrokes sampled `gl_FragCoord` (sliding glass effect) instead of sticking to surfaces.
3. **Uncompensated orthographic zoom:** Fixed 340p targets and unscaled outline kernels drifted between zoom extremes and blurred character silhouettes on 390 px screens.
4. **Equal edge weight everywhere:** Flagstone seams received the same dark ink weight as hero/monster silhouettes, muddying foot readability on mobile.
5. **Coupled VFX cadence + ring primitives:** Spell VFX inherited 12 fps stepped time and used stacked `RingGeometry` donuts instead of eroded, ink-rimmed shader ribbons at 60 fps.

## Three orthogonal zero-UV 3D → 2D pipelines (Lab v2)

| Pipeline | Surface (0-UV) | Lighting & Color | Outline & Zoom Rule | Cost / New Actor | Mobile 390 px Risk |
|---|---|---|---|---|---|
| **Guache & Tinta** (Hades / Oil-Paint) | World triplanar (scene) + object-space triplanar brush (actors) | 4-step quantized light ramp + warm key / cool indigo shadow split | Screen-space floor (`>= 1 px * DPR`), Kuwahara capped `<= 1.1` below `650 px`, actor weight `1.0` vs floor `0.42` | **0 UVs**: swap palette or primitive blockout | Over-darkened mortar seams if texture contrast isn't centered around `1.0` |
| **Pixel Art 3D** (DrunkyFrog / t3ssel8r) | Nearest-filtered discrete targets (`360/300/240p` by zoom tier) | Bayer 4×4 ordered dither + 8–12 level quantization | Camera snapped to orthographic texel grid; 1-texel silhouette ink + convex normal bevel highlight | **0 UVs**: primitives read as pixel blocks automatically | Shimmer if resolution changes continuously instead of discrete tiers + texel-snap |
| **Linha Clara** (Feather-3D / Tiny Glade) | Restrained surface grain (`0.22×`), clean coastal matte planes | Soft 4.5-step ramp, lifted pastel sunlit values, cool shadow tint | Selective sepia linework (`0.36` world / `1.0` actor) + diagonal hatch only in deep shadow | **0 UVs**: relies on clean silhouette + palette | Can look too plain on crude blockouts if lighting contrast is too timid |

## Engineering rules that sell cheap 3D as 2D

- **Object-space vs. world-space triplanar:** Static terrain uses world-space triplanar projection (`pow(|N|, 4)` blend); moving heroes and crude primitive monsters use **local object-space triplanar** so brushstrokes move with limbs and never swim.
- **Zero-extra-pass actor mask:** Write `isActor` (`1.0` vs `0.42`) into `tNormal.a` during the existing normal pass. Post-processing boosts actor rim/outline contrast while keeping ground seams quiet at 390 px.
- **Decoupled temporal cadence:** Character walk/idle and crude monster breathing step at **12 fps** (toned-down `0.022` walk bounce, no exaggerated squash); spell VFX always runs at **60 fps** with custom `ShaderMaterial` crescent taper, directional erosion, dark-plum ink rim, and streak sparks.
- **Crude-mesh existence proof:** `lab-monster.js` adds a 5-minute primitive Golem (boxes, spheres, octahedrons, 0 UVs) inside the Observatório patrol loop so every pipeline is judged on genuinely unpolished 3D geometry, not curated meshes.

## Open validation (eyeball + physical phone)

- Headless Chromium validates console cleanliness, zoom/texel behavior, and layout at `1280×800` and `390×844`, but real GPU frame time (`<= 16.7 ms`) must be verified on physical phone hardware.
- Next lock depends on Lucas's visual verdict in `lab.html` Tab 1 + 5-axis Taste Interview in Tab 2 (`isoroll-lab-v2`).
