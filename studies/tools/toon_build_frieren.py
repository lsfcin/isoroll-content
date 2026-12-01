# Frieren character: pointed elf ears, silver twin-tails, white+gold mantle, arcane staff.
from toon_build_export import assert_no_skirt_clipping, finalize_and_export
from toon_build_mesh import add_cuffed_boots, create_box_mesh, create_cyl_mesh, create_hollow_skirt_mesh, join_objects
from toon_build_seedsan import prepare_seedsan, split_wear_into_parts


def _strip_frieren(c, mname, part):
    if part in ('ArmL', 'ArmR'):
        return False
    return (
        (c.z < 0.21 and abs(c.x) > 0.03)
        or (mname == 'huku_bake' and c.z < 0.90)
        or 0.56 < c.z < 0.90
        or (1.16 < c.z < 1.23 and abs(c.x) < 0.09 and part == 'Torso')
    )


def _pull_ear_tips(head, _hair, _wear):
    """Pull ear tips outward into pointed elf ears (before normals are transferred)."""
    for v in head.data.vertices:
        if 1.36 < v.co.z < 1.48 and abs(v.co.x) > 0.088 and -0.02 < v.co.y < 0.05:
            sgn = 1.0 if v.co.x > 0 else -1.0
            reach = min(1.0, max(0.0, (abs(v.co.x) - 0.088) / 0.025))
            v.co.x += sgn * 0.075 * reach
            v.co.z += 0.022 * reach
            v.co.y += 0.015 * reach


def build_frieren():
    pivots, bone_to_part, mat, head, hair, wear = prepare_seedsan(
        'mat_frieren', 'char-frieren.png', pre_edit=_pull_ear_tips, arm_drop_deg=32.0, strip_face_fn=_strip_frieren)

    # Twin-tails (wide top -> tapered tip) + red teardrop earrings
    extras = [head, hair]
    for sgn in (-1.0, 1.0):
        ear = create_cyl_mesh(f'earring_{sgn}', 0.014, 0.004, 0.042, 8, (sgn * 0.118, 0.015, 1.37), swatch='trim', mat=mat)
        tail = create_cyl_mesh(f'tail_{sgn}', 0.018, 0.052, 0.42, 10, (sgn * 0.145, 0.085, 1.24), rot=(0.18, sgn * -0.22, 0), swatch='hair', mat=mat)
        tie = create_cyl_mesh(f'tie_{sgn}', 0.024, 0.024, 0.028, 8, (sgn * 0.115, 0.065, 1.43), rot=(0.2, sgn * -0.4, 0), swatch='trim', mat=mat)
        extras.extend([ear, tail, tie])

    parts = split_wear_into_parts(wear, bone_to_part)
    parts['Head'] = join_objects(extras, 'Head')

    # Solidified hollow collar/mantle/skirt + non-coplanar gold trims + stylized boots
    collar = create_hollow_skirt_mesh('collar', 0.095, 0.088, 0.075, 14, (0.0, 0.01, 1.26), thickness=0.012, swatch='gear_a', mat=mat)
    collar_trim = create_hollow_skirt_mesh('collar_t', 0.118, 0.112, 0.020, 14, (0.0, 0.01, 1.305), thickness=0.008, swatch='trim', mat=mat)
    cape = create_hollow_skirt_mesh('mantle', 0.212, 0.094, 0.112, 16, (0.0, 0.02, 1.205), thickness=0.0105, swatch='gear_b', mat=mat)
    cape_trim = create_hollow_skirt_mesh('mantle_t', 0.230, 0.221, 0.017, 16, (0.0, 0.02, 1.145), thickness=0.008, swatch='trim', mat=mat)
    skirt = create_hollow_skirt_mesh('skirt', 0.295, 0.135, 0.36, 16, (0.0, 0.01, 0.71), thickness=0.014, swatch='gear_a', mat=mat)
    skirt_trim = create_hollow_skirt_mesh('skirt_t', 0.322, 0.310, 0.028, 16, (0.0, 0.01, 0.525), thickness=0.010, swatch='trim', mat=mat)
    clasp = create_box_mesh('clasp', (0.045, 0.03, 0.045), (0.0, -0.125, 1.22), bevel_amt=0.006, swatch='trim', mat=mat)
    parts['Torso'] = join_objects([parts['Torso'], collar, collar_trim, skirt, skirt_trim, clasp], 'Torso')
    parts['Cape'] = join_objects([cape, cape_trim], 'Cape')
    add_cuffed_boots(parts, pivots, mat, (0.055, 0.060), 0.24, bevel=0.016)
    assert_no_skirt_clipping(parts, pivots, 0.53, 0.89, 0.295, 0.135, 0.34, 'Frieren')

    # Arcane staff in ArmR (angled slightly outward so it clears the flared skirt)
    hr = pivots['hand.R']
    shaft = create_cyl_mesh('staff', 0.016, 0.014, 1.22, 8, (hr.x - 0.03, hr.y - 0.03, hr.z + 0.12), rot=(0.14, -0.08, 0), swatch='boot', mat=mat)
    ring = create_cyl_mesh('staff_ring', 0.085, 0.085, 0.03, 12, (hr.x - 0.07, hr.y - 0.11, hr.z + 0.66), rot=(1.57, -0.08, 0), swatch='trim', mat=mat)
    gem = create_cyl_mesh('staff_gem', 0.032, 0.005, 0.075, 6, (hr.x - 0.07, hr.y - 0.11, hr.z + 0.66), rot=(0.14, -0.08, 0), swatch='gear_b', mat=mat)
    gear = join_objects([shaft, ring, gem], 'Gear')
    gear['attach_arm_r'] = True
    parts['Gear'] = gear

    return finalize_and_export(parts, pivots, scale_factor=1.04, out_name='char-frieren.glb')
