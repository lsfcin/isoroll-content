# Paths and atlas UV boxes for the Study #2 Blender builders (TOON_BUILD_OUT redirects the GLB output).
import os

HERE = os.path.dirname(os.path.abspath(__file__))
# raw_bases/ is local-only (gitignored): licensed Seed-san base + previews. See studies/CONTEXT.md.
RAW_SEED = os.path.join(HERE, 'raw_bases', 'Seed-san.glb')
ASSETS_DIR = os.path.join(HERE, '..', 'study-toon-assets')
TEX_DIR = os.path.join(ASSETS_DIR, 'textures')
OUT_DIR = os.environ.get('TOON_BUILD_OUT') or ASSETS_DIR
PREV_DIR = os.path.join(OUT_DIR, 'previews') if 'TOON_BUILD_OUT' in os.environ else os.path.join(HERE, 'raw_bases', 'previews')

# Seed-san material -> atlas quadrant (ox, oy, sx, sy) in Blender UV space (u: left->right, v: bottom->top)
QUAD_MAP = {
    'body_bake': (0.0, 0.5, 0.5, 0.5),
    'body_nm': (0.0, 0.5, 0.5, 0.5),
    'eye': (0.5, 0.5, 0.5, 0.5),
    'hair': (0.0, 0.0, 0.5, 0.5),
    'huku_bake': (0.5, 0.0, 0.5, 0.5),
}

# Flat-colour swatch -> atlas box for procedural gear
SWATCH_UV = {
    'gear_a': (0.87, 0.35, 0.11, 0.13),
    'gear_b': (0.87, 0.19, 0.11, 0.12),
    'trim': (0.87, 0.095, 0.11, 0.06),
    'boot': (0.87, 0.015, 0.11, 0.055),
    'hair': (0.08, 0.12, 0.34, 0.30),
}

# Sentinel atlas quadrants: primary top-left, crimson bottom-left, gold top-right, core bottom-right
SENTINEL_UV = {
    'prim': (0.04, 0.54, 0.42, 0.42),
    'crim': (0.04, 0.04, 0.42, 0.42),
    'gold': (0.54, 0.54, 0.42, 0.42),
    'core': (0.56, 0.06, 0.36, 0.36),
}
