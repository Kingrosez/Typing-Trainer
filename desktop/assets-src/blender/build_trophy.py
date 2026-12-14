"""
Blender 5.3 procedural construction script for Typing Trainer's stylized 3D Mastery Trophy.
Outputs:
  - Editable source: desktop/assets-src/blender/trophy_mastery.blend
  - CSP-safe glTF 2.0 binary: desktop/public/models/trophy_mastery.glb

Features:
  - Turned double-walled goblet bowl with rolled rim lip & lower molding ring
  - Fluted/stepped turned stem column with dual accent torus collars
  - Beveled stepped pedestal base with angled front engraving plaque
  - Symmetrical sculpted curved tubular handles
  - Elevated 5-pointed beveled star crest & tilted orbital halo ring
  - Clean PBR metallic materials (tinted dynamically per tier at runtime)
  - Embedded glTF animation clips: 'IdleRotate' and 'CelebrateBounce'
  - Zero Draco, zero KTX2, zero external URIs.
"""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_material(name, base_color, metallic=0.0, roughness=0.5, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def lathe_profile(name, profile_rz, segments=48):
    """Creates a smooth revolved solid/shell mesh from (radius, z) points."""
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r <= 1e-5:
            v_center = bm.verts.new((0.0, 0.0, z))
            rings.append([v_center])
        else:
            ring = []
            for i in range(segments):
                ang = (2.0 * math.pi * i) / segments
                ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
            rings.append(ring)

    for a_idx in range(len(rings) - 1):
        ra = rings[a_idx]
        rb = rings[a_idx + 1]
        if len(ra) == 1 and len(rb) > 1:
            vc = ra[0]
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((vc, rb[ni], rb[i]))
        elif len(ra) > 1 and len(rb) == 1:
            vc = rb[0]
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((ra[i], ra[ni], vc))
        elif len(ra) > 1 and len(rb) > 1:
            for i in range(segments):
                ni = (i + 1) % segments
                bm.faces.new((ra[i], ra[ni], rb[ni], rb[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def create_star_mesh(name, outer_r=0.022, inner_r=0.0095, depth=0.0065, points=5):
    """Creates a crisp beveled 3D 5-pointed crest star facing +Y/-Y."""
    bm = bmesh.new()
    front_ring = []
    back_ring = []
    for i in range(points * 2):
        ang = math.pi * 0.5 + (math.pi * i) / points
        r = outer_r if i % 2 == 0 else inner_r
        x = r * math.cos(ang)
        z = r * math.sin(ang)
        front_ring.append(bm.verts.new((x, -depth * 0.35, z)))
        back_ring.append(bm.verts.new((x, depth * 0.35, z)))

    fc = bm.verts.new((0.0, -depth * 0.72, 0.0))
    bc = bm.verts.new((0.0, depth * 0.72, 0.0))
    n = points * 2
    for i in range(n):
        ni = (i + 1) % n
        bm.faces.new((fc, front_ring[ni], front_ring[i]))
        bm.faces.new((bc, back_ring[i], back_ring[ni]))
        bm.faces.new((front_ring[i], front_ring[ni], back_ring[ni], back_ring[i]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = False
    return mesh


def create_curved_handle(name, side_sign, mat):
    """Creates a smooth sculpted bezier handle arching from upper cup shoulder to waist collar."""
    curve_data = bpy.data.curves.new(name=f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 16
    curve_data.bevel_depth = 0.0044
    curve_data.bevel_resolution = 8
    curve_data.use_fill_caps = True

    spline = curve_data.splines.new("BEZIER")
    pts = [
        (side_sign * 0.044, 0.0, 0.149),
        (side_sign * 0.072, 0.0, 0.147),
        (side_sign * 0.075, 0.0, 0.105),
        (side_sign * 0.029, 0.0, 0.095),
    ]
    spline.bezier_points.add(len(pts) - 1)
    for idx, p in enumerate(pts):
        bp = spline.bezier_points[idx]
        bp.co = Vector(p)
        bp.handle_left_type = "AUTO"
        bp.handle_right_type = "AUTO"

    curve_obj = bpy.data.objects.new(name, curve_data)
    bpy.context.scene.collection.objects.link(curve_obj)
    bpy.ops.object.select_all(action="DESELECT")
    curve_obj.select_set(True)
    bpy.context.view_layer.objects.active = curve_obj
    bpy.ops.object.convert(target="MESH")
    mesh_obj = bpy.context.view_layer.objects.active
    mesh_obj.data.materials.append(mat)
    for poly in mesh_obj.data.polygons:
        poly.use_smooth = True
    return mesh_obj


def add_beveled_box(name, size_xyz, location_xyz, bevel_width, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location_xyz)
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.scale = size_xyz
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bev = obj.modifiers.new(name="Bevel", type="BEVEL")
    bev.width = bevel_width
    bev.segments = 3
    bev.limit_method = "ANGLE"
    bpy.ops.object.modifier_apply(modifier=bev.name)
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def set_linear_or_bezier(action):
    # Blender 5.x stores layered actions via channelbags; handle both safely
    if hasattr(action, "fcurves") and len(action.fcurves) > 0:
        for fc in action.fcurves:
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
        return
    if hasattr(action, "layers"):
        for layer in action.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    for fc in cb.fcurves:
                        for kp in fc.keyframe_points:
                            kp.interpolation = "BEZIER"


def push_action_to_nla(obj, action, track_name):
    if obj.animation_data is None:
        obj.animation_data_create()
    track = obj.animation_data.nla_tracks.new()
    track.name = track_name
    start_frame = int(action.frame_range[0])
    track.strips.new(name=track_name, start=start_frame, action=action)


def build_trophy():
    clear_scene()
    scene = bpy.context.scene
    scene.render.fps = 30
    col_root = scene.collection

    # Default polished Gold PBR material palette (runtime dynamically tints metal/accent per tier)
    mat_metal = make_pbr_material("Mat_Trophy_Metal", (0.96, 0.74, 0.24), metallic=0.94, roughness=0.16)
    mat_accent = make_pbr_material(
        "Mat_Trophy_Accent",
        (1.0, 0.87, 0.48),
        metallic=0.90,
        roughness=0.12,
        emission=(1.0, 0.82, 0.32),
        emission_strength=0.15,
    )
    mat_base = make_pbr_material("Mat_Trophy_Base", (0.09, 0.11, 0.16), metallic=0.35, roughness=0.28)
    mat_plaque = make_pbr_material("Mat_Trophy_Plaque", (0.95, 0.80, 0.38), metallic=0.92, roughness=0.20)

    root = bpy.data.objects.new("Trophy_Root", None)
    col_root.objects.link(root)

    assembly = bpy.data.objects.new("Trophy_Assembly", None)
    assembly.parent = root
    col_root.objects.link(assembly)

    # 1. Stepped chamfered obsidian pedestal base + collar
    base_lower = add_beveled_box("Trophy_Base_Lower", (0.104, 0.104, 0.026), (0.0, 0.0, 0.013), 0.004, mat_base)
    base_lower.parent = assembly

    base_upper = add_beveled_box("Trophy_Base_Upper", (0.084, 0.084, 0.012), (0.0, 0.0, 0.032), 0.0025, mat_base)
    base_upper.parent = assembly

    # Front brushed engraving plaque (sits on -Y front face in Blender -> +Z front in glTF Y-up)
    plaque = add_beveled_box("Trophy_Plaque", (0.056, 0.003, 0.014), (0.0, -0.0525, 0.0135), 0.0008, mat_plaque)
    plaque.parent = assembly

    # Gold base trim ring
    trim_profile = [
        (0.036, 0.038),
        (0.037, 0.041),
        (0.032, 0.044),
        (0.025, 0.045),
    ]
    trim_mesh = lathe_profile("Mesh_Trophy_BaseTrim", trim_profile, segments=48)
    trim_obj = bpy.data.objects.new("Trophy_BaseTrim", trim_mesh)
    trim_obj.parent = assembly
    trim_obj.data.materials.append(mat_accent)
    col_root.objects.link(trim_obj)

    # 2. Sculpted turned stem column with double torus molding collars
    stem_profile = [
        (0.0, 0.044),
        (0.025, 0.044),
        (0.023, 0.050),
        (0.013, 0.056),
        (0.011, 0.066),
        (0.019, 0.071),
        (0.019, 0.075),
        (0.0115, 0.080),
        (0.0155, 0.089),
        (0.029, 0.095),
        (0.0, 0.095),
    ]
    stem_mesh = lathe_profile("Mesh_Trophy_Stem", stem_profile, segments=48)
    stem_obj = bpy.data.objects.new("Trophy_Stem", stem_mesh)
    stem_obj.parent = assembly
    stem_obj.data.materials.append(mat_metal)
    col_root.objects.link(stem_obj)

    # 3. Double-walled flared goblet cup bowl with rolled rim
    cup_profile = [
        (0.0, 0.094),
        (0.028, 0.094),
        (0.035, 0.104),
        (0.039, 0.118),
        (0.042, 0.138),
        (0.047, 0.156),
        (0.055, 0.172),
        (0.0585, 0.177),  # rolled outer lip
        (0.0565, 0.181),
        (0.0515, 0.180),  # rolled inner lip
        (0.047, 0.168),
        (0.039, 0.145),
        (0.031, 0.118),
        (0.018, 0.106),
        (0.0, 0.104),
    ]
    cup_mesh = lathe_profile("Mesh_Trophy_Cup", cup_profile, segments=64)
    cup_obj = bpy.data.objects.new("Trophy_Cup", cup_mesh)
    cup_obj.parent = assembly
    cup_obj.data.materials.append(mat_metal)
    col_root.objects.link(cup_obj)

    # Accent molding band around cup belly
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64,
        minor_segments=16,
        major_radius=0.0418,
        minor_radius=0.0024,
        location=(0.0, 0.0, 0.134),
    )
    band_obj = bpy.context.view_layer.objects.active
    band_obj.name = "Trophy_CupBand"
    band_obj.parent = assembly
    band_obj.data.materials.append(mat_accent)
    for poly in band_obj.data.polygons:
        poly.use_smooth = True

    # 4. Twin symmetrical curved handles
    handle_l = create_curved_handle("Trophy_Handle_L", -1.0, mat_accent)
    handle_l.parent = assembly
    handle_r = create_curved_handle("Trophy_Handle_R", 1.0, mat_accent)
    handle_r.parent = assembly

    # 5. Orbital halo ring + floating beveled 5-pointed star crest
    bpy.ops.mesh.primitive_torus_add(
        major_segments=64,
        minor_segments=14,
        major_radius=0.034,
        minor_radius=0.0019,
        location=(0.0, 0.0, 0.208),
        rotation=(math.radians(74.0), math.radians(14.0), 0.0),
    )
    halo_obj = bpy.context.view_layer.objects.active
    halo_obj.name = "Trophy_HaloRing"
    halo_obj.parent = assembly
    halo_obj.data.materials.append(mat_accent)
    for poly in halo_obj.data.polygons:
        poly.use_smooth = True

    star_mesh = create_star_mesh("Mesh_Trophy_CrestStar", outer_r=0.021, inner_r=0.009, depth=0.0068, points=5)
    star_obj = bpy.data.objects.new("Trophy_CrestStar", star_mesh)
    star_obj.parent = assembly
    star_obj.location = (0.0, 0.0, 0.208)
    star_obj.data.materials.append(mat_accent)
    col_root.objects.link(star_obj)

    # 6. Embedded glTF animations on Trophy_Assembly + Trophy_CrestStar
    assembly.rotation_mode = "XYZ"
    halo_obj.rotation_mode = "XYZ"
    star_obj.rotation_mode = "XYZ"

    # Clip 1: IdleRotate (frames 1..181 @ 30fps = 6.0s smooth loop)
    act_idle = bpy.data.actions.new(name="IdleRotate")
    assembly.animation_data_create()
    assembly.animation_data.action = act_idle
    assembly.rotation_euler = (0.0, 0.0, 0.0)
    assembly.location = (0.0, 0.0, 0.0)
    assembly.scale = (1.0, 1.0, 1.0)
    assembly.keyframe_insert(data_path="rotation_euler", frame=1)
    assembly.keyframe_insert(data_path="location", frame=1)
    assembly.rotation_euler = (0.0, 0.0, math.pi)
    assembly.location = (0.0, 0.0, 0.004)
    assembly.keyframe_insert(data_path="rotation_euler", frame=91)
    assembly.keyframe_insert(data_path="location", frame=91)
    assembly.rotation_euler = (0.0, 0.0, math.pi * 2.0)
    assembly.location = (0.0, 0.0, 0.0)
    assembly.keyframe_insert(data_path="rotation_euler", frame=181)
    assembly.keyframe_insert(data_path="location", frame=181)
    set_linear_or_bezier(act_idle)
    push_action_to_nla(assembly, act_idle, "IdleRotate")
    assembly.animation_data.action = None

    # Clip 2: CelebrateBounce (frames 1..49 @ 30fps = 1.6s energetic spin + hop)
    act_celebrate = bpy.data.actions.new(name="CelebrateBounce")
    assembly.animation_data.action = act_celebrate
    keyframes = [
        (1, (0.0, 0.0, 0.0), (0.0, 0.0, 0.0), (1.0, 1.0, 1.0)),
        (8, (0.0, 0.0, -0.004), (0.0, 0.0, math.radians(30.0)), (1.04, 1.04, 0.94)),
        (20, (0.0, 0.0, 0.022), (0.0, 0.0, math.radians(180.0)), (0.98, 0.98, 1.06)),
        (34, (0.0, 0.0, 0.004), (0.0, 0.0, math.radians(320.0)), (1.03, 1.03, 0.98)),
        (49, (0.0, 0.0, 0.0), (0.0, 0.0, math.radians(360.0)), (1.0, 1.0, 1.0)),
    ]
    for f, loc, rot, scl in keyframes:
        assembly.location = loc
        assembly.rotation_euler = rot
        assembly.scale = scl
        assembly.keyframe_insert(data_path="location", frame=f)
        assembly.keyframe_insert(data_path="rotation_euler", frame=f)
        assembly.keyframe_insert(data_path="scale", frame=f)
    set_linear_or_bezier(act_celebrate)
    push_action_to_nla(assembly, act_celebrate, "CelebrateBounce")
    assembly.animation_data.action = None

    # Reset object transforms to neutral rest pose before export
    assembly.location = (0.0, 0.0, 0.0)
    assembly.rotation_euler = (0.0, 0.0, 0.0)
    assembly.scale = (1.0, 1.0, 1.0)

    scene.frame_set(1)
    blend_out = SCRIPT_DIR / "trophy_mastery.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))

    glb_out = SCRIPT_DIR.parent.parent / "public" / "models" / "trophy_mastery.glb"
    glb_out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_out),
        export_format="GLB",
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
        export_animations=True,
        export_animation_mode="NLA_TRACKS",
        export_draco_mesh_compression_enable=False,
    )
    print(f"Saved {blend_out} and exported {glb_out} ({glb_out.stat().st_size} bytes)")


if __name__ == "__main__":
    build_trophy()
