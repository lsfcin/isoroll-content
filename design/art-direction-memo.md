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
  - Each style governs **shaders, lighting, materials, and animation cadence/feel** (not post-process alone). Pending Session 1 eyeball gate: Lab v2 A/B test (`../../outputs/isoroll-travessia/dist/lab.html`) + 5-axis Taste Interview; Session 2 reverses HOW each reference works (`design/npr-techniques-matrix.md`) before prototyping themes in Session 3.
