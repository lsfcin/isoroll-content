# Sentinel character: second-asset proof, a stylized chamfered runic construct built from primitives only.
import bpy
from mathutils import Vector
from toon_build_config import SENTINEL_UV
from toon_build_export import finalize_and_export
from toon_build_mesh import assign_swatch_uv, create_box_mesh, create_cyl_mesh, join_objects, make_atlas_material

PIVOTS = {
    'hips': Vector((0, 0, 0.54)),
    'neck': Vector((0, 0, 1.24)),
    'upper_arm.L': Vector((0.36, 0, 1.12)),
    'upper_arm.R': Vector((-0.36, 0, 1.12)),
    'thigh.L': Vector((0.16, 0, 0.50)),
    'thigh.R': Vector((-0.16, 0, 0.50)),
}


def build_sentinel():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = make_atlas_material('mat_sentinel', 'char-sentinel.png')

    # Each primitive is folded into the shared swatch box first, then into its own atlas quadrant
    def box(name, size, loc, quad='prim', rot=(0, 0, 0), bev=0.024):
        o = create_box_mesh(name, size, loc, rot, bev, 'gear_a', mat)
        assign_swatch_uv(o, SENTINEL_UV[quad])
        return o

    def cyl(name, r1, r2, h, seg, loc, quad='prim', rot=(0, 0, 0)):
        o = create_cyl_mesh(name, r1, r2, h, seg, loc, rot, 'gear_a', mat, smooth=False)
        assign_swatch_uv(o, SENTINEL_UV[quad])
        return o

    torso = join_objects([
        box('chest', (0.52, 0.38, 0.52), (0, 0, 0.96), bev=0.035),
        box('waist', (0.34, 0.28, 0.22), (0, 0, 0.64), 'gold', bev=0.02),
        cyl('core', 0.09, 0.09, 0.06, 8, (0, -0.20, 0.96), 'core', rot=(1.57, 0, 0)),
    ], 'Torso')
    head = join_objects([
        box('helm', (0.30, 0.28, 0.30), (0, 0, 1.38), bev=0.03),
        box('crest', (0.08, 0.34, 0.14), (0, 0.02, 1.54), 'gold', bev=0.015),
        box('visor', (0.24, 0.06, 0.06), (0, -0.14, 1.38), 'core', bev=0.008),
        cyl('hl', 0.045, 0.005, 0.22, 6, (0.16, 0, 1.54), 'gold', rot=(0.1, -0.35, 0)),
        cyl('hr', 0.045, 0.005, 0.22, 6, (-0.16, 0, 1.54), 'gold', rot=(0.1, 0.35, 0)),
    ], 'Head')
    arm_l = join_objects([
        box('pl', (0.24, 0.28, 0.22), (0.38, 0, 1.12), 'crim', rot=(0, -0.2, 0), bev=0.025),
        box('fl', (0.15, 0.16, 0.38), (0.39, -0.04, 0.78), bev=0.02),
    ], 'ArmL')
    arm_r = join_objects([
        box('pr', (0.24, 0.28, 0.22), (-0.38, 0, 1.12), 'crim', rot=(0, 0.2, 0), bev=0.025),
        box('fr', (0.15, 0.16, 0.38), (-0.39, -0.04, 0.78), bev=0.02),
    ], 'ArmR')
    leg_l = box('LegL', (0.18, 0.22, 0.50), (0.16, 0, 0.26), bev=0.022)
    leg_r = box('LegR', (0.18, 0.22, 0.50), (-0.16, 0, 0.26), bev=0.022)

    return finalize_and_export(
        {'Torso': torso, 'Head': head, 'ArmL': arm_l, 'ArmR': arm_r, 'LegL': leg_l, 'LegR': leg_r},
        PIVOTS, scale_factor=1.15, out_name='char-sentinel.glb', check_arms=False)
