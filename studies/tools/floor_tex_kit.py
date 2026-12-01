# Shared canvas for the floor texture generators: wrapped (seamless) drawing + height-to-normal save.
import math
import os
import numpy as np
from PIL import Image, ImageDraw

# FLOOR_TEX_OUT redirects the PNGs (parity checks); default is the tracked textures folder.
OUT_DIR = os.environ.get('FLOOR_TEX_OUT') or os.path.join(
    os.path.dirname(os.path.abspath(__file__)), '..', 'study-toon-assets', 'textures')
W = 512
_OFFSETS = [(ox, oy) for ox in (-W, 0, W) for oy in (-W, 0, W)]


def height_to_normal_rgba(height: np.ndarray, strength: float) -> Image.Image:
    """Convert periodic [0,1] heightmap into a seamless RGBA texture (RGB=tangent normal, A=height)."""
    gx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 0.5
    gy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 0.5
    nx = -gx * strength
    ny = gy * strength
    nz = np.ones_like(height)
    inv_len = 1.0 / np.sqrt(nx * nx + ny * ny + nz * nz + 1e-8)
    rgba = np.stack([
        (nx * inv_len) * 0.5 + 0.5,
        (ny * inv_len) * 0.5 + 0.5,
        (nz * inv_len) * 0.5 + 0.5,
        np.clip(height, 0.0, 1.0),
    ], axis=-1)
    return Image.fromarray(np.clip(rgba * 255.0, 0, 255).astype(np.uint8), mode='RGBA')


def gaussian(a: np.ndarray, sigma: float) -> np.ndarray:
    """Periodic isotropic Gaussian blur of a (W, W) array via FFT."""
    f = np.fft.fftfreq(W)
    g = np.exp(-2.0 * (np.pi * sigma) ** 2 * (f[:, None] ** 2 + f[None, :] ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))


def periodic_grid() -> tuple[np.ndarray, np.ndarray]:
    """Pixel phases (u, v) in [0, 2*pi) along x and y, for periodic grain/undulation."""
    yy, xx = np.mgrid[0:W, 0:W]
    return xx * (2.0 * math.pi / W), yy * (2.0 * math.pi / W)


class Canvas:
    """An RGB albedo (`img`, drawn by `d`) paired with an L height map (`h_img`, drawn by `dh`).

    line/poly/disk draw wrapped copies on the albedo (col) and/or the height (h); None skips that map."""

    def __init__(self, bg: tuple[int, int, int], height_bg: int):
        self.img = Image.new('RGB', (W, W), bg)
        self.h_img = Image.new('L', (W, W), height_bg)
        self.d = ImageDraw.Draw(self.img)
        self.dh = ImageDraw.Draw(self.h_img)

    def line(self, p0, p1, col=None, w=1, h=None, hw=1) -> None:
        for draw, fill, width in ((self.d, col, w), (self.dh, h, hw)):
            if fill is not None:
                for ox, oy in _OFFSETS:
                    draw.line([(p0[0] + ox, p0[1] + oy), (p1[0] + ox, p1[1] + oy)], fill=fill, width=width)

    def poly(self, pts, col=None, h=None) -> None:
        for draw, fill in ((self.d, col), (self.dh, h)):
            if fill is not None:
                for ox, oy in _OFFSETS:
                    draw.polygon([(px + ox, py + oy) for px, py in pts], fill=fill)

    def disk(self, cx, cy, r, col=None, h=None, hr=None) -> None:
        """Wrapped disk; `hr` is the height-map radius (defaults to `r`)."""
        for draw, fill, rad in ((self.d, col, r), (self.dh, h, r if hr is None else hr)):
            if fill is None:
                continue
            for ox, oy in _OFFSETS:
                x, y = cx + ox, cy + oy
                if -rad <= x <= W + rad and -rad <= y <= W + rad:
                    draw.ellipse([x - rad, y - rad, x + rad, y + rad], fill=fill)

    def save(self, name: str, strength: float, grain: np.ndarray | None = None, blur: float = 0.0) -> None:
        """Write `<name>.png` (albedo) and `<name>-nm.png` (normal+height); `grain` is added to the height, `blur` (sigma, px) softens it."""
        h = np.asarray(self.h_img, dtype=np.float32) / 255.0
        if grain is not None:
            h = np.clip(h + grain.astype(np.float32), 0.0, 1.0)
        if blur:
            h = gaussian(h, blur).astype(np.float32)
        self.img.save(os.path.join(OUT_DIR, f'{name}.png'))
        height_to_normal_rgba(h, strength).save(os.path.join(OUT_DIR, f'{name}-nm.png'))
