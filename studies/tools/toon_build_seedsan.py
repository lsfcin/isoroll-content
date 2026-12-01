# Seed-san base for the Study #2 builders: import, relaxed arm pose, wear clean-up, per-bone split, head prep.
import bpy
import bmesh
import math
from mathutils import Vector, Euler
from toon_build_config import RAW_SEED
from toon_build_mesh import make_atlas_material, decimate_obj, remap_uvs_to_quads, set_single_material, transfer_face_normals

PART_ROOTS = {'upper_arm.L': 'ArmL', 'upper_arm.R': 'ArmR', 'thigh.L': 'LegL', 'thigh.R': 'LegR'}
PIVOT_BONES = ['hips', 'neck', 'upper_arm.L', 'upper_arm.R', 'thigh.L', 'thigh.R', 'hand.L', 'hand.R']
# Forearm twist, fingers/palms and heels must never fall through to Torso
MUST_NOT_TORSO = {
    'forearm.twist.L': 'ArmL', 'palm.01.L': 'ArmL', 'f_index.01.L': 'ArmL',
    'forearm.twist.R': 'ArmR', 'palm.01.R': 'ArmR', 'f_index.01.R': 'ArmR',
    'heel.L': 'LegL', 'heel.R': 'LegR',
}
KEEP_MATS = {'body_bake', 'body_nm', 'huku_bake'}


def _build_bone_part_map(arm):
    """Map every bone to Torso/ArmL/ArmR/LegL/LegR by the first part root among its ancestors."""
    part_map = {}
    for b in arm.data.bones:
        cur, assigned = b, 'Torso'
        while cur is not None:
            if cur.name in PART_ROOTS:
                assigned = PART_ROOTS[cur.name]
                break
            cur = cur.parent
        part_map[b.name] = assigned
    return part_map


def _dominant_bones(wear):
    """Name of the heaviest vertex group of every wear vertex."""
    vg_names = {g.index: g.name for g in wear.vertex_groups}
    dominant = []
    for v in wear.data.vertices:
        best_w, best_name = -1.0, ''
        for g in v.groups:
            if g.weight > best_w:
                best_w, best_name = g.weight, vg_names.get(g.group, '')
        dominant.append(best_name)
    return dominant


def _face_part(face, v_part):
    counts = {}
    for v in face.verts:
        counts[v_part[v.index]] = counts.get(v_part[v.index], 0) + 1
    return max(counts.items(), key=lambda kv: kv[1])[0]


def _relax_arms(arm, arm_drop_deg):
    """Drop arms from the 45deg A-pose around local Z (not Y roll) with a subtle forward elbow bend."""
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


def _bake_pose(arm):
    """Apply the armature modifier on every mesh and detach them."""
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        bpy.context.view_layer.objects.active = o
        if o.data.shape_keys:
            o.shape_key_clear()
        for m in list(o.modifiers):
            if m.type == 'ARMATURE':
                bpy.ops.object.modifier_apply(modifier=m.name)
        o.parent = None


def _strip_wear(wear, bone_to_part, trim_pants_below_z, strip_face_fn):
    """Delete cyber/backpack clutter and the faces the character's strip rules ask for (arms are never clipped)."""
    v_part = [bone_to_part.get(n, 'Torso') for n in _dominant_bones(wear)]
    mat_names = [m.name if m else '' for m in wear.data.materials]
    keep_idxs = {i for i, n in enumerate(mat_names) if n in KEEP_MATS}
    huku_idxs = {i for i, n in enumerate(mat_names) if n == 'huku_bake'}
    bm = bmesh.new()
    bm.from_mesh(wear.data)
    bm.faces.ensure_lookup_table()
    del_faces = []
    for f in bm.faces:
        if f.material_index not in keep_idxs:
            del_faces.append(f)
            continue
        face_part = _face_part(f, v_part)
        center = sum((v.co for v in f.verts), Vector((0, 0, 0))) / len(f.verts)
        if trim_pants_below_z is not None and f.material_index in huku_idxs and center.z < trim_pants_below_z and face_part not in ('ArmL', 'ArmR'):
            del_faces.append(f)
        elif strip_face_fn is not None and strip_face_fn(center, mat_names[f.material_index], face_part):
            del_faces.append(f)
    if del_faces:
        bmesh.ops.delete(bm, geom=del_faces, context='FACES')
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(wear.data)
    bm.free()


def load_posed_seedsan(arm_drop_deg=32.0, trim_pants_below_z=None, strip_face_fn=None):
    """Import Seed-san, relax the arms, bake the pose, strip the wear; returns (posed pivots, bone_to_part)."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=RAW_SEED)
    for name in ['Icosphere', 'robo_arm']:
        o = bpy.data.objects.get(name)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)

    arm = bpy.data.objects['Armature']
    bone_to_part = _build_bone_part_map(arm)
    _relax_arms(arm, arm_drop_deg)
    _bake_pose(arm)
    _strip_wear(bpy.data.objects['wear'], bone_to_part, trim_pants_below_z, strip_face_fn)

    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode='POSE')
    pivots = {n: arm.matrix_world @ arm.pose.bones[n].head for n in PIVOT_BONES if n in arm.pose.bones}
    bpy.ops.object.mode_set(mode='OBJECT')
    bpy.data.objects.remove(arm, do_unlink=True)

    hl, hr = pivots['hand.L'], pivots['hand.R']
    assert 0.16 <= hl.x <= 0.30 and hl.z < 0.84, f'hand.L not relaxed: {hl}'
    assert -0.30 <= hr.x <= -0.16 and hr.z < 0.84, f'hand.R not relaxed: {hr}'
    return pivots, bone_to_part


def prepare_seedsan(mat_name, tex_name, pre_edit=None, **load_kwargs):
    """Load the posed base, build the atlas material, decimate head/hair/wear, smooth face normals, remap UVs.

    pre_edit(head, hair, wear) runs before decimation (character-specific reshaping).
    Returns (pivots, bone_to_part, mat, head, hair, wear).
    """
    pivots, bone_to_part = load_posed_seedsan(**load_kwargs)
    mat = make_atlas_material(mat_name, tex_name)
    head, hair, wear = (bpy.data.objects[n] for n in ('head', 'hair', 'wear'))
    if pre_edit:
        pre_edit(head, hair, wear)
    # Decimate BEFORE transferring face normals so custom normals never get scrambled
    decimate_obj(head, 0.45)
    decimate_obj(hair, 0.28)
    decimate_obj(wear, 0.34)
    bpy.data.objects.remove(bpy.data.objects['hair_tail'], do_unlink=True)
    transfer_face_normals(head)
    for o in (head, hair, wear):
        remap_uvs_to_quads(o)
        set_single_material(o, mat)
    return pivots, bone_to_part, mat, head, hair, wear


def split_wear_into_parts(wear, bone_to_part):
    """Split the wear mesh into Torso, ArmL, ArmR, LegL, LegR by each face's majority bone part."""
    v_dom = _dominant_bones(wear)
    v_part = [bone_to_part.get(name, 'Torso') for name in v_dom]
    for i, name in enumerate(v_dom):
        if name in MUST_NOT_TORSO:
            assert v_part[i] == MUST_NOT_TORSO[name], f'Misassigned {name} -> {v_part[i]}'

    parts = {}
    for pname in ['Torso', 'ArmL', 'ArmR', 'LegL', 'LegR']:
        dup = wear.copy()
        dup.data = wear.data.copy()
        bpy.context.collection.objects.link(dup)
        bm = bmesh.new()
        bm.from_mesh(dup.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if _face_part(f, v_part) != pname], context='FACES')
        loose_verts = [v for v in bm.verts if not v.link_faces]
        if loose_verts:
            bmesh.ops.delete(bm, geom=loose_verts, context='VERTS')
        bm.to_mesh(dup.data)
        bm.free()
        dup.name = pname
        parts[pname] = dup

    bpy.data.objects.remove(wear, do_unlink=True)
    return parts
