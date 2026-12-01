# Offline soft normal map for the Frieren grass floor: broad mounds from a blurred height, no per-clump facets.
"""Bake `frieren-grass-iso-soft-nm.png` (RGB = tangent normal, A = blurred height) from the tracked `-nm.png` height.

The tracked normal is hard (strength 9 on tuft-sized discs: each clump reads as a bevelled facet). The soft one blurs
the height first (periodic Gaussian, so it stays seamless) and uses a lower strength, so light rolls over wide
mounds. Isotropic: no oriented strokes, so it reads the same from every rotating view.
Usage: python3 floor_grass_normals.py [--sigma 4.5] [--strength 5.0]; FLOOR_TEX_OUT redirects in and out.
"""
import argparse
import os
import numpy as np
from PIL import Image
from floor_bake_painted import SRC, gaussian
from floor_tex_kit import OUT_DIR, height_to_normal_rgba

OUT = 'frieren-grass-iso-soft-nm'


def load_height(name: str = f'{SRC}-nm') -> np.ndarray:
    """Alpha channel (height) of a tracked normal map as [0,1] floats."""
    return np.asarray(Image.open(os.path.join(OUT_DIR, f'{name}.png')), dtype=np.float64)[..., 3] / 255.0


def slope_stats(nm: np.ndarray) -> tuple[float, float]:
    """(std, 99th percentile) of the normal's tilt |xy| in [0,1]; how hard the relief reads."""
    tilt = np.hypot(nm[..., 0] / 127.5 - 1.0, nm[..., 1] / 127.5 - 1.0)
    return float(tilt.std()), float(np.percentile(tilt, 99))


def wrap_edge_diff_nm(nm: np.ndarray) -> tuple[float, float]:
    """(mean abs diff across the wrap edge, between interior neighbours) over all 4 channels, 0-255."""
    a = nm.astype(np.float64)
    wrap = (np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()) / 2
    inner = (np.abs(np.diff(a, axis=1)).mean() + np.abs(np.diff(a, axis=0)).mean()) / 2
    return float(wrap), float(inner)


def bake_soft(sigma: float, strength: float) -> None:
    nm = height_to_normal_rgba(gaussian(load_height(), sigma), strength)
    nm.save(os.path.join(OUT_DIR, f'{OUT}.png'))
    for name in (f'{SRC}-nm', OUT):
        arr = np.asarray(Image.open(os.path.join(OUT_DIR, f'{name}.png')))
        print(f'{name}: tilt std/p99 %.3f / %.3f  wrap-edge vs interior %.3f / %.3f'
              % (*slope_stats(arr), *wrap_edge_diff_nm(arr)))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--sigma', type=float, default=4.5)
    ap.add_argument('--strength', type=float, default=5.0)
    args = ap.parse_args()
    bake_soft(args.sigma, args.strength)
