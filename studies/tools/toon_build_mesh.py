# Blender helpers for the Study #2 builders: atlas material, UV remap, mesh primitives, join, origin, boots.
import bpy
import bmesh
import os
from mathutils import Vector, Euler, Matrix
from toon_build_config import QUAD_MAP, SWATCH_UV, TEX_DIR


def make_atlas_material(name, tex_filename):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    bsdf = nt.nodes.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = 0.85
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(os.path.join(TEX_DIR, tex_filename), check_existing=True)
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


def assign_swatch_uv(obj, swatch):
    """Fold the object's UVs into an atlas box: a SWATCH_UV key or an (ox, oy, sx, sy) tuple."""
    me = obj.data
    if not me.uv_layers:
        me.uv_layers.new(name='UVMap')
    uv_layer = me.uv_layers[0].data
    ox, oy, sx, sy = SWATCH_UV[swatch] if isinstance(swatch, str) else swatch
    for poly in me.polygons:
        for li in poly.loop_indices:
            uv = uv_layer[li].uv
            uv_layer[li].uv = (ox + (uv.x % 1.0) * sx, oy + (uv.y % 1.0) * sy)


def set_single_material(obj, mat):
    obj.data.materials.clear()
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.material_index = 0


def decimate_obj(obj, ratio):
    mod = obj.modifiers.new(name='Dec', type='DECIMATE')
    mod.ratio = ratio
    mod.delimit = {'MATERIAL', 'UV'}
    mod.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)


def transfer_face_normals(head_obj):
    """Smooth anime face cel shading via radial normal edit around the head centre (eyes excluded)."""
    # Delete collapsed eye_trans polygons first: saves ~1210 tris and removes alpha clutter
    et_idxs = {i for i, m in enumerate(head_obj.data.materials) if m and m.name == 'eye_trans'}
    if et_idxs:
        bm = bmesh.new()
        bm.from_mesh(head_obj.data)
        bm.faces.ensure_lookup_table()
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.material_index in et_idxs], context='FACES')
        bm.to_mesh(head_obj.data)
        bm.free()

    # An Empty slightly below the head centre makes RADIAL normals tilt gently upward toward the sun, keeping the face bright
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
    obj.data.transform(obj.matrix_world @ Matrix.Translation(-Vector(world_pt)))
    obj.matrix_world = Matrix.Translation(world_pt)


def recalc_normals_outward(obj):
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(obj.data)
    bm.free()


def _finish_primitive(o, smooth, swatch, mat):
    for p in o.data.polygons:
        p.use_smooth = smooth
    recalc_normals_outward(o)
    assign_swatch_uv(o, swatch)
    if mat:
        set_single_material(o, mat)
    return o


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
    return _finish_primitive(o, False, swatch, mat)


def create_cyl_mesh(name, r1, r2, depth, segs, loc, rot=(0, 0, 0), swatch='gear_a', mat=None, smooth=True):
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r1, radius2=r2, depth=depth, location=loc)
    o = bpy.context.active_object
    o.name = name
    o.rotation_euler = Euler(rot)
    bpy.ops.object.transform_apply(rotation=True)
    return _finish_primitive(o, smooth, swatch, mat)


def create_hollow_skirt_mesh(name, r_bot, r_top, depth, segs, loc, thickness=0.014, swatch='gear_a', mat=None):
    """Closed manifold conical shell: open-ended cone solidified outward, no internal end caps."""
    bpy.ops.mesh.primitive_cone_add(vertices=segs, radius1=r_bot, radius2=r_top, depth=depth, end_fill_type='NOTHING', location=loc)
    o = bpy.context.active_object
    o.name = name
    bpy.ops.object.transform_apply(rotation=True)  # identity, but keeps the vertices bit-identical to the original build
    sol = o.modifiers.new('Sol', 'SOLIDIFY')
    sol.thickness = thickness
    sol.offset = 1.0
    sol.use_rim = True
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=sol.name)
    return _finish_primitive(o, True, swatch, mat)


def join_objects(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    res = bpy.context.active_object
    res.name = name
    return res


def add_cuffed_boots(parts, pivots, mat, shaft_radii, shaft_depth, bevel):
    """Join a boot shaft cylinder and a foot box onto LegL/LegR, centred under each thigh pivot."""
    for side in ('LegL', 'LegR'):
        lp = pivots[f'thigh.{side[-1]}']
        shaft = create_cyl_mesh(f'boot_s_{side}', *shaft_radii, shaft_depth, 10, (lp.x, lp.y, 0.14), swatch='boot', mat=mat)
        foot = create_box_mesh(f'boot_f_{side}', (0.11, 0.27, 0.09), (lp.x, lp.y - 0.075, 0.044), bevel_amt=bevel, swatch='boot', mat=mat)
        parts[side] = join_objects([parts[side], shaft, foot], side)
