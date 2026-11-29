# NPR & Enriched-2D Techniques Matrix (2 Routes × Styles + Transversal)
> Session 4 reorg (2026-11-29, 1A+2A+3A): **easy content generation** (`0-UV` or automated bake) on PC & `390 px` phone (`<= 16.7 ms`), **1 active study at a time**.

## North Star & Acceptance Gate (Every Isolated Study)

Creating the 2nd hero, monster or biome must take minutes, never artist days. `#5 Stylized Realism` (*D.O.R.F.*, *Shadowglass*) is dropped; **Route B (2D→3D-feel)** is now a first-class lane alongside **Route A (3D→2D)**, and Pixel Art splits into sequential fronts **4A** (3D→Pixel) and **4B** (2D→3D-feel).

Every isolated study passes **4 gates** before re-integration: (1) Lucas eyeball bar vs canon refs on PC & `390 px`; (2) `<= 16.7 ms` p95 frame time on `390 px`; (3) all **8+1 views** legible (or explicit micro-scale legibility proof); (4) priced **2nd-asset cost** (minutes/steps for 2nd actor/biome).

## Route A — 3D → 2D (0-UV Realtime) & Route B — 2D → 3D-feel (2A Offline Bake Default)

| # | Route & Style (Canon Refs) | Mechanism | Lighting & Palette | 2nd-Asset Automation Path | Cadence & VFX | 390 px Risk & Guard |
|---|---|---|---|---|---|---|
| **1** | **R-A · Illustrative (LOCKED · PC PASS)** *Sable*, *Moebius*, *Feather-3D* | Pure `ShaderMaterial` NPR (zero PBR) + centered `1 px` solid black ink (`>1 px` via 2-pass `edgeMask→dilate`) + hard binary shadow | **2-band flat ramp (locked)** + palette-tinted shadow (Sable preferred; narrator preset per scene) | **0-UV:** modular primitives + narrator palette/ink/hatch presets = instant biome/actor | `12 fps` actors + `60 fps` VFX (VFX redo queued) | Real frame-to-frame `dt` telemetry; disable hatch `<650 px` or in heavy scenes; phone check pending |
| **2** | **R-A · Advanced Toon (NEXT · S5)** *Orbitals*, *Frieren*, *Hades*, *Guilty Gear* | Standalone zero-PBR `ShaderMaterial`: hard cel terminator (`fwidth`) + warm terminator rim + clean actor silhouette | 2-tone cel + warm terminator + cool plum shadow + rim | **0-UV:** JS spherical `aProxyNormal` per part (`0.72` head, `0.58` torso) | `12 fps + acting` + `60 fps` graphic VFX | Proxy normal prevents facet cracks `<70 px`; measure real `dt` |
| **3** | **R-A · Painterly (Queue)** *Brush Rush*, *Oil-Paint*, *Deep Paint*, *MIO* | Directional brushwork / bounded Kuwahara (`r<=0.85` mobile) + ink | Warm sunlit key vs cool plum/teal shadow | **0-UV:** object-space triplanar brush + 32° rotated world terrain | `12 fps + acting` + `60 fps` ribbon/ring VFX | Cap Kuwahara radius `<=0.85`; rotate XZ 32° off-grid |
| **4A** | **R-A · Pixel Art 3D (Queue)** *NOSTRA*, *t3ssel8r*, *Never's End*, *Diorama* | Discrete low-res FBO (`280/340/400p`) + texel-snapped ortho camera + Bayer + 1-tx ink | Quantized palette + crisp convex edge highlight | **0-UV:** primitive boxes/capsules render as crisp sprites in 8+1 views | `12 fps + acting` + pixel-snapped `60 fps` VFX | Scale FBO UP (`280→400p`) with zoom; keep texel-snap |
| **4B** | **R-B · Pixel Art 2D Enriched (Queue · after 4A)** *Pixel Lighter*, *Undershine*, *Land & Liege* | **2A default:** offline D4 bake emits 8+1 `albedo+normal+depth` sprites; pure 2D runtime light + shadows | Quantized sprite palette + local dynamic light pools on normal/depth | **2A:** automated geometry bake keeps 8+1 & cheap 2nd asset; **2B** micro-scale (`10–18 px`) tested only for 8-dir legibility | `12 fps` sprites + `60 fps` `patch.gg` code VFX | Measure 3-atlas memory (`albedo/normal/depth`) & per-frag light cost at `390 px` |
| **5** | **R-B · 2D Painted/Illustrated Relit (Queue)** *Sprite Fusion*, *Sea of Stars* | **2A default:** offline bake (or restyled 2D sheets) + normal/depth maps relit dynamically at runtime | Flat-lit painted albedo + real-time rim/torch/spell light | **2A:** geometry drives 8+1 views; never hand-paint 9 normal sheets (2C rejected) | `12 fps` sprites + `60 fps` ribbon/light VFX | Same 3-atlas memory & fill-rate guard on `390 px` |

## Transversal Layer (One-Liners — Applied On Demand, Never Parallel Studies)

- **Water (0-frame + reactive):** 2 sliding 128×128 Voronoi webs (`min(a,b)` caustics quantized to 2 levels + shore foam, *Valdrin* `Deb7phGMK-m`) + step wake/foam (`@thirteen_autumns` `DgQRwIzsqLe`) + planar inverted reflection (*NOSTRA* `Dfl5VeghaTb`).
- **Dynamic Normal Lighting:** point/spell/torch lights over `tNormal + tDepth` (*Pixel Art Lighter* / *Undershine*) shared by Route A FBOs and Route B sprite atlases.
- **60 fps Code VFX:** ink-rimmed shader ribbons (`lab-vfx.js`) for illustrative/toon/painterly; `patch.gg/pixel-effects` (`DgTtfWuB5-a`) whole-pixel snap + short ramp palette + pattern drop-out (no alpha fade) + 2nd-layer glow for pixel modes.
- **Environment Life:** 1-mesh instanced grass (`DfwMdQ6hGlh`), procedural winter/seasons (`DfrC6gNBZSa`), XZ trail buffer for sand/snow (`DfsWJh6t9ss`), proximity curtain cloth (`DgGKyX7M8c1`), foreground tree occlusion cutout (`DfczAjuIxIv`).
- **Tactical Wide-Zoom Scale Profile (*Land & Liege* `Df6eR-JALrt`):** continuous zoom-out camera scale shifting focus from individual hero anatomy to spatial battlefield readability (optional soft tilt-shift + cloud shadows); scale setting, not a separate art style.

## Instagram Teardowns (Sessions 3–4 — `video --level full`)

| Shortcode & Author | What Is Shown | Target Lane | Transferable Mechanism & 0-UV Cost |
|---|---|---|---|
| `Df6eR-JALrt` (`landandliege` · *Land & Liege*) | Iso pixel village → continuous zoom-out to farms (tilt-shift) & regional map (banners, cloud shadows), tiny villagers | **Transversal (Scale) + 4B** | **Tactical scale profile:** extreme zoom-out + tiny silhouettes shift focus to tactics; test 8-dir legibility at 10–18 px in 4B |
| `DgTtfWuB5-a` (`patch_gg` · *pixelfx*) | 232 OSS procedural pixel VFX in JS/canvas reviewed frame-by-frame | **Transversal (Pixel VFX)** | **Direct adopt (4A/4B):** whole-pixel snap + short palette + pattern drop-out (no alpha fade) + 2nd-layer glow |
| `Deb7phGMK-m` (`stalwartfox.games` · *Valdrin*) | 0-frame pixel water caustics + shoreline foam | **Transversal (Water)** | **Direct adopt:** 2 sliding 128×128 Voronoi webs (`min(a,b)` intersection) quantized to 2 brightness levels |
| `DfqzcWMw5bj` (`coder_army9` · *Brush Rush*) | Three.js snowboarder with brush-stroke terrain, rainbow ribbon & shock rings | **#3 Painterly (Queue)** | **Direct adopt:** surface brush shader + radial speed lines + concentric shock rings at 60 fps |
| `DfwMdQ6hGlh` (`runecraft_studios` · *NOSTRA*) | 1 mesh = 37,140 grass quads; vertex spring trail + pixel-row snap & foot cutout | **#4A Pixel 3D + Transv.** | **Direct adopt:** single instanced mesh seeded from ground green; flatten tufts in front of feet |
| `DfrC6gNBZSa` (`runecraft_studios` · *NOSTRA*) | Procedural winter (`NeoEngine_Seasons.js`): slope-thinned snow, prints, night blue shift | **#4A Pixel 3D / Transv.** | **High transfer:** 1 snow-depth scalar + slope mask converts biomes with zero new art |
| `Dfl5VeghaTb` (`runecraft_studios` · *NOSTRA*) | Pixel water mirrors trees/actors flipped at base line + integer-pixel wave offset | **#4A Pixel 3D / Transv.** | **High transfer:** inverted planar buffer masked by water bed + integer wave offset |
| `DgGKyX7M8c1` / `DfsWJh6t9ss` / `DfczAjuIxIv` (`thirteen_autumns`) | Proximity curtain cloth, indented XZ sand footprints, foreground tree occlusion window | **Transversal** | **Direct adopt:** proximity vertex displace, shared XZ trail buffer, hero dither/cutout behind trunks |
| `DfIuElQAQcN` (`indiegamejoe` · *Goldman*) | Hand-drawn 2D (*"up to a year/area"*) | **Visual bar only** | **Never copy process;** silhouette/spark target only |
