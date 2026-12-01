# Helpers for verify_studies.py: shot list, static server, canvas capture, golden comparison.
import base64
import functools
import http.server
import io
import threading
from pathlib import Path

import numpy as np
from PIL import Image

STUDIES = Path(__file__).resolve().parent.parent
GOLDEN = STUDIES / 'golden'
PC, MOBILE = (1280, 800), (390, 844)
FREEZE = 'freeze=1.5&dock=0'
TOON = 'study-toon.html'
ILLUS = 'study-illustrative.html'

# name, page, query (before FREEZE), viewport
SHOTS = [
    ('toon-orbitals-s1-pc', TOON, 'preset=orbitals&stage=s1&actor=glb', PC),
    ('toon-hades-s1-pc', TOON, 'preset=hades&stage=s1&actor=glb', PC),
    ('toon-frieren-s1-pc', TOON, 'preset=frieren&stage=s1&actor=glb', PC),
    ('toon-hades-s0-pc', TOON, 'preset=hades&stage=s0&actor=glb', PC),
    ('toon-orbitals-s1-mobile', TOON, 'preset=orbitals&stage=s1&actor=glb', MOBILE),
    ('toon-frieren-s1-nw', TOON, 'preset=frieren&stage=s1&actor=glb&view=NW', PC),
    ('toon-frieren-s1-top', TOON, 'preset=frieren&stage=s1&actor=glb&view=TOP', PC),
    ('toon-hades-s1-fire', TOON, 'preset=hades&stage=s1&actor=glb&fire=1', PC),
    ('toon-frieren-s1-zoom', TOON, 'preset=frieren&stage=s1&actor=glb&zoom=2.0', PC),
    ('illus-pc', ILLUS, '', PC),
    ('illus-mobile', ILLUS, '', MOBILE),
]

# Tolerances: mean abs per-channel diff (0-255) and fraction of pixels with any channel diff > PIXEL_STEP.
MAX_MEAN, MAX_FRAC, PIXEL_STEP = 1.5, 0.01, 24

LOCAL_ONLY = '/lab-refs-media/'


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def start_server():
    """Static server rooted at studies/ on a free port; returns (httpd, origin)."""
    handler = functools.partial(_Quiet, directory=str(STUDIES))
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, f'http://127.0.0.1:{httpd.server_address[1]}'


def is_local_only(url):
    return LOCAL_ONLY in url


# Runs inside a rAF callback queued after the app's own, so the drawing buffer is still valid.
CANVAS_JS = """() => new Promise(res => requestAnimationFrame(() =>
  res(document.querySelector('#stage').toDataURL('image/png'))))"""


def half(png_bytes):
    im = Image.open(io.BytesIO(png_bytes)).convert('RGB')
    return im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.BOX)


def capture(page):
    """Canvas pixels only (no UI overlay), at half size."""
    data = page.evaluate(CANVAS_JS)
    return half(base64.b64decode(data.split(',', 1)[1]))


def diff_stats(img, golden):
    """(mean abs per-channel diff, fraction of pixels over PIXEL_STEP); (255, 1) on size mismatch."""
    if img.size != golden.size:
        return 255.0, 1.0
    d = np.abs(np.asarray(img, dtype=np.int16) - np.asarray(golden, dtype=np.int16))
    return float(d.mean()), float((d.max(axis=2) > PIXEL_STEP).mean())


def within_tolerance(mean, frac):
    return mean <= MAX_MEAN and frac <= MAX_FRAC
