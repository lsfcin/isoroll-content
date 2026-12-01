# Offline bake of the Frieren grass floor albedo: isotropic grass shading + wrap-around Kuwahara (painterly) filter.
"""Bake `frieren-grass-iso-painted.png` (default radius) and `-painted-r<N>.png` variants from the tracked albedo.

Shading is isotropic (blurred-height cavity and tip lightening, soft hue jitter): no oriented strokes, so the
texture reads the same from every one of the rotating views. The Kuwahara filter wraps at the tile edges.
Usage: python3 floor_bake_painted.py [--radii 2,3,4] [--default 3]; FLOOR_TEX_OUT redirects in and out.
"""
import argparse
import os
import numpy as np
from PIL import Image
from floor_tex_kit import OUT_DIR, W

SRC = 'frieren-grass-iso'
OUT = 'frieren-grass-iso-painted'


def gaussian(a: np.ndarray, sigma: float) -> np.ndarray:
    """Periodic isotropic Gaussian blur of a (W, W) or (W, W, C) array via FFT."""
    f = np.fft.fftfreq(W)
    g = np.exp(-2.0 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    if a.ndim == 3:
        g = g[..., None]
    return np.real(np.fft.ifft2(np.fft.fft2(a, axes=(0, 1)) * g, axes=(0, 1)))


def shade_grass(rgb: np.ndarray, height: np.ndarray, seed: int = 7) -> np.ndarray:
    """Darken hollows, lighten raised tips, jitter hue in soft isotropic clumps. rgb in [0,1], height in [0,1]."""
    cavity = height - gaussian(height, 5.0)
    cavity /= cavity.std() + 1e-6
    broad = height - gaussian(height, 18.0)
    broad /= broad.std() + 1e-6
    light = 1.0 + 0.17 * np.tanh(cavity) + 0.07 * np.tanh(broad)
    out = rgb * light[..., None]
    tips = np.clip((height - 0.72) / 0.2, 0.0, 1.0) ** 2 * 0.14
    out = out + (np.array([0.78, 0.94, 0.58]) - out) * tips[..., None]
    jitter = gaussian(np.random.default_rng(seed).standard_normal((W, W)), 9.0)
    jitter /= jitter.std() + 1e-6
    out = out + np.tanh(jitter)[..., None] * np.array([0.022, 0.012, -0.022])  # warm yellow-green vs cool blue-green
    return np.clip(out, 0.0, 1.0)


def _anchored_mean(a: np.ndarray, r: int) -> np.ndarray:
    """Mean over the (r+1)x(r+1) window whose top-left corner is each pixel (wrapping)."""
    acc = sum(np.roll(a, -i, axis=1) for i in range(r + 1))
    acc = sum(np.roll(acc, -i, axis=0) for i in range(r + 1))
    return acc / float((r + 1) ** 2)


def kuwahara(rgb: np.ndarray, r: int) -> np.ndarray:
    """Classic 4-quadrant Kuwahara with wrap-around: each pixel takes the mean of its least-varying quadrant."""
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    means, variances = [], []
    for dy in (r, 0):
        for dx in (r, 0):
            shift = (dy, dx)  # roll so the window anchored at (y-dy, x-dx) lands on pixel (y, x)
            m_l = np.roll(_anchored_mean(lum, r), shift, axis=(0, 1))
            m_l2 = np.roll(_anchored_mean(lum * lum, r), shift, axis=(0, 1))
            variances.append(m_l2 - m_l * m_l)
            means.append(np.stack([np.roll(_anchored_mean(rgb[..., c], r), shift, axis=(0, 1)) for c in range(3)], -1))
    pick = np.argmin(np.stack(variances), axis=0)
    return np.take_along_axis(np.stack(means), pick[None, ..., None], axis=0)[0]


def wrap_edge_diff(rgb: np.ndarray) -> tuple[float, float]:
    """(mean abs diff across the wrap edge, mean abs diff between neighbouring interior columns/rows), 0-255."""
    a = rgb * 255.0
    wrap = (np.abs(a[:, 0] - a[:, -1]).mean() + np.abs(a[0] - a[-1]).mean()) / 2
    inner = (np.abs(np.diff(a, axis=1)).mean() + np.abs(np.diff(a, axis=0)).mean()) / 2
    return float(wrap), float(inner)


def bake(radii: list[int], default: int) -> None:
    rgb = np.asarray(Image.open(os.path.join(OUT_DIR, f'{SRC}.png')).convert('RGB'), dtype=np.float64) / 255.0
    height = np.asarray(Image.open(os.path.join(OUT_DIR, f'{SRC}-nm.png')), dtype=np.float64)[..., 3] / 255.0
    shaded = shade_grass(rgb, height)
    print(f'wrap-edge vs interior  original: %.3f / %.3f' % wrap_edge_diff(rgb))
    print(f'wrap-edge vs interior  shaded:   %.3f / %.3f' % wrap_edge_diff(shaded))
    for r in radii:
        painted = kuwahara(shaded, r)
        print(f'wrap-edge vs interior  kuwahara r={r}: %.3f / %.3f' % wrap_edge_diff(painted))
        img = Image.fromarray(np.clip(painted * 255.0 + 0.5, 0, 255).astype(np.uint8), 'RGB')
        img.save(os.path.join(OUT_DIR, f'{OUT}-r{r}.png'))
        if r == default:
            img.save(os.path.join(OUT_DIR, f'{OUT}.png'))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--radii', default='2,3,4')
    ap.add_argument('--default', type=int, default=3)
    args = ap.parse_args()
    bake([int(x) for x in args.radii.split(',')], args.default)
