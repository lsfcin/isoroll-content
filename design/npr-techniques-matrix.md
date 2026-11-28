# NPR 3D → 2D Techniques Matrix (5 Narrator Styles)
> Session 2 reverse-engineering for `[art-direction-v2]` (2026-11-28): **easy content generation** (`0-UV / modular`) on PC & 390 px phone (`<= 16.7 ms`).

## North Star: Easy Content Generation First

Creating the 2nd hero, 2nd monster, or new biome must take minutes, never artist days. Every reference technique below is split into **(a) pay-once shader/camera code** vs **(b) per-asset manual trap** (hand-edited normals, UV painting, per-frame 2D normal painting) that we replace with automated 0-UV substitutes.

## 5-Style Narrator Library Matrix

| # | Style & Canon Refs | Shader & Outline Mechanism | Lighting & Palette | 0-UV Content Automation Path | Cadence & VFX | 390 px Mobile Risk & Guard |
|---|---|---|---|---|---|---|
| **1** | **Illustrative (Flagship)** *Sable*, *Moebius*, *Feather-3D* | Roberts/Sobel depth + normal + strong internal crease ink (`dEdge*1.06 + crease*0.72`); zero plastic speculars | Sharp **3-band flat ramp** (warm ochre sunlit / crisp mid / cool indigo shadow); HSV-clean value separation | **Best 0-UV fit:** crude primitives + modular sockets look finished with palette swaps alone; zero textures needed | 12 fps char + 60 fps `VFX Simples`; restrained diagonal hatch in deep shadow | Too many floor lines muddy feet -> keep `world 0.62` vs `actor 1.0` and `>= 1 px * DPR` floor |
| **2** | **Advanced Toon** *Orbitals*, *Frieren*, *Guilty Gear* | Hard 1–2 step cel terminator + warm rim + camera-scaled silhouette outline | Clean 2-tone shadow split; subtle colored rim light | **Trap:** GG/Frieren hand-edit vertex normals per mesh. **0-UV fix:** blend smooth spherical/capsule proxy normals onto head & torso in vertex shader | 12 fps stepped ("em 2s") + crisp flash/hitstop at 60 fps | Facial shadow cracking at <70 px height -> spherical proxy normal hides nose/jaw creases |
| **3** | **Painterly** *Deep Paint*, *MIO*, *Singularity*, *Hades*, *Oil-Paint* | Quantized 4.5-step ramp + constrained directional Kuwahara (`r <= 1.0` on phone) + ink | Warm sunlit key vs cool plum/teal shadow (`smoothstep` split) | **Trap:** Deep Paint Grease Pencil / MIO painted UVs. **0-UV fix:** local **object-space triplanar** brush on actors + rotated 32° world triplanar on terrain | 12 fps char + 60 fps ribbon/particle VFX | Kuwahara blurs small faces and rotated/aligned brick textures stripe -> cap radius `<= 0.85` & rotate XZ 32° |
| **4** | **Pixel Art 3D** *Shadowglass*, *Never's End*, *t3ssel8r*, *Diorama* | Low-res nearest-filtered FBO + texel-snapped ortho camera + Bayer 4×4 dither + 1-texel bevel/ink | Palette quantized (6–16 steps) + convex normal edge highlight | **Best 0-UV fit:** primitive boxes/cylinders become crisp sprites in all 8+1 views automatically | 12 fps char + 60 fps native-res or snapped VFX | Inverted zoom target (`240p` at close zoom) blurs actors -> scale target UP (`280/340/400p`) as zoom increases |
| **5** | **Stylized Realism / 2D-Lit-3D** *D.O.R.F.*, *Nome*, *Siege & Sandfox*, *Pixel Lighter* | Per-pixel dynamic point lights (torches, spells) evaluated against normal + depth buffers | Warm/cool local light falloff + crisp shadow casting | **Trap:** hand-drawn 2D normal maps (*Siege*). **0-UV fix:** emit albedo + normal + depth from our 3D rig/bake (`[spritefusion-normals]` bridge) | 12 fps char + 60 fps dynamic spell light (`Undershine`) | Multi-map memory (`albedo+normal+depth` × 9 views) if offline baked -> test 1 chunk before committing |

## #1 Illustrative (`illustrative-sable`) Blueprint — Fixing Lab v2 `Linha Clara`

1. **Drop noisy scenery grain by default:** Lucas confirmed `Linha Clara` reads cleaner with triplanar textures OFF; `uStyleMode == 4` bypasses brick/stone triplanar noise completely so planes stay crisp like Moebius ink plates.
2. **3-Band Non-Photometric Ramp (baked into `lab-materials.js` + `lab-lenses-glsl.js`):** Instead of 5 gentle steps (which read timid below 150%), quantize into 3 crisp value planes (`0.23 / 0.55 / 0.84` with narrow `0.04–0.07` transitions) plus warm sunlit tint (`1.05, 1.00, 0.89`) and cool indigo shadow (`0.76, 0.78, 1.06`) — delivering 150% visual punch at default `100%` slider.
3. **Sable Internal Linework + Crevice-Only Hatch:** Boost `crease * 0.72` (geometric fold lines inside architecture and hero/Golem joints) alongside `dEdge * 1.06`, and restrict diagonal pen hatching strictly to deep shadow (`py < 0.23`).
4. **Session 3 Traps (from `sonnet-agy` critic):** (a) screen-space hatch (`gl_FragCoord`) can crawl/moiré during camera pans — anchor hatch to world/object space or drop on <650 px if noisy; (b) separate normal+depth pass at high mobile DPR burns fill-rate — measure physical phone (`<= 16.7 ms`); (c) proxy-normal / edge thresholds must normalize by actor scale/bone zone (head/torso only for Style 2) so non-convex monsters (claws, capes) don't require per-asset tuning.

## 6 Instagram Posts Teardown (`video --level full`)

| Shortcode & Author | What Is Shown | Style / Lane | Content Cost & Transferable Mechanism |
|---|---|---|---|
| `DgP86gjAZ5v` (`camila_illustration`) | 2D fantasy treehouses & hillside cityscape in teal/magenta/pastel palettes | #1 Illustrative / #3 Painterly | **Palette & silhouette ref only** (hand-drawn 2D) — confirms strong hue/value blocking |
| `DfggZZiTSL3` (`still.the.game` · *STILL*) | Isometric 3D snowy post-Soviet town; stark long shadows + night streetlight pools | #5 Stylized Realism (Isometric) | **High transfer:** moody ambient contrast + localized warm light pools over simple 3D blocks |
| `Dc6xKl3Ph2S` (`duckinvaders` · *Dim Rath*) | Top-down pixel-art action RPG; bright golden crescent slashes + white hit-flash | #4 Pixel 3D + VFX | **High transfer:** crescent slash arc + white-flash hit feedback reading cleanly from above |
| `DfIuElQAQcN` (`indiegamejoe` · *Goldman*) | Hand-drawn/animated 2D platformer (*"some areas took up to a year"*) | Anti-example (Cost) | **Explicit warning:** hand-drawn per-frame animation violates our minute-scale content target |
| `DecdQ9ltnjf` (`vasilev.yegor`) | 3D capsule duel: **1. White flash, 2. SFX, 3. Particles, 4. Knockback, 5. Shake+hitstop** | Transversal VFX (60 fps) | **Direct adopt:** 5-step combat juice works on crude 0-UV capsule actors without fancy meshes |
| `DgQRwIzsqLe` (`thirteen_autumns`) | Top-down pixel character wading in shallows with dynamic swirling white foam/ripples | #4 Pixel 3D + Water | **Direct adopt:** dynamic player-driven ripple/foam shader upgrades Observatório's shallow coast |

## Neural 3D Stylization Kill-Gate (`N1`)

Assessed against **RTX 3050 6 GB VRAM**, **390 px mobile (`<= 16.7 ms`)**, **9-view geometry contract**, and **minute-scale content authoring**:

| Paper / Method | Core Mechanism | 3050 6 GB / Mobile Fit | 9-View Geometry & Content Cost | Verdict & Max Transferable Idea |
|---|---|---|---|---|
| **AnyStyle (3DGS)** | Feed-forward zero-shot multimodal stylization on 3D Gaussians (AnySplat + CLIP) | **Fails:** typically 16–24 GB VRAM; cannot run in browser 390 px (`<= 16.7 ms`) | **Fails:** splats lack clean meshes/collision bounds; per-scene reconstruction overhead | **KILL** — transfer nothing; 0-UV shader library is faster and deterministic |
| **StyleGaussian** | VGG feature embedding on 3DGS + AdaIN + KNN 3D CNN (~10 fps desktop) | **Fails:** ~10 fps desktop is far below 60 fps mobile budget; training needs 12–24 GB | **Fails:** Gaussian splat representation breaks crisp toon/ink edges and 9-view bounds | **KILL** — confirms AdaIN/palette shifts belong in 2D/shader ramps, not 3DGS |
| **Diffutoon-2 (`arXiv:2611.30945`)** | Frozen video diffusion + outline/color modules for clip-to-toon | **Fails:** 12–24 GB VRAM; non-interactive clip generation | **Fails:** video diffusion breaks 8+1 directional geometry consistency across rotations | **KILL** — offline only if ever used for trailers, never game assets |
| **Disney Multi-Layer 3DGS Characters** | Rigged deformable mesh paired with multi-layer 3D Gaussians from single sheet | **Fails mobile:** multi-layer Gaussian splat evaluation exceeds phone frame budget | **Mixed:** hybrid mesh solves rigging, but heavy look-dev per character misses minute-scale target | **OFFLINE-ONLY / KILL for runtime** — keep **only** the architectural insight: separate base rig from stylized surface layer (our modular socket rig + shader) |
