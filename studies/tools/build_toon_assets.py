"""Build 4 reference-matched stylized GLB characters in Blender 5.0.1 (<15k tris, Data-Transferred face normals, articulated parts)."""
import bpy
import bmesh
import math
import os
import time
from mathutils import Vector, Euler, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
# raw_bases/ is local-only (gitignored): licensed Seed-san base + previews. See studies/CONTEXT.md.
RAW_SEED = os.path.join(HERE, 'raw_bases', 'Seed-san.glb')
OUT_DIR = os.path.join(HERE, '..', 'study-toon-assets')
TEX_DIR = os.path.join(OUT_DIR, 'textures')
PREV_DIR = os.path.join(HERE, 'raw_bases', 'previews')
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(PREV_DIR, exist_ok=True)

# Quadrant mappings in Blender UV space (u: left->right, v: bottom->top)
QUAD_MAP = {
    'body_bake': (0.0, 0.5, 0.5, 0.5),
    'body_nm': (0.0, 0.5, 0.5, 0.5),
    'eye': (0.5, 0.5, 0.5, 0.5),
    'eye_trans': (0.5, 0.5, 0.5, 0.5),
    'hair': (0.0, 0.0, 0.5, 0.5),
    'huku_bake': (0.5, 0.0, 0.5, 0.5),
}

SWATCH_UV = {
    'gear_a': (0.87, 0.35, 0.11, 0.13),
    'gear_b': (0.87, 0.19, 0.11, 0.12),
    'trim': (0.87, 0.095, 0.11, 0.06),
    'boot': (0.87, 0.015, 0.11, 0.055),
    'hair': (0.08, 0.12, 0.34, 0.30),
    'skin': (0.05, 0.55, 0.12, 0.12),
}


def make_atlas_material(name, tex_filename):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.85
    tex = nt.nodes.new('ShaderNodeTexImage')
    img = bpy.data.images.load(os.path.join(TEX_DIR, tex_filename), check_existing=True)
    tex.image = img
    nt.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    nt.links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    nt.links.new(bsdf.outputs['BSDF'], out.inputs['Surface'])
    return mat


def remap_uvs_to_quads(obj):
    me = obj.data
    if not me.uv_layers:
        return
    uv_layer = me.uv_layers[0].data
    mats = [m.name if m else '' for m in me.materials]
    for poly in me.polygons:
        mname = mats[poly.material_index] if poly.material_index < len(mats) else 'huku_bake'
        ox, oy, sx, sy = QUAD_MAP.get(mname, QUAD_MAP['huku_bake'])
        for li in poly.loop_indices:
            uv = uv_layer[li].uv
            u = max(0.002, min(0.998, uv.x))
            v = max(0.002, min(0.998, uv.y))
            uv_layer[li].uv = (ox + u * sx, oy + v * sy)


def assign_swatch_uv(obj, swatch_key):
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name='UVMap')
    uv_layer = me.uv_layers[0].data
    ox, oy, sx, sy = SWATCH_UV[swatch_key]
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv = uv_layer[li].uv
            u = (uv.x % 1.0)
            v = (uv.y % 1.0)
            uv_layer[li].uv = (ox + u * sx, oy + v * sy)


def set_single_material(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.material_index = 0


def decimate_obj(obj, ratio):
    if ratio >= 0.99:
        return
    mod = obj.modifiers.new(name='Dec', type='DECIMATE')
    mod.ratio = ratio
    mod.delimit = {'MATERIAL', 'UV'}
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def transfer_face_normals(head_obj):
    """Smooth anime face cel shading via radial normal edit around head center (excludes eyes/mouth)."""
    # Delete collapsed eye_trans polygons first to save ~1210 tris and remove alpha clutter
    et_idxs = {i for i, m in enumerate(head_obj.data.materials) if m and m.name == 'eye_trans'}
    if et_idxs:
        bm = bmesh.new()
        bm.from_mesh(head_obj.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in et_idxs], context='FACES')
        bm.to_mesh(head_obj.data)
        bm.free()

    # Create an Empty slightly lower at head center so RADIAL normals tilt gently upward toward sun, keeping face bright
    coords = [head_obj.matrix_world @ v.co for v in head_obj.data.vertices]
    center = sum(coords, Vector((0, 0, 0))) / max(1, len(coords))
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=center + Vector((0, 0.02, -0.055)))
    target_empty = bpy.context.active_object

    skin_vg = head_obj.vertex_groups.new(name='face_normal_mask')
    eye_indices = {i for i, m in enumerate(head_obj.data.materials) if m and 'eye' in m.name}
    skin_verts = set()
    for p in head_obj.data.polygons:
        if p.material_index not in eye_indices:
            skin_verts.update(p.vertices)
    if skin_verts:
        skin_vg.add(list(skin_verts), 1.0, 'REPLACE')

    for p in head_obj.data.polygons:
        p.use_smooth = True

    mod = head_obj.modifiers.new(name='FaceNormals', type='NORMAL_EDIT')
    mod.mode = 'RADIAL'
    mod.target = target_empty
    mod.vertex_group = skin_vg.name
    mod.mix_factor = 0.72

    bpy.context.view_layer.objects.active = head_obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(target_empty, do_unlink=True)


def set_origin(obj, world_pt):
    mat = Matrix.Translation(-Vector(world_pt))
    obj.data.transform(obj.matrix_world @ mat)
    obj.matrix_world = Matrix.Translation(world_pt)


def recalc_normals_outward(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def create_box_mesh(name, size, loc, rot=(0, 0, 0), bevel_amt=0.012, swatch='gear_a', mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.scale = size
    o.rotation_euler = Euler(rot)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel_amt > 0:
        b = o.modifiers.new('Bev', 'BEVEL')
        b.width = bevel_amt
        b.segments = 2
        bpy.ops.object.modifier_apply(modifier=b.name)
    for p in o.data.polygons:
        p.use_smooth = False
    recalc_normals_outward(o)
    assign_swatch_uv(o, swatch)
    if mat:
        set_single_material(o, mat)
    return o


def create_cyl_mesh(name, r1, r2, depth, segs, loc, rot=(0, 0, 0), swatch='gear_a', mat=None, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r1, radius2=r2, depth=depth, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = Euler(rot)
    bpy.ops.object.transform_apply(rotation=True)
    for p in o.data.polygons:
        p.use_smooth = smooth
    recalc_normals_outward(o)
    assign_swatch_uv(o, swatch)
    if mat:
        set_single_material(o, mat)
    return o


def create_hollow_skirt_mesh(name, r_bot, r_top, depth, segs, loc, thickness=0.014, rot=(0, 0, 0), swatch='gear_a', mat=None, smooth=True):
    """Create a closed manifold conical shell (open ends solidified outward) with zero internal end-caps."""
    bpy.ops.mesh.primitive_cone_add(
        vertices=segs, radius1=r_bot, radius2=r_top, depth=depth,
        end_fill_type='NOTHING', location=loc
    )
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = Euler(rot)
    bpy.ops.object.transform_apply(rotation=True)
    sol = o.modifiers.new('Sol', 'SOLIDIFY')
    sol.thickness = thickness
    sol.offset = 1.0
    sol.use_rim = True
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=sol.name)
    for p in o.data.polygons:
        p.use_smooth = smooth
    recalc_normals_outward(o)
    assign_swatch_uv(o, swatch)
    if mat:
        set_single_material(o, mat)
    return o


def join_objects(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    return res


def _build_bone_part_map(arm):
    """Map every bone in the armature to Torso/ArmL/ArmR/LegL/LegR via parent ancestry."""
    part_map = {}
    for b in arm.data.bones:
        cur = b
        assigned = 'Torso'
        while cur is not None:
            if cur.name == 'upper_arm.L':
                assigned = 'ArmL'
                break
            if cur.name == 'upper_arm.R':
                assigned = 'ArmR'
                break
            if cur.name == 'thigh.L':
                assigned = 'LegL'
                break
            if cur.name == 'thigh.R':
                assigned = 'LegR'
                break
            cur = cur.parent
        part_map[b.name] = assigned
    return part_map


def load_posed_seedsan(arm_drop_deg=32.0, trim_pants_below_z=None, strip_face_fn=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=RAW_SEED)

    for name in ['Icosphere', 'robo_arm']:
        o = bpy.data.objects.get(name)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)

    arm = bpy.data.objects['Armature']
    bone_to_part = _build_bone_part_map(arm)
    pivots = {}
    for bname in ['hips', 'neck', 'upper_arm.L', 'upper_arm.R', 'thigh.L', 'thigh.R', 'hand.L', 'hand.R']:
        b = arm.data.bones.get(bname)
        if b:
            pivots[bname] = Vector(b.head_local)

    # Relax arms down from 45deg A-pose around local Z (not Y roll!) with subtle forward elbow bend
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    for side, z_sgn in [('L', -1.0), ('R', 1.0)]:
        pb = arm.pose.bones.get(f'upper_arm.{side}')
        if pb:
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = Euler((math.radians(4.0), 0.0, math.radians(arm_drop_deg * z_sgn)))
        fa = arm.pose.bones.get(f'forearm.{side}')
        if fa:
            fa.rotation_mode = 'XYZ'
            fa.rotation_euler = Euler((math.radians(16.0), 0.0, 0.0))
    bpy.ops.object.mode_set(mode='OBJECT')

    # Apply armature transforms on all meshes
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in meshes:
        bpy.context.view_layer.objects.active = o
        if o.data.shape_keys:
            o.shape_key_clear()
        for m in list(o.modifiers):
            if m.type == 'ARMATURE':
                bpy.ops.object.modifier_apply(modifier=m.name)
        o.parent = None

    wear = bpy.data.objects['wear']

    # Compute per-vertex dominant part BEFORE stripping so arms are never clipped by Z-bands
    vg_names = {g.index: g.name for g in wear.vertex_groups}
    v_part_pre = []
    for v in wear.data.vertices:
        best_w, best_name = -1.0, ''
        for g in v.groups:
            if g.weight > best_w:
                best_w = g.weight
                best_name = vg_names.get(g.group, '')
        v_part_pre.append(bone_to_part.get(best_name, 'Torso'))

    # Clean cyber/backpack clutter + occluded inner faces from wear
    keep_mats = {'body_bake', 'body_nm', 'huku_bake'}
    keep_idxs = {i for i, m in enumerate(wear.data.materials) if m and m.name in keep_mats}
    mat_names = [m.name if m else '' for m in wear.data.materials]
    bm = bmesh.new()
    bm.from_mesh(wear.data)
    bm.faces.ensure_lookup_table()
    huku_idxs = {i for i, m in enumerate(wear.data.materials) if m and m.name == 'huku_bake'}
    del_faces = []
    for f in bm.faces:
        if f.material_index not in keep_idxs:
            del_faces.append(f)
            continue
        counts = {}
        for v in f.verts:
            p = v_part_pre[v.index]
            counts[p] = counts.get(p, 0) + 1
        face_part = max(counts.items(), key=lambda kv: kv[1])[0]
        center = sum((v.co for v in f.verts), Vector((0, 0, 0))) / len(f.verts)
        if trim_pants_below_z is not None and f.material_index in huku_idxs and center.z < trim_pants_below_z and face_part not in ('ArmL', 'ArmR'):
            del_faces.append(f)
            continue
        if strip_face_fn is not None:
            mname = mat_names[f.material_index] if f.material_index < len(mat_names) else ''
            if strip_face_fn(center, mname, face_part):
                del_faces.append(f)
    if del_faces:
        bmesh.ops.delete(bm, geom=del_faces, context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(wear.data)
    bm.free()

    # Update posed pivots from armature and verify relaxed arm pose
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    for bname in list(pivots.keys()):
        pb = arm.pose.bones.get(bname)
        if pb:
            pivots[bname] = arm.matrix_world @ pb.head
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.data.objects.remove(arm, do_unlink=True)

    hl, hr = pivots['hand.L'], pivots['hand.R']
    assert 0.16 <= hl.x <= 0.30 and hl.z < 0.84, f'hand.L not relaxed: {hl}'
    assert -0.30 <= hr.x <= -0.16 and hr.z < 0.84, f'hand.R not relaxed: {hr}'
    return pivots, bone_to_part


def split_wear_into_parts(wear, pivots, bone_to_part):
    """Split Seed-san wear mesh into Torso, ArmL, ArmR, LegL, LegR using complete bone ancestry."""
    vg_names = {g.index: g.name for g in wear.vertex_groups}

    def dominant_group(v):
        best_w = -1.0
        best_name = ''
        for g in v.groups:
            if g.weight > best_w:
                best_w = g.weight
                best_name = vg_names.get(g.group, '')
        return best_name

    v_dom = [dominant_group(v) for v in wear.data.vertices]
    v_part = [bone_to_part.get(name, 'Torso') for name in v_dom]

    # Regression check: forearm twist, fingers/palms, and heels must NEVER fall through to Torso
    must_not_torso = {
        'forearm.twist.L': 'ArmL', 'palm.01.L': 'ArmL', 'f_index.01.L': 'ArmL',
        'forearm.twist.R': 'ArmR', 'palm.01.R': 'ArmR', 'f_index.01.R': 'ArmR',
        'heel.L': 'LegL', 'heel.R': 'LegR',
    }
    for i, name in enumerate(v_dom):
        if name in must_not_torso:
            assert v_part[i] == must_not_torso[name], f'Misassigned {name} -> {v_part[i]}'

    parts = {}
    for pname in ['Torso', 'ArmL', 'ArmR', 'LegL', 'LegR']:
        dup = wear.copy()
        dup.data = wear.data.copy()
        bpy.context.collection.objects.link(dup)
        bm = bmesh.new()
        bm.from_mesh(dup.data)
        bm.faces.ensure_lookup_table()
        del_faces = []
        for f in bm.faces:
            counts = {}
            for v in f.verts:
                p = v_part[v.index]
                counts[p] = counts.get(p, 0) + 1
            winner = max(counts.items(), key=lambda kv: kv[1])[0]
            if winner != pname:
                del_faces.append(f)
        bmesh.ops.delete(bm, geom=del_faces, context='FACES')
        loose_verts = [v for v in bm.verts if not v.link_faces]
        if loose_verts:
            bmesh.ops.delete(bm, geom=loose_verts, context='VERTS')
        bm.to_mesh(dup.data)
        bm.free()
        dup.name = pname
        parts[pname] = dup

    bpy.data.objects.remove(wear, do_unlink=True)
    return parts


def finalize_and_export(parts_dict, pivots, scale_factor, out_name):
    """Assemble Hips -> Torso/LegL/LegR -> Head/ArmL/ArmR/Cape/Gear, scale, verify <15k tris, export GLB."""
    hips = bpy.data.objects.new('Hips', None)
    bpy.context.collection.objects.link(hips)
    hips.location = (0, 0, 0)

    # Set pivots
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
    for pname, obj in parts_dict.items():
        if obj is None:
            continue
        if pname in pivot_map:
            set_origin(obj, pivot_map[pname])

    # Parent hierarchy
    for pname in ['Torso', 'LegL', 'LegR']:
        if parts_dict.get(pname):
            obj = parts_dict[pname]
            obj.parent = hips
            obj.matrix_parent_inverse = hips.matrix_world.inverted()

    torso = parts_dict['Torso']
    for pname in ['Head', 'ArmL', 'ArmR', 'Cape']:
        if parts_dict.get(pname):
            obj = parts_dict[pname]
            obj.parent = torso
            obj.matrix_parent_inverse = torso.matrix_world.inverted()

    # Gear attaches to ArmR if flagged weapon, else Torso
    if parts_dict.get('Gear'):
        g = parts_dict['Gear']
        parent_obj = parts_dict.get('ArmR') if g.get('attach_arm_r') else torso
        g.parent = parent_obj
        g.matrix_parent_inverse = parent_obj.matrix_world.inverted()

    hips.scale = (scale_factor, scale_factor, scale_factor)
    bpy.context.view_layer.update()

    # Ground at z = 0
    min_z = 999.0
    total_tris = 0
    for obj in parts_dict.values():
        if obj and obj.type == 'MESH':
            total_tris += sum(max(0, len(p.vertices) - 2) for p in obj.data.polygons)
            for v in obj.data.vertices:
                wz = (obj.matrix_world @ v.co).z
                if wz < min_z:
                    min_z = wz
    hips.location.z -= min_z
    bpy.context.view_layer.update()

    assert total_tris <= 15000, f'{out_name} exceeded 15k tris budget: {total_tris}'
    if out_name != 'char-sentinel.glb':
        for arm_name in ('ArmL', 'ArmR'):
            aobj = parts_dict[arm_name]
            npoly = len(aobj.data.polygons)
            arm_min_z = min((aobj.matrix_world @ v.co).z for v in aobj.data.vertices)
            assert npoly >= 60 and arm_min_z < 0.88, (
                f'{out_name} {arm_name} incomplete forearm/hand: polys={npoly}, min_z={arm_min_z:.3f}'
            )

    # Select hierarchy & export
    bpy.ops.object.select_all(action='DESELECT')
    hips.select_set(True)
    for obj in parts_dict.values():
        if obj:
            obj.select_set(True)

    out_path = os.path.join(OUT_DIR, out_name)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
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
    cam_data = bpy.data.cameras.new('Cam')
    cam = bpy.data.objects.new('Cam', cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.location = Vector((1.15, -2.35, 1.35))
    cam.rotation_euler = (Vector((0, 0, 0.85)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(PREV_DIR, out_png)
    bpy.ops.render.render(write_still=True)


def assert_no_skirt_clipping(leg_objs, thigh_pivots, skirt_z_min, skirt_z_max, r_bot, r_top, swing_rad, label):
    """Verify geometrically that swinging legs stay strictly inside the skirt/chiton cone."""
    for side, obj in leg_objs:
        p = thigh_pivots[side]
        for ang in (-swing_rad, 0.0, swing_rad):
            ca, sa = math.cos(ang), math.sin(ang)
            for v in obj.data.vertices:
                dx = v.co.x - p.x
                dy = v.co.y - p.y
                dz = v.co.z - p.z
                ry = dy * ca - dz * sa
                rz = dy * sa + dz * ca
                wx = p.x + dx
                wy = p.y + ry
                wz = p.z + rz
                if skirt_z_min + 0.01 <= wz <= skirt_z_max - 0.01:
                    t = (wz - skirt_z_min) / max(1e-5, skirt_z_max - skirt_z_min)
                    r_lim = r_bot + (r_top - r_bot) * t
                    rad = math.hypot(wx, wy - 0.01)
                    assert rad <= r_lim - 0.005, (
                        f'{label} {side} clipped skirt at ang={ang:.2f} z={wz:.3f}: rad={rad:.3f} >= {r_lim:.3f} (orig={tuple(round(c,3) for c in v.co)})'
                    )


# ==============================================================================
# 1. ORBITALS CHARACTER (cyan topknot bun + cream top + yellow/teal mega-pack)
# ==============================================================================
def build_orbitals():
    t0 = time.perf_counter()
    pivots, bone_to_part = load_posed_seedsan(
        arm_drop_deg=32.0,
        strip_face_fn=lambda c, _m, part: (part not in ('ArmL', 'ArmR') and c.z < 0.22 and abs(c.x) > 0.03),
    )
    mat = make_atlas_material('mat_orbitals', 'char-orbitals.png')
    head = bpy.data.objects['head']
    hair = bpy.data.objects['hair']
    hair_tail = bpy.data.objects['hair_tail']
    wear = bpy.data.objects['wear']

    # Decimate BEFORE transferring face normals so custom normals never get scrambled
    decimate_obj(head, 0.45)
    decimate_obj(hair, 0.28)
    decimate_obj(wear, 0.34)
    bpy.data.objects.remove(hair_tail, do_unlink=True)
    transfer_face_normals(head)

    for o in [head, hair, wear]:
        remap_uvs_to_quads(o)
        set_single_material(o, mat)

    # Stylized sculpted Orbitals topknot bun + swept locks (anti-sphere silhouette)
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
    parts = split_wear_into_parts(wear, pivots, bone_to_part)
    parts['Head'] = head_grp

    # Stylized cuffed boots on LegL/LegR
    for side in ('LegL', 'LegR'):
        lp = pivots[f'thigh.{side[-1]}']
        shaft = create_cyl_mesh(f'boot_s_{side}', 0.058, 0.064, 0.25, 10, (lp.x, lp.y, 0.14), swatch='boot', mat=mat)
        foot = create_box_mesh(f'boot_f_{side}', (0.11, 0.27, 0.09), (lp.x, lp.y - 0.075, 0.044), bevel_amt=0.018, swatch='boot', mat=mat)
        parts[side] = join_objects([parts[side], shaft, foot], side)

    # Oversized Orbitals chamfered yellow-ochre + teal industrial backpack (non-coplanar offsets)
    bp_main = create_box_mesh('bp_main', (0.34, 0.22, 0.42), (0.0, 0.22, 1.12), bevel_amt=0.025, swatch='gear_a', mat=mat)
    bp_top = create_box_mesh('bp_top', (0.28, 0.16, 0.11), (0.0, 0.21, 1.395), bevel_amt=0.018, swatch='gear_b', mat=mat)
    bp_vent = create_box_mesh('bp_vent', (0.20, 0.08, 0.18), (0.0, 0.355, 1.10), bevel_amt=0.012, swatch='gear_b', mat=mat)
    bp_can_l = create_cyl_mesh('bp_cl', 0.042, 0.042, 0.30, 10, (0.205, 0.22, 1.12), swatch='trim', mat=mat)
    bp_can_r = create_cyl_mesh('bp_cr', 0.042, 0.042, 0.30, 10, (-0.205, 0.22, 1.12), swatch='trim', mat=mat)
    parts['Gear'] = join_objects([bp_main, bp_top, bp_vent, bp_can_l, bp_can_r], 'Gear')

    tris = finalize_and_export(parts, pivots, scale_factor=1.06, out_name='char-orbitals.glb')
    print(f'ORBITALS_BUILD_TIME_S={time.perf_counter() - t0:.2f} TRIS={tris}')


# ==============================================================================
# 2. FRIEREN CHARACTER (pointed elf ears, silver twin-tails, white+gold mantle, staff)
# ==============================================================================
def build_frieren():
    t0 = time.perf_counter()
    def strip_frieren(c, mname, part):
        if part in ('ArmL', 'ArmR'):
            return False
        if c.z < 0.21 and abs(c.x) > 0.03:
            return True
        if mname == 'huku_bake' and c.z < 0.90:
            return True
        if 0.56 < c.z < 0.90:
            return True
        if 1.16 < c.z < 1.23 and abs(c.x) < 0.09 and part == 'Torso':
            return True
        return False

    pivots, bone_to_part = load_posed_seedsan(arm_drop_deg=32.0, strip_face_fn=strip_frieren)
    mat = make_atlas_material('mat_frieren', 'char-frieren.png')
    head = bpy.data.objects['head']
    hair = bpy.data.objects['hair']
    hair_tail = bpy.data.objects['hair_tail']
    wear = bpy.data.objects['wear']

    # Pull ear tips outward into pointed anime elf ears before transferring normals
    for v in head.data.vertices:
        if 1.36 < v.co.z < 1.48 and abs(v.co.x) > 0.088 and -0.02 < v.co.y < 0.05:
            sgn = 1.0 if v.co.x > 0 else -1.0
            reach = max(0.0, (abs(v.co.x) - 0.088) / 0.025)
            v.co.x += sgn * 0.075 * min(1.0, reach)
            v.co.z += 0.022 * min(1.0, reach)
            v.co.y += 0.015 * min(1.0, reach)

    decimate_obj(head, 0.45)
    decimate_obj(hair, 0.28)
    decimate_obj(wear, 0.34)
    bpy.data.objects.remove(hair_tail, do_unlink=True)
    transfer_face_normals(head)

    for o in [head, hair, wear]:
        remap_uvs_to_quads(o)
        set_single_material(o, mat)

    # Frieren twin-tails (wide top -> tapered tip) + red teardrop earrings
    extras = [head, hair]
    for sgn in (-1.0, 1.0):
        ear = create_cyl_mesh(f'earring_{sgn}', 0.014, 0.004, 0.042, 8, (sgn * 0.118, 0.015, 1.37), swatch='trim', mat=mat)
        tail1 = create_cyl_mesh(f'tail_{sgn}', 0.018, 0.052, 0.42, 10, (sgn * 0.145, 0.085, 1.24), rot=(0.18, sgn * -0.22, 0), swatch='hair', mat=mat)
        tie = create_cyl_mesh(f'tie_{sgn}', 0.024, 0.024, 0.028, 8, (sgn * 0.115, 0.065, 1.43), rot=(0.2, sgn * -0.4, 0), swatch='trim', mat=mat)
        extras.extend([ear, tail1, tie])

    parts = split_wear_into_parts(wear, pivots, bone_to_part)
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
    for side in ('LegL', 'LegR'):
        lp = pivots[f'thigh.{side[-1]}']
        shaft = create_cyl_mesh(f'boot_s_{side}', 0.055, 0.060, 0.24, 10, (lp.x, lp.y, 0.14), swatch='boot', mat=mat)
        foot = create_box_mesh(f'boot_f_{side}', (0.11, 0.27, 0.09), (lp.x, lp.y - 0.075, 0.044), bevel_amt=0.016, swatch='boot', mat=mat)
        parts[side] = join_objects([parts[side], shaft, foot], side)

    assert_no_skirt_clipping(
        [('L', parts['LegL']), ('R', parts['LegR'])],
        {'L': pivots['thigh.L'], 'R': pivots['thigh.R']},
        0.53, 0.89, 0.295, 0.135, 0.34, 'Frieren'
    )

    # Arcane staff in ArmR (angled slightly outward so it clears flared skirt)
    hr = pivots['hand.R']
    shaft = create_cyl_mesh('staff', 0.016, 0.014, 1.22, 8, (hr.x - 0.03, hr.y - 0.03, hr.z + 0.12), rot=(0.14, -0.08, 0), swatch='boot', mat=mat)
    ring = create_cyl_mesh('staff_ring', 0.085, 0.085, 0.03, 12, (hr.x - 0.07, hr.y - 0.11, hr.z + 0.66), rot=(1.57, -0.08, 0), swatch='trim', mat=mat)
    gem = create_cyl_mesh('staff_gem', 0.032, 0.005, 0.075, 6, (hr.x - 0.07, hr.y - 0.11, hr.z + 0.66), rot=(0.14, -0.08, 0), swatch='gear_b', mat=mat)
    gear = join_objects([shaft, ring, gem], 'Gear')
    gear['attach_arm_r'] = True
    parts['Gear'] = gear

    tris = finalize_and_export(parts, pivots, scale_factor=1.04, out_name='char-frieren.glb')
    print(f'FRIEREN_BUILD_TIME_S={time.perf_counter() - t0:.2f} TRIS={tris}')


# ==============================================================================
# 3. HADES CHARACTER (heroic 1:6.2 proportions, spiky raven hair, crimson chiton + gold pauldron + blade)
# ==============================================================================
def build_hades():
    t0 = time.perf_counter()
    def strip_hades(c, _m, part):
        if part in ('ArmL', 'ArmR'):
            return False
        if 0.58 < c.z < 0.90:
            return True
        if 0.09 < c.z < 0.31 and abs(c.x) > 0.03:
            return True
        return False

    pivots, bone_to_part = load_posed_seedsan(arm_drop_deg=32.0, trim_pants_below_z=0.90, strip_face_fn=strip_hades)
    mat = make_atlas_material('mat_hades', 'char-hades.png')
    head = bpy.data.objects['head']
    hair = bpy.data.objects['hair']
    hair_tail = bpy.data.objects['hair_tail']
    wear = bpy.data.objects['wear']

    # Heroic upper-body broadening (+18% shoulder/chest X)
    for v in wear.data.vertices:
        if v.co.z > 0.92:
            t = min(1.0, (v.co.z - 0.92) / 0.34)
            v.co.x *= 1.0 + 0.16 * t
            v.co.y *= 1.0 + 0.06 * t

    decimate_obj(head, 0.45)
    decimate_obj(hair, 0.28)
    decimate_obj(wear, 0.34)
    bpy.data.objects.remove(hair_tail, do_unlink=True)
    transfer_face_normals(head)

    for o in [head, hair, wear]:
        remap_uvs_to_quads(o)
        set_single_material(o, mat)

    # Spiky Zagreus hair flares swept backward (not vertical devil horns) + crimson-gold laurel crown
    spikes = [head, hair]
    for ang, tilt, sx, sy, sz in [
        (0.0, -0.78, 0.0, 0.09, 1.56),
        (0.55, -0.74, 0.08, 0.06, 1.54),
        (-0.55, -0.74, -0.08, 0.06, 1.54),
        (1.05, -0.70, 0.11, 0.01, 1.52),
        (-1.05, -0.70, -0.11, 0.01, 1.52),
    ]:
        sp = create_cyl_mesh('spike', 0.042, 0.002, 0.16, 6, (sx, sy, sz), rot=(tilt, ang, 0), swatch='hair', mat=mat)
        spikes.append(sp)
    laurel = create_cyl_mesh('laurel', 0.105, 0.105, 0.026, 14, (0.0, 0.01, 1.50), rot=(-0.15, 0, 0), swatch='trim', mat=mat)
    spikes.append(laurel)

    parts = split_wear_into_parts(wear, pivots, bone_to_part)
    parts['Head'] = join_objects(spikes, 'Head')

    # Solidified Greek chiton skirt + angled gold pauldron + chest brooch + dark greaves
    chiton = create_hollow_skirt_mesh('chiton', 0.260, 0.145, 0.32, 16, (0.0, 0.01, 0.72), thickness=0.014, swatch='gear_a', mat=mat)
    pauldron = create_box_mesh('pauldron', (0.15, 0.16, 0.09), (0.19, 0.01, 1.26), rot=(0.12, -0.35, 0.15), bevel_amt=0.02, swatch='trim', mat=mat)
    brooch = create_cyl_mesh('brooch', 0.042, 0.042, 0.028, 10, (0.09, -0.115, 1.22), rot=(1.57, 0, 0), swatch='trim', mat=mat)
    parts['Torso'] = join_objects([parts['Torso'], chiton, pauldron, brooch], 'Torso')

    cape = create_box_mesh('tatter_cape', (0.28, 0.04, 0.46), (-0.06, 0.145, 0.98), rot=(0.18, 0.0, 0.12), bevel_amt=0.01, swatch='gear_b', mat=mat)
    parts['Cape'] = cape

    for side, sgn in [('LegL', 1.0), ('LegR', -1.0)]:
        lp = pivots[f'thigh.{side[-1]}']
        greave = create_cyl_mesh(f'greave_{side}', 0.056, 0.044, 0.28, 10, (lp.x, lp.y, 0.20), swatch='boot', mat=mat)
        parts[side] = join_objects([parts[side], greave], side)

    assert_no_skirt_clipping(
        [('L', parts['LegL']), ('R', parts['LegR'])],
        {'L': pivots['thigh.L'], 'R': pivots['thigh.R']},
        0.56, 0.88, 0.260, 0.145, 0.38, 'Hades'
    )

    # Stygian Blade in ArmR (grip nestled in right palm, angled slightly outward so blade clears chiton)
    hr = pivots['hand.R']
    hilt = create_cyl_mesh('hilt', 0.018, 0.018, 0.24, 8, (hr.x + 0.025, hr.y - 0.06, hr.z - 0.01), rot=(1.15, -0.15, 0), swatch='trim', mat=mat)
    guard = create_box_mesh('guard', (0.14, 0.03, 0.04), (hr.x + 0.005, hr.y - 0.16, hr.z + 0.05), rot=(1.15, -0.15, 0), bevel_amt=0.006, swatch='trim', mat=mat)
    blade = create_box_mesh('blade', (0.075, 0.024, 0.72), (hr.x - 0.045, hr.y - 0.48, hr.z + 0.19), rot=(1.15, -0.15, 0), bevel_amt=0.005, swatch='gear_a', mat=mat)
    gear = join_objects([hilt, guard, blade], 'Gear')
    gear['attach_arm_r'] = True
    parts['Gear'] = gear

    tris = finalize_and_export(parts, pivots, scale_factor=1.14, out_name='char-hades.glb')
    print(f'HADES_BUILD_TIME_S={time.perf_counter() - t0:.2f} TRIS={tris}')


# ==============================================================================
# 4. SENTINEL 2ND-ASSET PROOF (timed! stylized chamfered runic construct)
# ==============================================================================
def build_sentinel():
    t0 = time.perf_counter()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = make_atlas_material('mat_sentinel', 'char-sentinel.png')

    # Sentinel UV swatches: primary=(0..0.5, 0.5..1.0), crimson=(0..0.5, 0..0.5), gold=(0.5..1.0, 0.5..1.0), core=(0.5..1.0, 0..0.5)
    def sent_uv(obj, box):
        me = obj.data
        if not me.uv_layers:
            me.uv_layers.new(name='UVMap')
        uv_layer = me.uv_layers[0].data
        ox, oy, sx, sy = box
        for p in me.polygons:
            for li in p.loop_indices:
                uv = uv_layer[li].uv
                uv_layer[li].uv = (ox + (uv.x % 1.0) * sx, oy + (uv.y % 1.0) * sy)

    PRIM = (0.04, 0.54, 0.42, 0.42)
    CRIM = (0.04, 0.04, 0.42, 0.42)
    GOLD = (0.54, 0.54, 0.42, 0.42)
    CORE = (0.56, 0.06, 0.36, 0.36)

    def mk_box(name, size, loc, rot=(0, 0, 0), bev=0.024, uv=PRIM):
        o = create_box_mesh(name, size, loc, rot, bev, 'gear_a', mat)
        sent_uv(o, uv)
        return o

    def mk_cyl(name, r1, r2, h, seg, loc, rot=(0, 0, 0), uv=PRIM):
        o = create_cyl_mesh(name, r1, r2, h, seg, loc, rot, 'gear_a', mat, smooth=False)
        sent_uv(o, uv)
        return o

    chest = mk_box('chest', (0.52, 0.38, 0.52), (0, 0, 0.96), bev=0.035, uv=PRIM)
    waist = mk_box('waist', (0.34, 0.28, 0.22), (0, 0, 0.64), bev=0.02, uv=GOLD)
    core = mk_cyl('core', 0.09, 0.09, 0.06, 8, (0, -0.20, 0.96), rot=(1.57, 0, 0), uv=CORE)
    torso = join_objects([chest, waist, core], 'Torso')

    helm = mk_box('helm', (0.30, 0.28, 0.30), (0, 0, 1.38), bev=0.03, uv=PRIM)
    crest = mk_box('crest', (0.08, 0.34, 0.14), (0, 0.02, 1.54), bev=0.015, uv=GOLD)
    visor = mk_box('visor', (0.24, 0.06, 0.06), (0, -0.14, 1.38), bev=0.008, uv=CORE)
    horn_l = mk_cyl('hl', 0.045, 0.005, 0.22, 6, (0.16, 0, 1.54), rot=(0.1, -0.35, 0), uv=GOLD)
    horn_r = mk_cyl('hr', 0.045, 0.005, 0.22, 6, (-0.16, 0, 1.54), rot=(0.1, 0.35, 0), uv=GOLD)
    head = join_objects([helm, crest, visor, horn_l, horn_r], 'Head')

    arm_l = join_objects([
        mk_box('pl', (0.24, 0.28, 0.22), (0.38, 0, 1.12), rot=(0, -0.2, 0), bev=0.025, uv=CRIM),
        mk_box('fl', (0.15, 0.16, 0.38), (0.39, -0.04, 0.78), bev=0.02, uv=PRIM),
    ], 'ArmL')
    arm_r = join_objects([
        mk_box('pr', (0.24, 0.28, 0.22), (-0.38, 0, 1.12), rot=(0, 0.2, 0), bev=0.025, uv=CRIM),
        mk_box('fr', (0.15, 0.16, 0.38), (-0.39, -0.04, 0.78), bev=0.02, uv=PRIM),
    ], 'ArmR')
    leg_l = mk_box('LegL', (0.18, 0.22, 0.50), (0.16, 0, 0.26), bev=0.022, uv=PRIM)
    leg_r = mk_box('LegR', (0.18, 0.22, 0.50), (-0.16, 0, 0.26), bev=0.022, uv=PRIM)

    pivots = {
        'hips': Vector((0, 0, 0.54)),
        'neck': Vector((0, 0, 1.24)),
        'upper_arm.L': Vector((0.36, 0, 1.12)),
        'upper_arm.R': Vector((-0.36, 0, 1.12)),
        'thigh.L': Vector((0.16, 0, 0.50)),
        'thigh.R': Vector((-0.16, 0, 0.50)),
    }
    tris = finalize_and_export(
        {'Torso': torso, 'Head': head, 'ArmL': arm_l, 'ArmR': arm_r, 'LegL': leg_l, 'LegR': leg_r},
        pivots, scale_factor=1.15, out_name='char-sentinel.glb'
    )
    elapsed = time.perf_counter() - t0
    print(f'SENTINEL_BUILD_TIME_S={elapsed:.2f} TRIS={tris}')


if __name__ == '__main__':
    build_orbitals()
    build_frieren()
    build_hades()
    build_sentinel()

    for name in ['char-orbitals', 'char-frieren', 'char-hades', 'char-sentinel']:
        render_preview(f'{name}.glb', f'{name}.png')
