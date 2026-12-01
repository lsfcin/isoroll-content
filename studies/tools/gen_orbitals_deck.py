import os
from PIL import Image, ImageDraw
import random

W = 1024
img = Image.new('RGB', (W, W), (126, 134, 156))
d = ImageDraw.Draw(img)
rng = random.Random(42)

rows, cols = 4, 2
pw, ph = W // cols, W // rows
shades = [(134, 141, 162), (124, 132, 154), (140, 146, 166), (118, 126, 148)]
ink = (28, 24, 44)
hi = (165, 173, 194)
sh = (96, 102, 124)

for r in range(rows):
    for c in range(cols):
        x0, y0 = c * pw, r * ph
        x1, y1 = x0 + pw, y0 + ph
        base = shades[(r * 3 + c) % len(shades)]
        d.rectangle([x0, y0, x1, y1], fill=base)
        d.line([(x0 + 4, y0 + 4), (x1 - 5, y0 + 4)], fill=hi, width=3)
        d.line([(x0 + 4, y0 + 4), (x0 + 4, y1 - 5)], fill=hi, width=3)
        d.line([(x0 + 4, y1 - 4), (x1 - 4, y1 - 4)], fill=sh, width=3)
        d.line([(x1 - 4, y0 + 4), (x1 - 4, y1 - 4)], fill=sh, width=3)
        pad = 28
        d.rectangle([x0 + pad, y0 + pad, x1 - pad, y1 - pad], outline=(62, 66, 92), width=2)
        for bx in (x0 + 18, x1 - 18):
            for by in (y0 + 18, y1 - 18):
                d.ellipse([bx - 4, by - 4, bx + 4, by + 4], fill=(78, 84, 110), outline=ink, width=2)
        d.rectangle([x0, y0, x1 - 1, y1 - 1], outline=ink, width=4)

for y in (128, 640):
    cx = W // 2
    d.polygon(
        [(cx - 24, y + 18), (cx, y - 14), (cx + 24, y + 18), (cx + 13, y + 18), (cx, y), (cx - 13, y + 18)],
        fill=(196, 186, 152),
        outline=ink,
    )

for _ in range(45):
    sx = rng.randint(40, W - 40)
    sy = rng.randint(40, W - 40)
    dx = rng.randint(10, 42)
    dy = rng.randint(-6, 6)
    col = (154, 160, 180) if rng.random() > 0.5 else (92, 98, 120)
    d.line([(sx, sy), (sx + dx, sy + dy)], fill=col, width=2)

out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'study-toon-assets', 'textures', 'orbitals-deck.png')
img.save(out)
print('Saved', out)
