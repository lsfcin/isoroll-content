# References
> Tier-1 capture: one line per ref. Promote to `<name>.yaml` when a ref earns real study.

- [soundbox — Soundbox](https://lucassf.pages.dev/isoroll/soundbox) — [src: web:instagram.com reel DfBSFBwCikQ, gittrend.io; github:HamSanders/soundbox] Project advertises local audio generation and agent integration. Assessment: ../ROADMAP.md [soundbox].
- [spritefusion-normals — Sprite Fusion](https://lucassf.pages.dev/isoroll/sprite-normals) — [src: web:instagram.com reel Det3bCRPqpP, sprite.fusion; github:Hugo-Dz/spritefusion-sprite-normals] Candidate sprite-lighting tool; inferred normals are not verified geometry. Assessment: ../ROADMAP.md [spritefusion-normals].

## 3D-generation models
- [idol — Idol](https://lucassf.pages.dev/isoroll/idol) — [src: web:instagram.com reel DfOD1PGDhLt, aiwithbibek; github:speridlabs/idol-sdk] Single-image Gaussian-splat generation; inferred hidden surfaces remain unverified. Offline prop-view assessment: ../ROADMAP.md [idol].
- [Hunyuan3D 2.1](https://github.com/tencent-hunyuan/hunyuan3d-2.1) — image→3D generation
- [HunyuanWorld 1.0](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0) — scene/world generation
- [HY-World 2.0](https://github.com/Tencent-Hunyuan/HY-World-2.0/tree/main) — world generation, v2
- [Scenario 3D OS](https://github.com/scenario-labs/skills) — [src: web:instagram.com via Partnerinai, botsgone.wild] Demo advertises 3D generation, rigging and expert tools; generation needs a Scenario account. [Additional capture](https://www.instagram.com/reel/DfsjQP3SWbi/). Assessment: [ROADMAP](../ROADMAP.md) [scenario-3d-os]; texpace stress test: ../../spacemantics/ROADMAP.md [scenario-texpace].
- [ludo-directional — Ludo Directional Sprites](https://ludo.ai/docs/directional-sprites) — [src: web:ludo.ai; instagram.com/ludo.ai] One 3D model supplies directional animation sheets; the [reel](https://www.instagram.com/reel/Dfr7j4KKtXJ/) claims six moves × eight directions. Rights, export and method assessment: [ROADMAP](../ROADMAP.md) [ludo-directional].

## Visual inspiration
- [bodam.sketch — 3D flower shop sketch (Feather 3D)](https://www.instagram.com/reel/DZNl9VJz7XO/) — target visual level/type for isoroll content
- [Caio Figueiredo — "Suburb Buildings" lowpoly](https://www.instagram.com/p/CZRzKTKKAOA/) — Blender geometry-nodes style ref for isoroll content
- [Miaugic TCG — transparent modular cards](https://www.instagram.com/reel/Daks3P5xQf-/) — layering power (character + items composition); consider for texpace/spacemantics
- [Craft RPGs](https://www.craftrpgs.com/) — plataforma SaaS de RPG com IA (sucessor do fables.gg), battle maps 2D em grade e diálogos VN; proprietário (sem repo no GitHub), não substitui nossa pipeline isométrica de assets — assessment task tracked in ROADMAP.md

## Prompt/skill packs for the NB lane
- [Banana Pro Director + Cinema World Builder](https://www.instagram.com/reel/Dax-38bjV8R/) — two Claude skills by "Joey" (named only, unlinked): char sheets/layouts tuned for NB + video prompts (video half unused).

## Technique — tiles & lighting
- [vertex-paint — per-instance material blending](https://www.instagram.com/reel/DgInYB7xLL9/) — [src: web:instagram.com] Mortar, efflorescence & grime masks in vertex colours; assess in [ROADMAP](../ROADMAP.md) [vertex-paint].
- [Pixel Art Lighter](https://www.moonfell-rpg.com/pixel-lighter) — [src: web:moonfell-rpg.com; instagram.com/moonfell_rpg] Editable normal/light masks + preview ([reel](https://www.instagram.com/reel/Dfa3hBGvH9q/)); compare in [ROADMAP](../ROADMAP.md) [spritefusion-normals].
- [Beno Raistrick — seamlessly tileable painted textures](https://www.instagram.com/reel/Daz5qSRMvV-/) — seamless hand-painted textures (Krita/Blender/Unreal) for P5 kit-paint.
- [normal maps on 2D sprites](https://www.instagram.com/reel/DZLABeVx3qk/) — flat 2D sprite + normal map = dynamic lighting/shadows without 3D; core lead for Route B (2D→3D-feel).

## Technique — Wang / corner tiles (researched 2026-07-30; assessment in ROADMAP § Research finding)
- [Cohen, Shade, Hiller, Deussen — Wang Tiles](https://graphics.uni-konstanz.de/publikationen/Cohen2003WangTilesImage/index.html) (SIGGRAPH 2003) — edge-coloured O(1) non-periodic tiling.
- [Lagae & Dutré — Colored Edges vs Colored Corners](https://graphics.cs.kuleuven.be/publications/LD06AWTCECC/LD06AWTCECC_paper.pdf) (TOG 2006) — corner tiles (dual-grid) constrain diagonals and halve texture memory.
- [Derouet-Jourdan, Salvati, Jonchier — Brick Wang Tiles](https://ar5iv.labs.arxiv.org/html/1706.03950) (CGF 2019; [earlier](https://ar5iv.labs.arxiv.org/html/1603.04292)) — procedural stone/brick walls with no-cross / max-line constraints.
- [Lagae & Dutré — Procedural Noise Tiling](https://dl.acm.org/doi/10.1145/3233306) (2018) — Wang noise tiling for procedural bakes.
- [BorisTheBrave / cr31 — Wang, blob & iso-3D](https://www.boristhebrave.com/permanent/24/06/cr31/stagecast/wang/intro.html) — practical game-dev isometric 2-corner + blob-47; [Constraint-Based Tile Generators](https://www.boristhebrave.com/2021/10/31/constraint-based-tile-generators/).
- Code refs: [nothings/stb `stb_herringbone_wang_tile.h`](https://github.com/nothings/stb/blob/master/stb_herringbone_wang_tile.h), [Wangscape](https://github.com/Wangscape/Wangscape), [IJDykeman/wangTiles](https://github.com/IJDykeman/wangTiles).

## Tools — tileset generation
- [PixelLab — Create Tileset](https://www.pixellab.ai/docs/tools/create-tileset) (Lucas 2026-07-30) — exports Wang/dual-grid-15/3×3; structure ref for painter/arm A′ ([tutorial](https://www.youtube.com/watch?v=q9z2Vhpz-Z8); [iso tile](https://www.pixellab.ai/docs/tools/create-isometric-tile)). Generated rotations break geometry rule.
- [Sprite Sheet Creator](https://github.com/blendi-remade/sprite-sheet-creator) ([post](https://www.instagram.com/reel/DbUJiTmiIRA/), Lucas 2026-07-31) — [src: web:instagram.com] OSS prompt→2D pixel sprite sheets (iso RPG mode); sheet layout/state vocab ref only, generated rotations fail geometry rule.

## Tools — video, not sprites
- [CapCut, one recording into many cuts](https://www.instagram.com/reel/Ddboo3axo9t/) — [src: web:instagram.com] video editor only (devlog/promo/capture), never sprite pipeline; tracked in `brain/goals/rpg-isoroll.md` [capcut-um-take] and ROADMAP Backlog.

## Process — level/scene creation
- [diorama — procedural Three.js scenes](https://github.com/sloemo01/diorama) — [src: github:sloemo01/diorama; instagram.com] Palette, dither, ink, joint animation and per-entity frame checks; [reel](https://www.instagram.com/reel/DfEdYDOiIoq/). Offline assessment: [ROADMAP](../ROADMAP.md) [diorama]; runtime comparison: ../../isoroll-module/ROADMAP.md [isoroll-2].
- [Beakman Studios — level-creation process (Barrow and Blade)](https://www.instagram.com/reel/DXpDJCACt2V/) — how an indie roguelike settled its level-creation workflow; Lucas: "útil pro isoroll content" (INBOX 2026-07-23). Assessment task tracked in ROADMAP Backlog — extract anything transferable to the kit-assembly / scene-stitching pipeline.

- [Drift](https://www.instagram.com/reel/DeI3Zulji05/?utm_source=ig_web_copy_link) — [src: web:instagram.com, gittrend.io] desktop video-editor demonstration; author's claims to test. Assessment in code/isoroll-content/ROADMAP.md; full extraction in outputs/virada/inbox-2026-10-06-links.json.

- [Animater — Lunatic Dice](https://www.youtube.com/watch?v=miVmM-EMRm8) — [src: web:youtube.com] Text, captions and speech describe animated Foundry effects; visual extraction waived by Lucas. Check projection, elevation, occlusion and assets. Assessment: ../ROADMAP.md [animater].

- [Universal Modder — gittrend.io](https://www.instagram.com/reel/DeJdwzZiDQA/?utm_source=ig_web_copy_link) — [src: web:instagram.com] Demonstration names rehan-remade/universal-modder: discovery, asset production, live-game verification and reusable field notes; compare with our workflow before adoption. Assessment: ../ROADMAP.md [modder-patterns].

- [Object brush — Canvas of Kings / Might of Merchants](https://www.instagram.com/reel/DeHQ3vrKB26/?utm_source=ig_web_copy_link&stkn=NTc4MTIwNjQ2YQ==) — [src: web:instagram.com] Demonstration shows density, erase, auto-height, collision and grid controls; compare the experience with our frozen painter grammar. Assessment: ../ROADMAP.md [object-brush].

- [UniMate — theartificialintelligens](https://www.instagram.com/p/DeGM6u4AZ9r/?utm_source=ig_web_copy_link) — [src: web:instagram.com] Seven slides present “One Unified Model to Animate Diverse Skeletons”; availability, license, rig inputs and performance unverified; source notes difficult contact/foot grounding. Assessment: ../ROADMAP.md [unimate].

- [V] [Motion, anime.js and web UI candidates](https://motion.dev/) — [src: web:instagram.com] Browser animation; Bklit/Kokonut identities inferred, not sprite geometry; [capture](https://www.instagram.com/reel/DfGjKw7uAl7/); assessment: ../ROADMAP.md [web-motion].
- [C] [Hype-versus-reality carousel and official tool checks](https://help.blotato.com/start-with-an-ai-agent/llm/automations.md) — [src: web:instagram.com] Creator opinions; bars are estimates, not printed scores or benchmarks; [capture](https://www.instagram.com/p/DeZjFVZALGO/); assessment: ../ROADMAP.md [rated-tools].
- [C] [Anatomy isometric animation](https://github.com/wheresryan22/anatomy) — [src: web:instagram.com] Browser isometric animation; checker still owns geometric truth; [capture](https://www.instagram.com/reel/Del82x1DVA1/); assessment: ../ROADMAP.md [anatomy].
- [C] [Workload-specific GPU throughput](https://github.com/Zagitta/GPU-UNLOCK) — [src: web:instagram.com] Workload-specific matrix result; no universal or RTX3050 speedup established; [capture](https://www.instagram.com/reel/DfAy1NHseqU/); assessment: ../ROADMAP.md [gpu-unlock].
- [V] [AFK Journey environmental animation](https://www.instagram.com/p/DeTHW7JAVjj/) — [src: web:instagram.com] Environmental animation inspiration; sampled frames do not verify loops; assessment: ../ROADMAP.md [isoroll-environment-life].
- [PixelFX / pixel-effects](https://github.com/patch-gg/pixelfx) — [src: web:instagram.com `DfW9S0wjlTI` + `DgTtfWuB5-a` (`video --level full`), `patch.gg/patch/pixel-effects`] 232 OSS procedural pixel VFX in JS/canvas: whole-pixel snap, short palette, pattern drop-out (no alpha fade), 2nd-layer glow; [ROADMAP](../ROADMAP.md) [pixelfx-sheets].
- [NVIDIA MotionBricks](https://github.com/NVIDIA/MotionBricks) — [src: web:instagram.com post DfQfOlqjPXD via theaifield] open-source real-time 3D character animation framework; assess transferability for character rigging and animation preview — assessment in ../ROADMAP.md [nvidia-motionbricks].
- [Qwen-Image-2.1-Turbo-GGUF](https://huggingface.co/AtomicChat/Qwen-Image-2.1-Turbo-Uncensored-GGUF) — [src: web:instagram.com reel Debla6vTCkU via nedz_reclassified] text encoder quantizado GGUF (3.3-8.7GB) para geração rápida em GPU local; requer pipeline Turbo e validação de nós ComfyUI — assessment em ../ROADMAP.md [qwen-turbo-comfy].
- [T3-Video](https://lucassf.pages.dev/wos/t3-video) — Instagram/simplifyinai: native 4K research; paper speedups do not establish local hardware feasibility; [post](https://lucassf.pages.dev/wos/t3-video-post); task: ../ROADMAP.md [t3-video].
- [Undershine lighting](https://lucassf.pages.dev/isoroll/undershine-light-post) — Second per-pixel map (wall, depth) so a fire lights each wall. [spritefusion-normals].
- [Brush-shader snowboard (Brush Rush · Coder Army)](https://lucassf.pages.dev/isoroll/brush-snowboard-post) — [reel `DfqzcWMw5bj`](https://www.instagram.com/reel/DfqzcWMw5bj/), Fable 5.2 / Three.js painterly brush shader + concentric rings + speed lines; **vencedor #3 Painterly** (Sessão 4).
- **Andry Dédouze (`@dedouze`)** ([IG post `DgVYd36iAv0`](https://www.instagram.com/p/DgVYd36iAv0/)) — extraído `video --level full` (2026-11-29): Blender 5.2/5.3 + Grease Pencil, cena 3D ensolarada que lê como pintura 2D de qualquer ângulo (sombras azul-frias, luz quente, *highlights* brancos pontuais); referência visual `#3 Painterly` (extrair divisão quente/frio e *highlights* via shader/cartões procedurais, sem pintura manual objeto a objeto).
- [Low-poly as pixel art](https://lucassf.pages.dev/isoroll/lowpoly-pixel-post) — 32x32 textures, 360 px render, upscaled. [style-tests].
- **thirteen_autumns** ([IG](https://www.instagram.com/thirteen_autumns/), [YouTube](https://www.youtube.com/@thirteen_autumns)) — referência-âncora transversal (fantasia sombria reativa): água reativa ao passo ([`DgQRwIzsqLe`](https://www.instagram.com/p/DgQRwIzsqLe/)), cortina reativa ([`DgGKyX7M8c1`](https://www.instagram.com/p/DgGKyX7M8c1/)), areia afundando sob os pés ([`DfsWJh6t9ss`](https://www.instagram.com/p/DfsWJh6t9ss/)) e árvores massivas com luz filtrada & oclusão ([`DfczAjuIxIv`](https://www.instagram.com/p/DfczAjuIxIv/)).
- **Runecraft Studios / NOSTRA** ([site](https://runecraftstudios.com), [IG](https://www.instagram.com/runecraft_studios/), [YouTube](https://www.youtube.com/@RunecraftStudios)) — Gökhan Cirag (*NeoMiles*), RPG dark-fantasy em NeoEngine: grama instanciada 37.140 quads em vertex+pixel shader ([`DfwMdQ6hGlh`](https://www.instagram.com/p/DfwMdQ6hGlh/), `nostra-grass`), inverno/neve ([`DfrC6gNBZSa`](https://www.instagram.com/p/DfrC6gNBZSa/)) e simulação de reflexão na água ([`Dfl5VeghaTb`](https://www.instagram.com/p/Dfl5VeghaTb/)).
- **Valdrin / Stalwart Fox** ([IG reel `Deb7phGMK-m`](https://www.instagram.com/reel/Deb7phGMK-m/)) — extraído `video --level full` (2026-11-29): água pixel art com 0 quadros usando 2 teias Voronoi 128×128 (14 pontos) deslizando em direções opostas (`min(a,b)` para cáusticas), quantizada em 2 níveis + espuma na costa (Camada Transversal).
- **Land & Liege** ([IG reel `Df6eR-JALrt`](https://www.instagram.com/reel/Df6eR-JALrt/), `@landandliege`) — extraído `video --level full` (2026-11-29): pixel art isométrico medieval com zoom-out contínuo extremo (aldeia → fazendas com *tilt-shift* → mapa regional com pergaminhos, brasões e sombras de nuvens) e personagens micro-escala; âncora do **Perfil Zoom Tático Amplo** (Transversal) e teste de legibilidade 2D (`4B`).
- **noio / Garbage Country** ([IG reel `Df-3g5HlTBc`](https://www.instagram.com/reel/Df-3g5HlTBc/), Thomas) — extraído `video --level full` (2026-11-29): low-poly 3D pixelado/pixel-texturizado com nuvens de poeira por *dithering* atrás do movimento, acúmulo progressivo de lama/sujeira e limpeza ao entrar na água (`#4A Pixel Art 3D` + Transversal partículas/estado de superfície).
- **Anton Mamonenko (`@mamon.xx`)** ([IG reel `Dfkim-zvyVB`](https://www.instagram.com/reel/Dfkim-zvyVB/)) — extraído `video --level full` (2026-11-29): cena 3D estilizada em ângulo alto/isométrico (Godot) com nuvens de poeira, rastros persistentes na areia, spray/espuma na água rasa da costa, tufos de grama e pássaros com sombra projetada (barra "wow" da **Camada Transversal — Vida de Ambiente**).

## 3D→2D & 2D-Lit-Like-3D Art Direction Canon (2026-11-28)

### #1 Illustrative & #2 Advanced Toon (Session 3 active)
- [Orbitals (2026)](https://www.youtube.com/watch?v=q2RU7o2S9Aw) — [site](https://www.orbitalsgame.com/); retro sci-fi anime 3D→2D; #2 Toon Avançado benchmark.
- [Serie from Frieren (80.lv)](https://80.lv/articles/stylized-take-on-serie-from-frieren-that-feels-purely-2d) — 3D→pure 2D anime/Disney breakdown; #2 Toon Avançado.
- [Wild Blue Skies (Make Visual)](https://makevisual.com/project/wild-blue-skies-ft) — stylized 3D→2D visual benchmark.
- **Hades (Supergiant Games)** — [Art of Hades](https://www.gamedeveloper.com/art/art-of-hades); reclassificado por Lucas em 2026-11-29 como alvo visual de **#2 Toon Avançado** (retrato 2D na UI + tabuleiro cel/iluminação achatada + VFX gráficos).
- Lucas IG batch (extracted 2026-11-28 via `video --level full`): [DgP86gjAZ5v](https://www.instagram.com/p/DgP86gjAZ5v/) (2D palette/silhouette treehouses — inspiração de paleta) · [DfggZZiTSL3](https://www.instagram.com/p/DfggZZiTSL3/) (*STILL*: iso 3D winter shadows & night pools) · [Dc6xKl3Ph2S](https://www.instagram.com/p/Dc6xKl3Ph2S/) (*Dim Rath*: pixel RPG golden crescent slash + white flash) · [DfIuElQAQcN](https://www.instagram.com/p/DfIuElQAQcN/) (*Eternal Life of Goldman*: barra visual apenas, 1 ano/área inviável) · [DecdQ9ltnjf](https://www.instagram.com/p/DecdQ9ltnjf/) (5 passos de impacto em cápsulas 3D: flash/SFX/sparks/knockback/hitstop).
- Lucas toon batch 2026-12-01 (ROADMAP [studies-npr-refs]):
  [lcV3Dt](https://www.shadertoy.com/view/lcV3Dt) (flat 2-colour turning girl, clearly anime) ·
  [M3yBDW](https://www.shadertoy.com/view/M3yBDW) (wind-up chicken toy, very *Orbitals*: shadow with a highlight at its far edge, thicker outline only in the right places) ·
  [4fjSDy](https://www.shadertoy.com/view/4fjSDy) (very anime, ~2 fps: take only cheap parts) ·
  [dlSSDd](https://www.shadertoy.com/view/dlSSDd) (cute tower in a field, sky, clouds; pretty, slow) ·
  [M32XWd](https://www.shadertoy.com/view/M32XWd) (anime head shape in anime style) ·
  [MscSzf](https://www.shadertoy.com/view/MscSzf) (irregular outline, maybe too much; good shading, fast, *Orbitals*-like) ·
  [4slSWf](https://www.shadertoy.com/view/4slSWf) (turning *Futurama*-like character; modelling or lighting?) ·
  [MsB3W1](https://www.shadertoy.com/view/MsB3W1) (raymarched edge detection, very clean edges) ·
  [toon-rp](https://github.com/Delt06/toon-rp) (*Orbitals*-like, has soft shadows) ·
  [StarRailNPRShader](https://github.com/stalomeow/StarRailNPRShader), [ToonShadingCollection](https://github.com/TechMiZ/ToonShadingCollection/tree/main), [Blender-StellarToon](https://github.com/festivities/Blender-StellarToon) (advanced anime) ·
  [unity-isometric-pixel-pipeline](https://github.com/bababuyyy/unity-isometric-pixel-pipeline) (pixel-art leaning; grass and passing clouds) ·
  [mnmxmx/toon-shading](https://github.com/mnmxmx/toon-shading) (very *Orbitals*).

### Painterly & Illustrative 3D→2D
- [Blender Deep Paint (Gaku Tada)](https://gakutada.com/dp-en/) — [children's book case](https://www.creativebloq.com/art/animation/this-blender-deep-paint-artist-makes-3d-look-like-a-childrens-book-brought-to-life); Grease Pencil + custom brush layers (adapt to 0-UV shader in runtime).
- [MIO: Memories in Orbit](https://www.creativebloq.com/3d/video-game-design/mio-memories-in-orbits-stunning-hand-drawn-art-direction-explained-by-its-creators) — [video](https://www.youtube.com/watch?v=38tZ9yeyoz0); 3D *bande dessinée* linework + painterly palette.
- [Singularity (Blender Studio)](https://studio.blender.org/projects/singularity/) — pictorial 3D brushwork experimentation.
- **Danse Macabre** — painterly oil-on-canvas 3D/ComfyUI reference (offline texture/concept lane, not real-time WebGL).
- [Sable](https://www.creativereview.co.uk/meet-sable-a-game-for-people-that-dont-like-video-games/) — [video](https://www.youtube.com/watch?v=a0evJUp7-aw); illustrative ligne-claire flagship (#1): depth+normal outlines, thresholded flat color, Shedworks "Imperfection".

### 3D Pixel Art & Neural Stylization
- [Never's End (Hypersect)](https://www.neversendgame.com/) — [GDC talk](https://gdcvault.com/play/1035701/How-We-Draw-a-3D) (*How We Draw a 3D Sprite World*, full 3D models rendered as pixel sprites). (*Project Shadowglass* discarded 2026-11-29.)
- Neural 3D stylization (killed 2026-11-28, `design/npr-techniques-matrix.md`): [AnyStyle 3DGS](https://anystyle3dgs.github.io/) · [StyleGaussian](https://kunhao-liu.github.io/StyleGaussian/) · [Diffutoon-2 (`arXiv:2611.30945`)](https://ecnu-cilab.github.io/DiffutoonProjectPage/) · [Disney Multi-Layer 3DGS](https://studios.disneyresearch.com/).

### Transversal: 2D Normal-Map Lighting (`[spritefusion-normals]`)
- **Pixel Art Lighter** & **Undershine** (dynamic point lights on normal/depth buffers across styles); *Sea of Stars* / *Hollow Knight* (2D atmospheric/light integration). (*D.O.R.F.* discarded 2026-11-29.)
