# Assemble a character's part hierarchy, ground and check it, export the GLB, render the workbench preview.
import bpy
import math
import os
from mathutils import Vector
from toon_build_config import OUT_DIR, PREV_DIR
from toon_build_mesh import set_origin

MAX_TRIS = 15000


def _attach(obj, parent):
    obj.parent = parent
    obj.matrix_parent_inverse = parent.matrix_world.inverted()


def _world_min_z(obj):
    return min((obj.matrix_world @ v.co).z for v in obj.data.vertices)


def _tri_count(obj):
    return sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)


def assert_no_skirt_clipping(parts, pivots, skirt_z_min, skirt_z_max, r_bot, r_top, swing_rad, label):
    """Verify geometrically that swinging legs stay strictly inside the skirt/chiton cone."""
    for side, leg in (('L', parts['LegL']), ('R', parts['LegR'])):
        p = pivots[f'thigh.{side}']
        for ang in (-swing_rad, 0.0, swing_rad):
            ca, sa = math.cos(ang), math.sin(ang)
            for v in leg.data.vertices:
                dy, dz = v.co.y - p.y, v.co.z - p.z
                wz = p.z + dy * sa + dz * ca
                if skirt_z_min + 0.01 <= wz <= skirt_z_max - 0.01:
                    t = (wz - skirt_z_min) / max(1e-5, skirt_z_max - skirt_z_min)
                    r_lim = r_bot + (r_top - r_bot) * t
                    rad = math.hypot(v.co.x, p.y + dy * ca - dz * sa - 0.01)
                    assert rad <= r_lim - 0.005, (
                        f'{label} {side} clipped skirt at ang={ang:.2f} z={wz:.3f}: rad={rad:.3f} >= {r_lim:.3f} (orig={tuple(round(c, 3) for c in v.co)})'
                    )


def finalize_and_export(parts, pivots, scale_factor, out_name, check_arms=True):
    """Assemble Hips -> Torso/LegL/LegR -> Head/ArmL/ArmR/Cape/Gear, scale, ground, check budgets, export GLB."""
    hips = bpy.data.objects.new('Hips', None)
    bpy.context.collection.objects.link(hips)

    pivot_map = {
        'Torso': pivots['hips'],
        'Head': pivots['neck'],
        'ArmL': pivots['upper_arm.L'],
        'ArmR': pivots['upper_arm.R'],
        'LegL': pivots['thigh.L'],
        'LegR': pivots['thigh.R'],
        'Cape': pivots['neck'] + Vector((0, 0.08, -0.06)),
        'Gear': pivots['hips'] + Vector((0, 0.12, 0.14)),
    }
    for pname, obj in parts.items():
        set_origin(obj, pivot_map[pname])

    torso = parts['Torso']
    for pname in ('Torso', 'LegL', 'LegR'):
        _attach(parts[pname], hips)
    for pname in ('Head', 'ArmL', 'ArmR', 'Cape'):
        if pname in parts:
            _attach(parts[pname], torso)
    if 'Gear' in parts:  # a weapon rides on ArmR, other gear on the torso
        _attach(parts['Gear'], parts['ArmR'] if parts['Gear'].get('attach_arm_r') else torso)

    hips.scale = (scale_factor,) * 3
    bpy.context.view_layer.update()

    min_z = min(_world_min_z(o) for o in parts.values())
    total_tris = sum(_tri_count(o) for o in parts.values())
    hips.location.z -= min_z  # ground at z = 0
    bpy.context.view_layer.update()

    assert total_tris <= MAX_TRIS, f'{out_name} exceeded 15k tris budget: {total_tris}'
    if check_arms:
        for arm_name in ('ArmL', 'ArmR'):
            npoly, arm_min_z = len(parts[arm_name].data.polygons), _world_min_z(parts[arm_name])
            assert npoly >= 60 and arm_min_z < 0.88, f'{out_name} {arm_name} incomplete forearm/hand: polys={npoly}, min_z={arm_min_z:.3f}'

    bpy.ops.object.select_all(action='DESELECT')
    hips.select_set(True)
    for obj in parts.values():
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, out_name),
        export_format='GLB',
        use_selection=True,
        export_apply=False,
        export_yup=True,
        export_materials='EXPORT',
        export_image_format='AUTO',
        export_animations=False,
    )
    print(f'EXPORTED {out_name}: total_tris={total_tris} min_z_shift={-min_z:.4f}')
    return total_tris


def render_preview(glb_name, out_png):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, glb_name))
    scene = bpy.context.scene
    scene.render.engine = 'BLENDER_WORKBENCH'
    scene.display.shading.light = 'STUDIO'
    scene.display.shading.color_type = 'TEXTURE'
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam'))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = Vector((1.15, -2.35, 1.35))
    cam.rotation_euler = (Vector((0, 0, 0.85)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(PREV_DIR, out_png)
    bpy.ops.render.render(write_still=True)
