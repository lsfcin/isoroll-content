# Hades character: heroic 1:6.2 proportions, spiky raven hair, crimson chiton + gold pauldron + Stygian blade.
from toon_build_export import assert_no_skirt_clipping, finalize_and_export
from toon_build_mesh import create_box_mesh, create_cyl_mesh, create_hollow_skirt_mesh, join_objects
from toon_build_seedsan import prepare_seedsan, split_wear_into_parts

# Hair flares swept backward (not vertical devil horns): (yaw, tilt, x, y, z)
SPIKES = [
    (0.0, -0.78, 0.0, 0.09, 1.56),
    (0.55, -0.74, 0.08, 0.06, 1.54),
    (-0.55, -0.74, -0.08, 0.06, 1.54),
    (1.05, -0.70, 0.11, 0.01, 1.52),
    (-1.05, -0.70, -0.11, 0.01, 1.52),
]


def _strip_hades(c, _m, part):
    return part not in ('ArmL', 'ArmR') and (0.58 < c.z < 0.90 or (0.09 < c.z < 0.31 and abs(c.x) > 0.03))


def _broaden_upper_body(_head, _hair, wear):
    """Heroic upper-body broadening (+16% shoulder/chest X)."""
    for v in wear.data.vertices:
        if v.co.z > 0.92:
            t = min(1.0, (v.co.z - 0.92) / 0.34)
            v.co.x *= 1.0 + 0.16 * t
            v.co.y *= 1.0 + 0.06 * t


def build_hades():
    pivots, bone_to_part, mat, head, hair, wear = prepare_seedsan(
        'mat_hades', 'char-hades.png', pre_edit=_broaden_upper_body,
        arm_drop_deg=32.0, trim_pants_below_z=0.90, strip_face_fn=_strip_hades)

    # Spiky Zagreus hair + crimson-gold laurel crown
    spikes = [head, hair]
    for ang, tilt, sx, sy, sz in SPIKES:
        spikes.append(create_cyl_mesh('spike', 0.042, 0.002, 0.16, 6, (sx, sy, sz), rot=(tilt, ang, 0), swatch='hair', mat=mat))
    spikes.append(create_cyl_mesh('laurel', 0.105, 0.105, 0.026, 14, (0.0, 0.01, 1.50), rot=(-0.15, 0, 0), swatch='trim', mat=mat))

    parts = split_wear_into_parts(wear, bone_to_part)
    parts['Head'] = join_objects(spikes, 'Head')

    # Solidified Greek chiton skirt + angled gold pauldron + chest brooch + dark greaves
    chiton = create_hollow_skirt_mesh('chiton', 0.260, 0.145, 0.32, 16, (0.0, 0.01, 0.72), thickness=0.014, swatch='gear_a', mat=mat)
    pauldron = create_box_mesh('pauldron', (0.15, 0.16, 0.09), (0.19, 0.01, 1.26), rot=(0.12, -0.35, 0.15), bevel_amt=0.02, swatch='trim', mat=mat)
    brooch = create_cyl_mesh('brooch', 0.042, 0.042, 0.028, 10, (0.09, -0.115, 1.22), rot=(1.57, 0, 0), swatch='trim', mat=mat)
    parts['Torso'] = join_objects([parts['Torso'], chiton, pauldron, brooch], 'Torso')
    parts['Cape'] = create_box_mesh('tatter_cape', (0.28, 0.04, 0.46), (-0.06, 0.145, 0.98), rot=(0.18, 0.0, 0.12), bevel_amt=0.01, swatch='gear_b', mat=mat)

    for side in ('LegL', 'LegR'):
        lp = pivots[f'thigh.{side[-1]}']
        greave = create_cyl_mesh(f'greave_{side}', 0.056, 0.044, 0.28, 10, (lp.x, lp.y, 0.20), swatch='boot', mat=mat)
        parts[side] = join_objects([parts[side], greave], side)
    assert_no_skirt_clipping(parts, pivots, 0.56, 0.88, 0.260, 0.145, 0.38, 'Hades')

    # Stygian Blade in ArmR (grip nestled in the right palm, angled slightly outward so the blade clears the chiton)
    hr = pivots['hand.R']
    rot = (1.15, -0.15, 0)
    hilt = create_cyl_mesh('hilt', 0.018, 0.018, 0.24, 8, (hr.x + 0.025, hr.y - 0.06, hr.z - 0.01), rot=rot, swatch='trim', mat=mat)
    guard = create_box_mesh('guard', (0.14, 0.03, 0.04), (hr.x + 0.005, hr.y - 0.16, hr.z + 0.05), rot=rot, bevel_amt=0.006, swatch='trim', mat=mat)
    blade = create_box_mesh('blade', (0.075, 0.024, 0.72), (hr.x - 0.045, hr.y - 0.48, hr.z + 0.19), rot=rot, bevel_amt=0.005, swatch='gear_a', mat=mat)
    gear = join_objects([hilt, guard, blade], 'Gear')
    gear['attach_arm_r'] = True
    parts['Gear'] = gear

    return finalize_and_export(parts, pivots, scale_factor=1.14, out_name='char-hades.glb')
