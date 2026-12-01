# Orbitals character: cyan topknot bun + cream top + yellow/teal mega-pack.
import bpy
from toon_build_export import finalize_and_export
from toon_build_mesh import (add_cuffed_boots, assign_swatch_uv, create_box_mesh, create_cyl_mesh, join_objects,
                             recalc_normals_outward, set_single_material)
from toon_build_seedsan import prepare_seedsan, split_wear_into_parts


def build_orbitals():
    pivots, bone_to_part, mat, head, hair, wear = prepare_seedsan(
        'mat_orbitals', 'char-orbitals.png',
        strip_face_fn=lambda c, _m, part: (part not in ('ArmL', 'ArmR') and c.z < 0.22 and abs(c.x) > 0.03),
    )

    # Sculpted topknot bun + swept locks (anti-sphere silhouette)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.068, location=(0.0, 0.085, 1.61))
    bun = bpy.context.active_object
    bun.scale = (1.12, 1.02, 0.84)
    bpy.ops.object.transform_apply(scale=True)
    for p in bun.data.polygons:
        p.use_smooth = True
    recalc_normals_outward(bun)
    assign_swatch_uv(bun, 'hair')
    set_single_material(bun, mat)

    bun_tie = create_cyl_mesh('bun_tie', 0.056, 0.056, 0.022, 12, (0.0, 0.075, 1.565), rot=(0.25, 0, 0), swatch='trim', mat=mat)
    lock_l = create_cyl_mesh('bun_lock_l', 0.036, 0.004, 0.14, 8, (0.045, 0.125, 1.58), rot=(0.65, -0.45, 0), swatch='hair', mat=mat)
    lock_r = create_cyl_mesh('bun_lock_r', 0.036, 0.004, 0.14, 8, (-0.045, 0.125, 1.58), rot=(0.65, 0.45, 0), swatch='hair', mat=mat)

    head_grp = join_objects([head, hair, bun, bun_tie, lock_l, lock_r], 'Head')
    parts = split_wear_into_parts(wear, bone_to_part)
    parts['Head'] = head_grp
    add_cuffed_boots(parts, pivots, mat, (0.058, 0.064), 0.25, bevel=0.018)

    # Oversized chamfered yellow-ochre + teal industrial backpack (non-coplanar offsets)
    bp_main = create_box_mesh('bp_main', (0.34, 0.22, 0.42), (0.0, 0.22, 1.12), bevel_amt=0.025, swatch='gear_a', mat=mat)
    bp_top = create_box_mesh('bp_top', (0.28, 0.16, 0.11), (0.0, 0.21, 1.395), bevel_amt=0.018, swatch='gear_b', mat=mat)
    bp_vent = create_box_mesh('bp_vent', (0.20, 0.08, 0.18), (0.0, 0.355, 1.10), bevel_amt=0.012, swatch='gear_b', mat=mat)
    bp_can_l = create_cyl_mesh('bp_cl', 0.042, 0.042, 0.30, 10, (0.205, 0.22, 1.12), swatch='trim', mat=mat)
    bp_can_r = create_cyl_mesh('bp_cr', 0.042, 0.042, 0.30, 10, (-0.205, 0.22, 1.12), swatch='trim', mat=mat)
    parts['Gear'] = join_objects([bp_main, bp_top, bp_vent, bp_can_l, bp_can_r], 'Gear')

    return finalize_and_export(parts, pivots, scale_factor=1.06, out_name='char-orbitals.glb')
