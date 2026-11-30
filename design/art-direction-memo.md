# Art direction — player artwork and style lab
> Decision memo for [art-direction] (2026-11-28): translated player-image target, option costs, outside panel verdicts, 3D customizer boundary, and conditional D4 reopen gate.

## Readings of "doing justice to the player's image"

| Reading | What walks on the board | Precedent | Verdict (Lucas, 2026-11-28) |
|---|---|---|---|
| **(a) Literal** | The player's own pixels move | Paper Mario, Octopath, Wildermyth | Floor only (T4 reference) |
| **(b) Translated** | Original portrait stays in UI; character is redrawn in Isoroll's house style | **Hades** (Jen Zee portraits + 3D models → sprites) | **Selected target** |
| **(c) Mixed** | Each character keeps its own visual style | Spider-Verse | Deferred |

## Options × effort × outside panel (Codex + Argon, 2026-11-28)

| Option | Scope | Est. effort | Panel verdict & key risk |
|---|---|---|---|
| **T1** External reference taste wall | Pairwise A/B HTML of external works | ~1 h | **Demote/fold:** commercial art inflates expectations without testing our pipeline; kept only as Tab 2 alongside live code lenses |
| **T2** Live shader + temporal lenses on Observatório | Code-only GLSL lenses × cadence (60 vs 12 fps on 2s + acting/hitstop) × VFX | 1–2 sessions | **Focus on phone-readable lenses:** at 50–90 px character height, heavy Kuwahara/halftone can blur faces; **built in `lab.html`** |
| **T3a** 2D puppet from portrait | Animated-Drawings-style cutout rig | 2+ sessions | **Drop:** mirror fails 8+1 views; busts and cloaks break 2D rigging |
| **T3b** Parametric 3D miniature / customizer | Rigid articulated parts + sockets + VLM-extracted palette/preset from portrait | 1–2 sessions | **Both prioritize:** 8+1 views free by geometry; 2nd character drops to seconds |
| **T3c** Image → 3D mesh + auto-rig | Hunyuan3D / TRELLIS / DrawingSpinUp + Mixamo + toon | Several sessions | **Drop for now:** ~24 GB VRAM exceeds 6 GB 3050, dirty topology breaks toon normals/outlines |
| **T4** Living card / standee | Portrait billboard with base, jump/squash walk | ~2 h | **Keep as literal floor** if needed: risks ambiguous spell facing & MUGEN collage |

## Baseline verdict & architectural boundaries

- **Observatório baseline:** spatial feel and fluidity approved on PC & phone; **flat low-poly shading and continuous 60 fps motion are explicitly insufficient**. Needs shader/paint pass + 12 fps stepped acting + graphic VFX.
- **3D customizer + CSG:** use rigid articulated parts and parametric sockets for humanoids and monsters (different base rigs per body plan); reserve Constructive Solid Geometry (CSG) / Signed Distance Fields (SDF) for rigid armor/gear/props, never deforming joints.
- **D4 (offline Python bake) reopen gate:** keep "anything that rotates passes through known geometry"; reopen D4 for standalone play only if live 3D + shaders + stepped acting pass Lucas's visual bar at real phone scale and frame time.

## Lab v1 feedback & v2 requirements (Lucas, 2026-11-28)

- **3D → 2D stylization gap (research needed before locking a look):** DrunkyFrogGames ([reel](https://www.instagram.com/reel/DfqSGsDsBx7/)) shows 3D genuinely reading as 2D; Lab v1 is still far from that bar. Pixelation is only one option among others. Reaching convincing 3D → 2D requires combining authored/painted textures (currently missing; Observatório uses flat vertex colors), pixel shaders, camera-distance scaling, and outlines — study stylized Non-Photorealistic Rendering (NPR) deeply before choosing.
- **Temporal cadence & VFX (decided):**
  - **12 fps normal** preferred for character walk (acting concept works, but current squash/bounce walk is exaggerated — tone down).
  - **VFX must run at 60 fps** — low-fps/stepped VFX looks bad in all cases.
  - Current "Hades graphic VFX" looks ugly due to weak implementation, not the Hades reference itself; redesign properly at 60 fps.
- **Camera distance & shader strength:**
  - Zoom/distance strongly governs readability: `Pixel Art 3D` looked minimally decent at one zoom extreme and overly blurry at the other, while painted/ink lenses (`Tinta & Guache`, etc.) worked better at the opposite zoom. Shaders and outlines must adapt cleanly to camera distance.
  - Non-pixel lenses feel too modest/timid — add a **shader strength/intensity control** and pair **textures + shaders** rather than relying on post-process filters over flat colors alone.
- **Lab v2 & Reference Wall scope (2026-11-28):**
  - Core thesis sharpened: **existence proof that cheap, zero-UV 3D geometry (easy monster/character creation) can render as high-craft 2D on PC & 390 px phone**, with **no new character animations** right now (only 12 fps normal walk + 60 fps graphic VFX).
  - Research synthesized in [npr-3d-to-2d-research.md](npr-3d-to-2d-research.md); `lab.html` v2 upgraded with Tab 2 first-class Reference Wall (13 local visual previews + 5-axis taste interview), zero-UV triplanar materials, primitive Coral Golem test actor, zoom-adaptive outlines + discrete texel-snapped Pixel Art 3D, shader intensity slider, fixed wheel zoom, and redesigned 60 fps `ShaderMaterial` slash VFX.
- **5-Style Narrator Library (Lucas, 2026-11-28):**
  1. **Illustrative Rendering (Flagship #1 / carro-chefe):** Sable, Moebius, Feather-3D — contours, hatching, internal lines, flat colors, non-standard lighting.
  2. **Advanced Toon Shading:** Anime/cartoon look (Orbitals, Frieren 80.lv, Guilty Gear, DBFZ) — hard shadows, normal manipulation, camera-dependent shading/outlines.
  3. **Painterly Rendering:** Watercolor/oil/gouache (Hades, Arcane, Blender Deep Paint, MIO, Singularity, Danse Macabre, Oil-Paint).
  4. **Pixel Art Rendering:** 3D pixel art (Project Shadowglass, Never's End, t3ssel8r, DrunkyFrogGames, Diorama).
  5. **Stylized Realism:** Realistic materials/lighting + 2D/3D normal-map bridge (D.O.R.F., Nome, Siege & Sandfox).
  - **North Star — Easy Content Generation (Lucas, 2026-11-28):** Creating the 2nd hero, 2nd monster, or new map must stay fast and cheap (0-UV / shader-driven / modular / geometry-derived), never per-asset hand-painting or hand-drawn normal maps.

## Lab v2 Eyeball Verdict & Bug List (Lucas, 2026-11-28)

- **Telemetry (PC):** 191 fps (p95 10.1 ms), 1 draw (`A=baseline/flat` vs `B=gouache-hades/tex`). Physical phone GPU check still pending.
- **Triplanar brick alignment bug:** World-space floor pattern aligns 100% with camera horizontal/vertical axes at some angles, producing unnatural vertical stripes — rotate floor triplanar axes off-grid from all 8 camera views.
- **Pixel Art 3D regression:** Looked worse than Lab v1, and intensity slider had negligible effect (v1 worked at max zoom; v2 inverted `lowHeightForZoom`, hurting close-up legibility).
- **Linha Clara:** Best of the 3 (interesting at **150% intensity**, not yet sufficient), and reads **cleaner with triplanar textures OFF** (flat planes).
- **Cadence & VFX locked:** **12 fps character + 60 fps VFX** confirmed ideal; graphic VFX improved over v1 but still reads exaggerated/"goofy", so **VFX Simples 60 fps** remains superior for now.
- **5-Axis Interview & 5-Style principle:** Answers (`Selective thin line`, `Pixel + dither`, `Equal hero/scene weight`, `Dark fantasy`, `Modular customizer`) are exploratory signals only — Lucas explicitly requires **enabling all 5 narrator styles** rather than locking one.
- **Reference votes:** `sim` = `art-of-hades`, `oil-paint`, `t3ssel8r`, `brush-rush`, `feather-3d`, `vertex-paint`, `pixel-lighter`, `undershine`, `nostra-grass`, `diorama`, `ludo-directional`; `talvez` = `maxime-painterly`, `drunkyflog-360p`, `caio-lowpoly`, `three-halftone`, `guilty-gear-gdc`, `pixelfx`, `drawing-spin-up`; `nao` = `animated-drawings`.

## Lab v2.5 & Wall v3 Verdict (Lucas, 2026-11-29)

- **Telemetry (PC):** 400 fps (p95 9.8 ms), 23 draws (`A=baseline/flat/100%` vs `B=illustrative-sable/flat/100%`). Physical 390 px phone check pending Session 3.
- **Lab v2.5 visual verdict:** `illustrative-sable` improved dramatically at **150% strength + 12 fps acting + graphic VFX** (both Sable and graphic VFX read much better), though noise/artifacts remain near tonal thresholds. Other lenses (`gouache-hades`, `pixel-3d`, `linha-clara`) are still weak.
- **4-Style Library + Transversal Layer (taxonomy v4):**
  1. **#1 Illustrative (Flagship):** *Sable*, *Moebius*, *Feather-3D*.
  2. **#2 Advanced Toon:** *Orbitals*, *Frieren*, and **Hades** (reclassified here by resulting visual style rather than technique).
  3. **#3 Painterly / Pictorial:** **`Brush Rush` (Snowboarding)** is the category winner, alongside *Oil-Paint*, *Deep Paint*, *MIO*, *Singularity*.
  4. **#4 Pixel Art 3D:** **`NOSTRA` (`@runecraft_studios`)** + *t3ssel8r*, *Never's End*, *Diorama*, *Dim Rath*.
  - **#5 Stylized Realism dropped:** *D.O.R.F.* and *Shadowglass* discarded (`nao`).
  - **Transversal Layer (cross-style):** *Pixel Art Lighter* (editable normals / local light, moved out of Realism), *Undershine*, **`@thirteen_autumns`** (reactive water `DgQRwIzsqLe`, curtain `DgGKyX7M8c1`, sand `DfsWJh6t9ss`, torch trail `DfczAjuIxIv`), **`@runecraft_studios` / *NOSTRA*** (37k grass `DfwMdQ6hGlh`, winter `DfrC6gNBZSa`, water reflection `Dfl5VeghaTb`), *5-step hit juice* (`DecdQ9ltnjf`), *Vertex Paint*, and `12 fps acting + 60 fps VFX`.
  - **Infeasible references kept as visual bar only:** *Eternal Life of Goldman* (`DfIuElQAQcN`).
- **Session 3 scope (approved Option A, focused):** Replace 5-axis interview with **per-style evaluation panel**, update Wall v4, eliminate the 5 artifact sources in **#1 Illustrative**, and prototype **#2 Advanced Toon** (0-UV spherical/capsule proxy normals). Defer `#3 Painterly`, `#4 Pixel 3D`, and transversal feature code to Session 4 so Session 3 stays razor-focused.

## Lab v3 Verdict & Isolated-Studies Pivot (Lucas, 2026-11-29)

- **Telemetry (PC):** `235 fps (p95 8.1 ms) · zoom 1.08× · 1 draws` (`A=illustrative-sable/flat/100%/12fps-acting/graphic`).
- **Lab v3 visual verdict:**
  - `#1 Illustrativo` (**Fraco**): still has shadow gradients, noise/artifacts, and lines that lack clear hand-drawn quality.
  - `#2 Toon Avançado` (**Fraco**): reads like generic old cel-shaded 3D, far from references (*Orbitals* / *Frieren* / *Hades*), with heavy black outlines.
  - Note: Lucas still wants to test and enable all styles, but patching all styles inside one monolithic prototype burns tokens with tiny visual gain.
- **Strategic pivot (Isolated Studies per Style):** Free each style from Observatório's monolithic `MeshStandardMaterial` + `onBeforeCompile` pipeline. Build **1 dedicated standalone study per style** from scratch (starting with `#1 Ilustrativo`, reproducing *Sable* / *Moebius* / *Feather-3D* directly against the visual references until it matches their quality bar), then `#2 Toon Avançado`, `#3 Painterly · Brush Rush`, `#4 Pixel Art 3D · NOSTRA`, and the Transversal layer (`Deb7phGMK-m`, `@thirteen_autumns`, `@runecraft_studios`). Integrate back into the main prototype only after each style clears Lucas's eyeball bar.

## Session 4 Reorg — Two Production Routes & Acceptance Gate (Lucas, 2026-11-29)

- **1A — Two Production Routes × Styles (1 active study at a time):** Split **Route A (`3D → 2D`, 0-UV realtime)** (`#1 Illustrative`, `#2 Toon`, `#3 Painterly`, `#4A Pixel Art 3D`) from **Route B (`2D → 3D-feel`, enriched 2D isometric)** (`#4B Pixel Art 2D Enriched` sequential after `#4A`, plus `#5 2D Painted/Illustrated Relit`). **Transversal Layer** (Voronoi 0-frame water *Valdrin* `Deb7phGMK-m`, reactive surfaces `@thirteen_autumns`, normal lighting `Pixel Art Lighter`/`Undershine`, `12 fps` actors + `60 fps` code VFX [`patch.gg/pixel-effects` `DgTtfWuB5-a` & ribbons], and **Tactical Wide-Zoom Scale Profile** *Land & Liege* `Df6eR-JALrt`) applies across routes on demand.
- **2A — Route B 8+1 & cheap-2nd-asset contract:** Default Route B to **offline geometry bake → `albedo + normal + depth` atlases** (D4) so 8+1 views and deterministic geometry hold. Native micro-pixel 2D (`2B`, 10–18 px *Land & Liege* scale) enters only as a bounded 8-direction legibility test inside `#4B`; relaxing 8+1 views (`2C`) is **rejected**.
- **3A — Active Session 4 scope & outside panel (`sonnet-agy`, 2026-11-29):** Panel warned against repeating Session 3 sprawl across unverified fronts, demanded explicit acceptance criteria per study (`eyeball PC+390px`, `<=16.7ms` on `390px`, `8+1 views`, `2nd-asset cost`), and flagged 3-atlas memory/fill-rate cost for Route B on `390px`. Approved **3A**: complete standalone **Isolated Study #1 (`Illustrative`)** from scratch (pure `ShaderMaterial`, zero `MeshStandardMaterial`) before advancing down the queue.
- **Isolated Study #1 Eyeball Verdict (Lucas, 2026-11-29 — LOCKED / PC PASS):**
  - **Locked recipe:** `1.0 px` solid black ink (`#09070c`), **2-band flat ramp (`bands=2`)**, `12 fps` actors, `hatch=ON` optional (`OFF` fallback in heavy scenes / `<650 px`); *Sable* preferred reference, while *Sable / Moebius / Feather-3D* are per-scene artistic palette choices.
  - **Narrator Configurable Filters & Presets (Product Principle):** expose per-scene/campaign visual presets & tunable filters to the narrator (palette/lighting mood, outline thickness, ink tone black vs palette, hatching on/off, actor cadence).
  - **GPU & Telemetry Lessons:** (a) single-pass dilation calling `edgeAt()` inside a 2-ring kernel (`136` texture lookups/px at `3.0 px`) causes severe GPU stutter — thick ink (`>1 px`) must use a **2-pass `edgeMask (1-ch) → 8-tap dilate`**; (b) JS-only CPU timing hid GPU stutter — all studies must measure **real frame-to-frame delta (`nowMs - prevMs`)**.
  - **Out-of-scope / pending:** `F` spell VFX scored weak (queued for 60 fps VFX pass); physical phone GPU timing still pending.
- **Isolated Study #2 v1 Eyeball Verdict & v2 Engine Fixes (Lucas, 2026-11-29):**
  - **Verdict:** *Quase — insuficiente* (`Frieren` palette pleasant, *Hades*/*Orbitals* not yet recognizable vs refs). **Guilty Gear** de-emphasized; targets locked to `orbitals-test.jpg`, `hades-test.png`, `frieren-test.jpeg` (all 3 in `lab-refs-media/`).
  - **Root causes fixed in Study #2 v2 (Option A engine-first):** (1) eliminated all 4 smooth 3D gradient leaks (Gaussian SSS, linear vertex AO, cosine shadow bounce, smooth point falloff) in favor of hard `fwidth` 2/3-band cel + hard specular; (2) replaced unoccluded roof-bleeding point lights with real `512×512` shadow-mapped local lights (`geoN·L > 0`) — promoted to Transversal Layer for Study #1 too; (3) added WebGL2 MSAA + 5-tap FXAA to kill stair-stepping (*serrilhado*); (4) switched `edgeMaskRT` to `LinearFilter` for smooth continuous `0.6–1.5 px` thin outlines (no thick lines), silhouette > interior hierarchy, zoom-out thinning, and hue-preserving tinting; (5) kept Hades 5-step hit-juice feel while dropping amateur square particles/floor donut until dedicated VFX pass; removed dead `Vincos Atores` and `Polimento 90s` toggles.
  - **Phase 2 Cost-Benefit Modeling Plan (after v2 engine check):** validate style compatibility against all 3 reference frames with **modular character upgrade/texturing first** and **low-detail scenery** (avoid expensive hand-modeled scene replication).
  - **2D-Feel Motion & Camera Hypotheses (Lucas, 2026-11-29 — research before A/B prototyping):** (1) **Camera turn cadence:** test smooth damping vs instant cut vs *ease-out → cut → ease-in* across the 8+1 views; (2) **Key-pose stepping (*koma-otoshi*):** uninterpolated pose-to-pose jumps rather than mere FPS-throttled continuous curves; (3) **Consistent 2D geometric imperfection:** research cinema/game techniques (Shedworks *Imperfection*, *Spider-Verse* / *Arcane* / *Guilty Gear* smear & silhouette cheats, *line boil*) to determine when/where cheap geometric distortion sells 2D hand-drawn feel without looking broken.
- **Isolated Study #2 v2 Eyeball Verdict (Lucas, 2026-11-29 — ENGINE PC PASS):**
  - **Verdict:** *"Ficou bem melhor"* (`Study #2 v2 Toon | preset=orbitals bands=2 outline=dark line=1.00px world=100% tint=100% aa=true hier=true lights=true vfx=hades | 94 fps · p95 16.7ms · 34 draws`).
  - **Approved:** zero-gradient `2-band hard` cel across all 3 presets (*Orbitals*, *Hades*, *Frieren*), WebGL2 MSAA + FXAA (*"ficou bem bom"*), silhouette > interior hierarchy (`hier=true`) for Advanced Toon, real occluded local lights (`lights=true`), thin `1.00 px` dark outline.
  - **Catch for next pass:** `zoomThin` made the outline disappear on zoom-out — drop `zoomThin` and keep `1.00 px` constant in screen space.
  - **Next:** Phase 2 cost-benefit character modeling/texturing (low-detail scenery) vs `orbitals-test.jpg`, `hades-test.png`, `frieren-test.jpg` + physical `390 px` phone GPU timing.
- **Isolated Study #2 Phase 2 Eyeball Verdict (Lucas, 2026-11-29 — SIGNIFICANT UPGRADE, POLISH VS #3 DECISION OPEN):**
  - **Phone PASS (`390 px`):** `60 fps · p95 16.8 ms · 20 draws` (`preset=frieren actor=glb stage=s1 finish=true bands=2 outline=tinted line=0.90px world=55% tint=78% aa=true hier=true lights=true vfx=hades`) with GLBs (`<=13.4k` tris), `1024²` textures, and `12 fps` shadow-map throttling.
  - **Approved:** Palettes & lighting mood across all 3 presets (*Orbitals*, *Hades*, *Frieren*), anime head modeling (`Seed-san` + radial normal edit), constant `1.00 px` screen-space outline (`zoomThin` removed), clear upgrade over v2 primitives.
  - **Defects & learnings to carry forward:** (1) Z-fighting/flicker on layered outfit/backpack (`DoubleSide` + occluded faces under tunic) → strip occluded inner faces, `FrontSide` on closed meshes; (2) rigid weight-split left static heel in `Torso`, boxy boots, and A-pose arms → use real `SkinnedMesh` (`#ifdef USE_SKINNING`) + Mixamo/CC0 walk/idle rig; (3) abrupt hard cutoff on local light pools → smooth distance dispersion; (4) flat floors (*Orbitals*, *Hades*) need toggleable normal maps + *Hades*-style baked comic ink shadows in textures; (5) directional 2D grass texture (*Frieren*) flips upside-down on 8+1 rotation → isotropic ground + instanced grass (`nostra-grass`); (6) *Orbitals* hair reads spherical/glossy → drop hair spec and lift shadow brightness on bright gear.
