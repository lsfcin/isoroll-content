"""Build the 4 Study #2 GLB characters in Blender 5.0.1: `blender -b -P build_toon_assets.py` (TOON_BUILD_OUT=<dir> redirects the output)."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toon_build_config import OUT_DIR, PREV_DIR  # noqa: E402
from toon_build_export import render_preview  # noqa: E402
from toon_build_frieren import build_frieren  # noqa: E402
from toon_build_hades import build_hades  # noqa: E402
from toon_build_orbitals import build_orbitals  # noqa: E402
from toon_build_sentinel import build_sentinel  # noqa: E402

BUILDERS = {'orbitals': build_orbitals, 'frieren': build_frieren, 'hades': build_hades, 'sentinel': build_sentinel}

if __name__ == '__main__':
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(PREV_DIR, exist_ok=True)
    for name, build in BUILDERS.items():
        t0 = time.perf_counter()
        tris = build()
        print(f'{name.upper()}_BUILD_TIME_S={time.perf_counter() - t0:.2f} TRIS={tris}')
    for name in BUILDERS:
        render_preview(f'char-{name}.glb', f'char-{name}.png')
