"""Generate seamless 512x512 floor/stone albedo + RGBA tangent-normal+height maps for Study #2."""
import math
import os
import random
import numpy as np
from PIL import Image
from floor_tex_kit import OUT_DIR, W, Canvas, height_to_normal_rgba, periodic_grid


def build_orbitals_floor() -> None:
    rng = random.Random(42)
    cv = Canvas((126, 134, 156), 200)
    d, dh = cv.d, cv.dh

    rows, cols = 4, 2
    pw, ph = W // cols, W // rows
    shades = [(134, 141, 162), (124, 132, 154), (140, 146, 166), (118, 126, 148)]
    ink = (28, 24, 44)
    hi = (172, 180, 202)
    sh = (90, 96, 118)

    for r in range(rows):
        for c in range(cols):
            x0, y0 = c * pw, r * ph
            x1, y1 = x0 + pw, y0 + ph
            d.rectangle([x0, y0, x1, y1], fill=shades[(r * 3 + c) % len(shades)])
            dh.rectangle([x0, y0, x1, y1], fill=202)

            # Crisp beveled plate lip (high rim for strong cel highlight/shadow)
            d.line([(x0 + 4, y0 + 4), (x1 - 5, y0 + 4)], fill=hi, width=3)
            d.line([(x0 + 4, y0 + 4), (x0 + 4, y1 - 5)], fill=hi, width=3)
            d.line([(x0 + 4, y1 - 4), (x1 - 4, y1 - 4)], fill=sh, width=3)
            d.line([(x1 - 4, y0 + 4), (x1 - 4, y1 - 4)], fill=sh, width=3)
            dh.rectangle([x0 + 3, y0 + 3, x1 - 3, y1 - 3], outline=242, width=4)

            pad = 18
            d.rectangle([x0 + pad, y0 + pad, x1 - pad, y1 - pad], outline=(58, 62, 88), width=3)
            dh.rectangle([x0 + pad, y0 + pad, x1 - pad, y1 - pad], fill=158, outline=82, width=4)

            for bx in (x0 + 10, x1 - 10):
                for by in (y0 + 10, y1 - 10):
                    d.ellipse([bx - 4, by - 4, bx + 4, by + 4], fill=(78, 84, 110), outline=ink, width=1)
                    dh.ellipse([bx - 4, by - 4, bx + 4, by + 4], fill=250, outline=95, width=1)

            # Deep panel boundary grooves (low height alpha -> strong crevice)
            cv.line((x0, y0), (x1, y0), ink, 4, 14, 6)
            cv.line((x0, y0), (x0, y1), ink, 4, 14, 6)

    for y in (64, 320):
        cx = W // 2
        pts = [(cx - 12, y + 9), (cx, y - 7), (cx + 12, y + 9), (cx + 7, y + 9), (cx, y), (cx - 7, y + 9)]
        d.polygon(pts, fill=(196, 186, 152), outline=ink)
        dh.polygon(pts, fill=238)

    for _ in range(32):
        sx = rng.randint(20, W - 20)
        sy = rng.randint(20, W - 20)
        dx = rng.randint(8, 26)
        dy = rng.randint(-3, 3)
        col = (158, 165, 188) if rng.random() > 0.5 else (88, 94, 116)
        cv.line((sx, sy), (sx + dx, sy + dy), col, 2, 118, 2)

    cv.save('orbitals-deck', strength=9.0)


def build_hades_floor() -> None:
    """Dark irregular Greek courtyard slabs with bold Hades comic-ink shadows + strong RGBA relief."""
    rng = random.Random(108)
    cv = Canvas((62, 50, 72), 190)

    ink = (8, 5, 14)
    ink_soft = (24, 17, 34)
    slabs = [
        (78, 63, 90), (58, 46, 68), (88, 70, 96), (48, 39, 58),
        (72, 56, 82), (82, 60, 76), (64, 54, 80),
    ]
    chip_hi = (112, 95, 126)

    row_y = [0, 92, 206, 304, 418, W]
    row_widths = [
        [152, 184, 176],
        [124, 148, 116, 124],
        [196, 156, 160],
        [118, 136, 142, 116],
        [168, 176, 168],
    ]
    row_shifts = [0, 76, 38, 112, 54]

    for r in range(len(row_y) - 1):
        y0, y1 = row_y[r], row_y[r + 1]
        x_cur = row_shifts[r]
        for c, cw in enumerate(row_widths[r]):
            x0 = x_cur % W
            x1 = x0 + cw
            x_cur += cw
            tone = slabs[(r * 7 + c * 3 + (r ^ c)) % len(slabs)]
            htone = 186 + ((r * 13 + c * 17) % 34) - 14
            cv.poly([(x0 + 3, y0 + 3), (x1 - 3, y0 + 3), (x1 - 3, y1 - 3), (x0 + 3, y1 - 3)], tone, htone)

            # Bevel highlight rim & raised normal lip
            cv.line((x0 + 6, y0 + 6), (x1 - 8, y0 + 6), chip_hi, 2)
            cv.line((x0 + 6, y0 + 6), (x0 + 6, y1 - 8), chip_hi, 2)
            cv.line((x0 + 5, y0 + 5), (x1 - 5, y0 + 5), h=240, hw=3)
            cv.line((x0 + 5, y0 + 5), (x0 + 5, y1 - 5), h=240, hw=3)

            # Bold Hades comic-ink corner shadow wedge + ink hatch strokes
            w_size = 16 + ((r * 3 + c * 5) % 4) * 6
            cv.poly([(x1 - 3, y1 - 3), (x1 - 3 - w_size, y1 - 3), (x1 - 3, y1 - 3 - w_size * 0.72)], ink, 56)

            for k in range(3):
                hx = x1 - 9 - k * 8
                hy = y1 - 5
                cv.line((hx, hy), (hx - 11, hy - 13), ink, 2)

            if (r + c) % 2 == 0 or (r == 2 and c == 1):
                cx = x0 + cw * (0.28 + 0.44 * rng.random())
                cy = y0 + 4
                mx = cx + rng.randint(-18, 18)
                my = cy + rng.randint(24, 48)
                ex = mx + rng.randint(-22, 22)
                ey = my + rng.randint(18, 36)
                cv.line((cx, cy), (mx, my), ink, 3, 30, 4)
                cv.line((mx, my), (ex, ey), ink_soft, 2, 55, 3)

            cv.line((x0, y0), (x0, y1), ink, 5, 12, 7)

        cv.line((0, y0), (W, y0), ink, 5, 12, 7)

    u, v = periodic_grid()
    grain = np.sin(u * 6.0 + np.cos(v * 4.0)) * 0.5 + np.cos(v * 9.0 - np.sin(u * 5.0)) * 0.5
    cv.save('hades-floor', strength=9.5, grain=grain.astype(np.float32) * 0.045)


def build_hades_stone_ink() -> None:
    """Dark Greek carved/fluted stone + bold Hades comic-ink shadows for pillars, beams, pedestals."""
    rng = random.Random(303)
    cv = Canvas((92, 78, 102), 196)

    ink = (10, 6, 16)
    hi = (132, 114, 144)
    sh = (66, 54, 76)

    # Vertical carved masonry bands + bold ink crevices & comic hatch clusters
    cols = 4
    cw = W // cols
    for c in range(cols):
        x0 = c * cw
        x1 = x0 + cw
        cv.d.rectangle([x0 + 2, 0, x1 - 2, W], fill=(96, 82, 108) if c % 2 == 0 else (84, 70, 96))
        cv.dh.rectangle([x0 + 4, 0, x1 - 4, W], fill=215)
        cv.d.line([(x0 + 5, 0), (x0 + 5, W)], fill=hi, width=2)
        cv.d.line([(x1 - 5, 0), (x1 - 5, W)], fill=sh, width=3)
        cv.line((x0, 0), (x0, W), ink, 5, 18, 7)

    # Horizontal block courses + bold Hades comic-ink corner shadow pockets & chips
    rows = 4
    rh = W // rows
    for r in range(rows):
        y0 = r * rh
        cv.line((0, y0), (W, y0), ink, 5, 16, 7)
        for c in range(cols):
            x0 = c * cw
            x1 = x0 + cw
            y1 = y0 + rh
            w_sz = 20 + ((r + c) % 2) * 8
            cv.poly([(x1 - 3, y1 - 3), (x1 - 3 - w_sz, y1 - 3), (x1 - 3, y1 - 3 - w_sz * 0.7)], ink, 52)
            for k in range(3):
                cv.line((x1 - 8 - k * 9, y1 - 5), (x1 - 18 - k * 9, y1 - 16), ink, 2)
            if (r + c) % 2 == 1:
                cx = x0 + rng.randint(24, cw - 24)
                # albedo and height crack each draw their own random end point (kept for texture parity)
                cv.line((cx, y0 + 4), (cx + rng.randint(-12, 12), y0 + 36), ink, 3)
                cv.line((cx, y0 + 4), (cx + rng.randint(-12, 12), y0 + 36), h=34, hw=4)

    cv.save('hades-stone-ink', strength=9.0)


def build_frieren_floor_iso() -> None:
    """100% isotropic meadow floor with soft mound height/normal relief (RGB=normal, A=height)."""
    rng = random.Random(2026)
    cv = Canvas((120, 174, 104), 88)

    # Low moss/turf pockets (dark recessed depth) vs sunlit grass mounds (raised height)
    patches = [
        ((92, 146, 82), 54),
        ((108, 164, 96), 84),
        ((134, 190, 114), 146),
        ((152, 208, 126), 192),
    ]
    for _ in range(210):
        cx = rng.uniform(0, W)
        cy = rng.uniform(0, W)
        r = rng.uniform(11, 30)
        col, ht = rng.choice(patches)
        cv.disk(cx, cy, r, col, ht, r * 0.90)

    # Raised isotropic grass-tuft rosettes (multi-lobe clusters -> crisp normal bevels & depth!)
    for _ in range(240):
        cx = rng.uniform(0, W)
        cy = rng.uniform(0, W)
        rad = rng.uniform(4.2, 8.0)
        is_hi = rng.random() < 0.58
        col = (162, 218, 134) if is_hi else (86, 138, 76)
        ht = rng.randint(212, 248) if is_hi else rng.randint(36, 68)
        ang0 = rng.uniform(0, math.tau)
        for k in range(4):
            a = ang0 + k * (math.pi * 0.5)
            cv.disk(cx + math.cos(a) * rad * 0.72, cy + math.sin(a) * rad * 0.72, rad * 0.58, col, ht, rad * 0.62)

    # Tiny sunlit meadow blossoms (isotropic dots)
    for _ in range(36):
        cx = rng.uniform(0, W)
        cy = rng.uniform(0, W)
        petal_col = (247, 240, 206) if rng.random() < 0.72 else (172, 222, 242)
        for k in range(4):
            a = k * (math.pi * 0.5) + 0.3
            cv.disk(cx + math.cos(a) * 2.4, cy + math.sin(a) * 2.4, 2.0, petal_col)
        cv.disk(cx, cy, 1.6, (245, 204, 112))
        cv.disk(cx, cy, 3.8, h=245)

    u, v = periodic_grid()
    und = (np.sin(u * 3.0) * np.cos(v * 3.0) + np.sin(u * 5.0 + 1.1) * np.cos(v * 5.0 - 0.7)) * 0.06
    # Grass normal = soft (Lucas 2026-12-01): blurred height, broad mounds; the stone floors above keep hard normals.
    cv.save('frieren-grass-iso', strength=9.0, grain=und, blur=4.0)


def verify_textures() -> None:
    names = ['orbitals-deck', 'hades-floor', 'hades-stone-ink', 'frieren-grass-iso']
    for name in names:
        alb_name, nm_name = f'{name}.png', f'{name}-nm.png'
        alb = np.asarray(Image.open(os.path.join(OUT_DIR, alb_name)), dtype=np.float32) / 255.0
        nm = np.asarray(Image.open(os.path.join(OUT_DIR, nm_name)), dtype=np.float32) / 255.0
        assert alb.shape == (W, W, 3) and nm.shape == (W, W, 4), f'{nm_name} must be RGBA: {nm.shape}'
        std_nm = float(nm[:, :, :2].std())
        std_h = float(nm[:, :, 3].std())
        min_nm = 0.05 if name == 'frieren-grass-iso' else 0.08  # the soft grass normal tilts less by design
        assert std_nm > min_nm and std_h > 0.08, f'{nm_name} relief too weak: nm={std_nm:.4f}, h={std_h:.4f}'
        print(f'OK {alb_name} + {nm_name} (RGBA): nm_xy_std={std_nm:.4f} h_std={std_h:.4f}')


if __name__ == '__main__':
    os.makedirs(OUT_DIR, exist_ok=True)
    build_orbitals_floor()
    build_hades_floor()
    build_hades_stone_ink()
    build_frieren_floor_iso()
    verify_textures()
