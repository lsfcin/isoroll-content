"""Generate 1024x1024 RGBA character atlases from Seed-san UVs + reference palettes."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance
import numpy as np

HERE = Path(__file__).resolve().parent
# raw_bases/ is local-only (gitignored): see studies/CONTEXT.md.
INSPECT = HERE / 'raw_bases' / 'seed_inspect'
OUT = HERE.parent / 'study-toon-assets' / 'textures'
OUT.mkdir(parents=True, exist_ok=True)


def tint_image(im: Image.Image, target_rgb: tuple[int, int, int], preserve_luma: float = 0.45) -> Image.Image:
    arr = np.asarray(im.convert('RGBA'), dtype=np.float32) / 255.0
    rgb = arr[..., :3]
    luma = (0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2])[..., None]
    tr, tg, tb = [c / 255.0 for c in target_rgb]
    target = np.stack([np.full_like(luma[..., 0], tr), np.full_like(luma[..., 0], tg), np.full_like(luma[..., 0], tb)], axis=-1)
    shaded = target * (1.0 - preserve_luma + preserve_luma * np.clip(luma * 1.15, 0.25, 1.15))
    arr[..., :3] = np.clip(shaded, 0.0, 1.0) * 255.0
    return Image.fromarray(arr.astype(np.uint8), 'RGBA')


def paint_body(skin_rgb, leg_rgb, shoe_rgb, hand_rgb=None):
    im = Image.open(INSPECT / 'body.png').convert('RGBA').resize((512, 512), Image.Resampling.LANCZOS)
    arr = np.asarray(im, dtype=np.float32)
    base_skin = np.array([244.0, 224.0, 204.0])
    scale = np.array(skin_rgb, dtype=np.float32) / base_skin
    rgb = np.clip(arr[..., :3] * scale, 0, 255)
    # Remove Seed-san's cyan glove fingers & dark cyber-glove areas in top-right (x>285, y<145)
    yy, xx = np.mgrid[0:512, 0:512]
    is_glove = (xx > 280) & (yy < 150) & ((arr[..., 2] > arr[..., 0] + 25) | (arr[..., :3].mean(axis=-1) < 95.0))
    hr = np.array(hand_rgb or skin_rgb, dtype=np.float32)
    for ch in range(3):
        rgb[..., ch] = np.where(is_glove, hr[ch], rgb[..., ch])
    # Dark boot/sole accent
    dark_mask = (arr[..., :3].mean(axis=-1) < 95.0) & ~is_glove
    for ch in range(3):
        rgb[..., ch] = np.where(dark_mask, shoe_rgb[ch], rgb[..., ch])
    arr[..., :3] = rgb
    out = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    d = ImageDraw.Draw(out)
    # Sock/leg-wrap region at right-middle
    d.rectangle([375, 242, 512, 378], fill=leg_rgb + (255,))
    return out


def paint_eyes(iris_top, iris_bot, iris_r_top=None, iris_r_bot=None, brow_rgb=(32, 26, 44)):
    im = Image.open(INSPECT / 'faceparts.png').convert('RGBA').resize((512, 512), Image.Resampling.LANCZOS)
    arr = np.asarray(im, dtype=np.float32)
    a = arr[..., 3]
    r, g, b = arr[..., 0], arr[..., 1], arr[..., 2]
    yy, xx = np.mgrid[0:512, 0:512]
    # Restrict iris tinting strictly to upper eye zone (yy < 345) so mouth stays warm coral
    is_iris = (yy < 345) & (a > 80) & ((r + g * 0.8) > 130) & ~((r > 230) & (g > 230) & (b > 225))
    t = np.clip((yy - 110.0) / 210.0, 0.0, 1.0)
    left = xx < 256
    for mask, top_c, bot_c in [
        (is_iris & left, iris_top, iris_bot),
        (is_iris & (~left), iris_r_top or iris_top, iris_r_bot or iris_bot),
    ]:
        for ch in range(3):
            grad = top_c[ch] * (1.0 - t) + bot_c[ch] * t
            arr[..., ch] = np.where(mask, grad, arr[..., ch])
    is_dark = (yy < 345) & (a > 120) & (r < 75) & (g < 60) & (b < 55)
    for ch in range(3):
        arr[..., ch] = np.where(is_dark, brow_rgb[ch], arr[..., ch])
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), 'RGBA')


def paint_hair(top_rgb, bot_rgb, streak_rgb):
    im = Image.new('RGBA', (512, 512), top_rgb + (255,))
    arr = np.asarray(im, dtype=np.float32)
    yy, xx = np.mgrid[0:512, 0:512]
    t = np.clip(yy / 511.0, 0.0, 1.0)
    for ch in range(3):
        arr[..., ch] = top_rgb[ch] * (1.0 - t * 0.85) + bot_rgb[ch] * (t * 0.85)
    # Stylized anime horizontal halo highlight band around y=160..210
    halo = np.exp(-((yy - 178.0) / 26.0) ** 2) * (0.45 + 0.55 * np.sin(xx * 0.14) ** 2)
    for ch in range(3):
        arr[..., ch] = np.clip(arr[..., ch] * (1.0 - halo * 0.45) + streak_rgb[ch] * (halo * 0.45), 0, 255)
    out = Image.fromarray(arr.astype(np.uint8), 'RGBA')
    d = ImageDraw.Draw(out)
    for sx in range(8, 512, 22):
        d.line([(sx, 0), (sx, 511)], fill=bot_rgb + (255,), width=1)
    return out


def paint_wear(top_rgb, pants_rgb, trim_rgb, boot_rgb, gear_a, gear_b, ink_rgb=(24, 20, 36), belt_rgb=(50, 42, 58)):
    base = Image.open(INSPECT / 'wear.png').convert('RGBA').resize((512, 512), Image.Resampling.LANCZOS)
    arr = np.asarray(base, dtype=np.float32)
    luma = (0.299 * arr[..., 0] + 0.587 * arr[..., 1] + 0.114 * arr[..., 2]) / 255.0
    yy, xx = np.mgrid[0:512, 0:512]
    out_rgb = np.zeros_like(arr[..., :3])

    # Top tunic region: x < 335, y < 235
    is_top = (xx < 335) & (yy < 235)
    # Pants region: x < 335, 235 <= y < 460
    is_pants = (xx < 335) & (yy >= 235) & (yy < 460)
    # Belt region: y >= 460
    is_belt = (yy >= 460)

    for ch in range(3):
        c_top = top_rgb[ch] * np.clip(0.62 + 0.45 * luma, 0.45, 1.05)
        c_pan = pants_rgb[ch] * np.clip(0.58 + 0.48 * luma, 0.40, 1.05)
        c_blt = belt_rgb[ch] * np.clip(0.65 + 0.45 * luma, 0.45, 1.05)
        c_gr = gear_a[ch] * np.clip(0.75 + 0.30 * luma, 0.65, 1.05)
        out_rgb[..., ch] = np.where(is_top, c_top, np.where(is_pants, c_pan, np.where(is_belt, c_blt, c_gr)))

    out = Image.fromarray(np.clip(out_rgb, 0, 255).astype(np.uint8)).convert('RGBA')
    d = ImageDraw.Draw(out)
    # Trim band around top collar / hem & belt buckle
    d.rectangle([0, 0, 330, 24], fill=trim_rgb + (255,))
    # Paint out Seed-san's chest hex logo (mapped near top-left x:0..80, y:0..55 in 512x512) for fantasy characters
    if belt_rgb != (176, 62, 74):
        d.rectangle([0, 0, 80, 55], fill=top_rgb + (255,))
        d.rectangle([160, 35, 255, 125], fill=top_rgb + (255,))
    d.rectangle([0, 130, 330, 146], fill=belt_rgb + (255,))
    d.rectangle([140, 126, 174, 150], fill=trim_rgb + (255,), outline=ink_rgb + (255,), width=2)
    # Clean hem trim at bottom of tunic
    d.line([(6, 224), (326, 224)], fill=trim_rgb + (255,), width=4)
    d.line([(6, 228), (326, 228)], fill=ink_rgb + (255,), width=2)
    # Custom sub-swatches on right side of Q4 (u in 0.72..1.0 of Q4 -> x: 368..512) for Blender modular parts!
    # Top-right Q4 (x: 368..512, y: 0..170): gear primary (yellow pack / white mantle / crimson chiton)
    d.rectangle([368, 0, 512, 170], fill=gear_a + (255,))
    for gy in range(24, 170, 42):
        d.line([(368, gy), (512, gy)], fill=ink_rgb + (255,), width=3)
    # Mid-right Q4 (x: 368..512, y: 170..340): gear secondary / cape accent / gold trim
    d.rectangle([368, 170, 512, 340], fill=gear_b + (255,))
    d.rectangle([374, 176, 506, 334], outline=trim_rgb + (255,), width=6)
    d.rectangle([368, 170, 512, 340], outline=ink_rgb + (255,), width=3)
    # Bottom-right Q4 (x: 368..512, y: 340..512): trim gold / metal / boots
    d.rectangle([368, 340, 512, 426], fill=trim_rgb + (255,))
    d.rectangle([368, 426, 512, 512], fill=boot_rgb + (255,))
    d.line([(368, 426), (512, 426)], fill=ink_rgb + (255,), width=3)
    return out


def assemble_atlas(name, q1, q2, q3, q4):
    atlas = Image.new('RGBA', (1024, 1024), (255, 255, 255, 255))
    atlas.paste(q1, (0, 0))      # top-left  (Blender u:0..0.5, v:0.5..1.0)
    atlas.paste(q2, (512, 0))    # top-right (Blender u:0.5..1.0, v:0.5..1.0)
    atlas.paste(q3, (0, 512))    # bot-left  (Blender u:0..0.5, v:0..0.5)
    atlas.paste(q4, (512, 512))  # bot-right (Blender u:0.5..1.0, v:0..0.5)
    path = OUT / f'{name}.png'
    atlas.save(path)
    print('Saved atlas:', path)


# 1. Orbitals (cyan bun hair, warm peach skin, cream top, dark slate pants, bright yellow-ochre + teal backpack)
assemble_atlas(
    'char-orbitals',
    paint_body((248, 214, 190), (42, 48, 76), (72, 48, 44), hand_rgb=(54, 60, 88)),
    paint_eyes((36, 128, 198), (112, 216, 246), brow_rgb=(28, 34, 58)),
    paint_hair((88, 206, 245), (38, 128, 178), (195, 246, 255)),
    paint_wear(
        top_rgb=(245, 234, 214),
        pants_rgb=(40, 48, 76),
        trim_rgb=(242, 184, 58),
        boot_rgb=(98, 62, 52),
        gear_a=(242, 188, 52),
        gear_b=(44, 120, 122),
        ink_rgb=(25, 20, 43),
        belt_rgb=(176, 62, 74),
    ),
)

# 2. Frieren (silver-lavender twin-tails, pale porcelain skin, teal-emerald eyes, white+gold mage mantle)
assemble_atlas(
    'char-frieren',
    paint_body((252, 234, 224), (36, 32, 48), (56, 40, 44), hand_rgb=(250, 230, 218)),
    paint_eyes((36, 128, 124), (114, 210, 182), brow_rgb=(110, 114, 146)),
    paint_hair((214, 220, 240), (146, 154, 188), (246, 248, 255)),
    paint_wear(
        top_rgb=(246, 240, 226),
        pants_rgb=(36, 32, 48),
        trim_rgb=(212, 166, 72),
        boot_rgb=(64, 44, 46),
        gear_a=(246, 240, 226),
        gear_b=(238, 230, 212),
        ink_rgb=(45, 36, 56),
        belt_rgb=(188, 56, 60),
    ),
)

# 3. Hades (pale heroic contrast skin, heterochromatic red/green eyes, raven hair, vivid crimson chiton + gold armor)
assemble_atlas(
    'char-hades',
    paint_body((244, 216, 204), (236, 206, 194), (34, 24, 38), hand_rgb=(238, 208, 194)),
    paint_eyes((198, 42, 46), (255, 118, 64), (48, 176, 102), (142, 248, 156), brow_rgb=(18, 14, 24)),
    paint_hair((32, 26, 42), (12, 8, 18), (156, 52, 76)),
    paint_wear(
        top_rgb=(208, 36, 48),
        pants_rgb=(236, 206, 194),
        trim_rgb=(242, 188, 64),
        boot_rgb=(32, 22, 36),
        gear_a=(208, 36, 48),
        gear_b=(156, 24, 38),
        ink_rgb=(9, 6, 15),
        belt_rgb=(242, 188, 64),
    ),
)

# 4. Sentinel (2nd asset stylized runic armor texture)
sent = Image.new('RGBA', (1024, 1024), (62, 74, 108, 255))
sd = ImageDraw.Draw(sent)
# Primary slate armor (left half) with gold trim + ink panel borders
sd.rectangle([0, 0, 512, 512], fill=(64, 78, 114, 255), outline=(20, 16, 32, 255), width=8)
sd.rectangle([28, 28, 484, 484], outline=(242, 188, 64, 255), width=10)
sd.rectangle([60, 60, 452, 452], outline=(20, 16, 32, 255), width=4)
# Secondary crimson mantle/pauldron (bottom-left)
sd.rectangle([0, 512, 512, 1024], fill=(196, 48, 72, 255), outline=(20, 16, 32, 255), width=8)
sd.rectangle([28, 540, 484, 996], outline=(242, 188, 64, 255), width=10)
# Gold crest & horns (top-right)
sd.rectangle([512, 0, 1024, 512], fill=(242, 192, 74, 255), outline=(20, 16, 32, 255), width=8)
# Glowing cyan-mint core/visor (bottom-right)
sd.rectangle([512, 512, 1024, 1024], fill=(116, 255, 212, 255))
sent.save(OUT / 'char-sentinel.png')
print('Saved atlas:', OUT / 'char-sentinel.png')
