"""
Blender procedural anatomical left & right rigged human hand authoring script.
Strictly adheres to:
- Proportional human palm, tapered wrist, metacarpal arch, and 5 articulated fingers per hand
- Anatomically curved natural rest pose hovering over ASDF (left) and JKL; (right)
- CUR-02 Alt A: Independent Thumb_L_* and Thumb_R_* bone chains positioned cleanly over
  left/right Spacebar zones without collapsing into a single thumb target
- Positive non-mirrored vertex geometry (clean outward normals & skin weights in WebGL2)
- 32 deterministic bones with D2 5-color fingertip dorsal indicators & fingernails
- Saves editable .blend source + exports offline CSP-safe glTF 2.0 (.glb) binary.
"""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

SCRIPT_DIR = Path(__file__).resolve().parent

U = 0.01905
DECK_TILT_RAD = math.radians(5.0)
FINGER_SEGMENTS_RADIAL = 12

D2_COLORS_SRGB = {
    "pinky": (0.7686, 0.7098, 0.9922, 1.0),  # #C4B5FD
    "ring": (0.9961, 0.8039, 0.8275, 1.0),   # #FECDD3
    "middle": (0.9961, 0.9412, 0.5412, 1.0), # #FEF08A
    "index": (0.6549, 0.9529, 0.8157, 1.0),  # #A7F3D0
    "thumb": (0.8863, 0.9098, 0.9412, 1.0),  # #E2E8F0
}

FINGER_SPECS = [
    # (suffix, finger_id, zone, left_home_x_u, mcp_dx, mcp_dy, p_len, m_len, d_len, radius)
    # Row 3 ANSI exact centers: A=-5.25u, S=-4.25u, D=-3.25u, F=-2.25u | J=+0.75u, K=+1.75u, L=+2.75u, ;=+3.75u
    ("Pinky", "p", "pinky", -5.25, -0.0015, -0.008, 0.025, 0.017, 0.013, 0.0064),
    ("Ring", "r", "ring", -4.25, -0.0005, 0.000, 0.032, 0.021, 0.015, 0.0072),
    ("Middle", "m", "middle", -3.25, 0.000, 0.003, 0.035, 0.023, 0.016, 0.0076),
    ("Index", "i", "index", -2.25, 0.001, -0.001, 0.031, 0.020, 0.015, 0.0075),
]


def srgb_to_linear(rgba):
    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (conv(rgba[0]), conv(rgba[1]), conv(rgba[2]), rgba[3])


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name: str, rgba_srgb, roughness=0.55, metallic=0.02):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = srgb_to_linear(rgba_srgb)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def append_elliptical_loft(
    bm: bmesh.types.BMesh,
    rings,
    weights_list,
    radial_segments: int,
    mat_index: int,
    vertex_records: list,
):
    """
    Creates smooth connected elliptical cross-section rings and records per-vertex bone weights.
    `rings`: list of (center_vec, tangent_forward, side_axis, normal_up, rx, rz)
    """
    ring_verts = []
    for (center, fwd, right, up, rx, rz), w_map in zip(rings, weights_list):
        loop = []
        for s in range(radial_segments):
            ang = (2.0 * math.pi * s) / radial_segments
            pt = center + right * (math.cos(ang) * rx) + up * (math.sin(ang) * rz)
            v = bm.verts.new(pt)
            vertex_records.append((v, w_map))
            loop.append(v)
        ring_verts.append(loop)

    for r_idx in range(len(ring_verts) - 1):
        r0 = ring_verts[r_idx]
        r1 = ring_verts[r_idx + 1]
        for s in range(radial_segments):
            sn = (s + 1) % radial_segments
            f = bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
            f.material_index = mat_index

    # Cap start and end cleanly
    f_start = bm.faces.new(tuple(reversed(ring_verts[0])))
    f_start.material_index = mat_index
    f_end = bm.faces.new(tuple(ring_verts[-1]))
    f_end.material_index = mat_index


def append_uv_sphere(
    bm: bmesh.types.BMesh,
    center: Vector,
    scale_vec: Vector,
    rot_euler: Euler,
    mat_index: int,
    bone_name: str,
    vertex_records: list,
    u_segs=8,
    v_segs=6,
):
    ret = bmesh.ops.create_uvsphere(bm, u_segments=u_segs, v_segments=v_segs, radius=1.0)
    verts = ret["verts"]
    mat_rot = rot_euler.to_matrix().to_4x4()
    for v in verts:
        p = Vector((v.co.x * scale_vec.x, v.co.y * scale_vec.y, v.co.z * scale_vec.z))
        p = mat_rot @ p + center
        v.co = p
        vertex_records.append((v, {bone_name: 1.0}))
    bm.faces.ensure_lookup_table()
    vert_set = set(verts)
    for f in bm.faces:
        if all(fv in vert_set for fv in f.verts):
            f.material_index = mat_index


def build_single_hand(side: str, col_root, materials: dict):
    """
    Constructs one independent anatomical hand (side = 'L' or 'R') in Blender Z-up coordinates:
    +Y points from user wrist forward toward monitor/top-row,
    +Z points upward above keycaps, +X points right.
    Hover position keeps fingertips ~15mm above ASDF (L) and JKL; (R).
    """
    sign = -1.0 if side == "L" else 1.0
    fid_prefix = "l" if side == "L" else "r"
    arm_name = f"Armature_Hand_{side}"
    arm_data = bpy.data.armatures.new(arm_name)
    arm_obj = bpy.data.objects.new(arm_name, arm_data)
    col_root.objects.link(arm_obj)

    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    # Palm center hovers above home row + front desk edge cleanly (ASDF center=-3.75u, JKL; center=+2.25u)
    home_x = (-3.75 if side == "L" else 2.25) * U
    palm_center_y = -0.072  # 7.2cm toward user from home row center
    wrist_pos = Vector((home_x - sign * 0.006, palm_center_y - 0.044, 0.036))

    b_wrist = eb.new(f"Wrist_{side}")
    b_wrist.head = wrist_pos
    b_wrist.tail = wrist_pos + Vector((sign * 0.004, 0.038, 0.003))

    bone_endpoints = {}

    # 4 Main Finger Bone Chains aligned over A S D F (L) or J K L ; (R)
    for suffix, f_code, zone, l_home_u, dx, dy, p_len, m_len, d_len, rad in FINGER_SPECS:
        key_x = (l_home_u if side == "L" else (-l_home_u - 1.50)) * U
        mcp = Vector((key_x + sign * dx, -0.046 + dy, 0.040))

        # C-curve natural ergonomic typing angles
        dir_prox = Vector((0.0, math.cos(math.radians(-10)), math.sin(math.radians(-10)))).normalized()
        pip = mcp + dir_prox * p_len

        dir_mid = Vector((0.0, math.cos(math.radians(-38)), math.sin(math.radians(-38)))).normalized()
        dip = pip + dir_mid * m_len

        dir_dist = Vector((0.0, math.cos(math.radians(-58)), math.sin(math.radians(-58)))).normalized()
        tip = dip + dir_dist * d_len

        name_mcp = f"{suffix}_{side}_MCP"
        name_pip = f"{suffix}_{side}_PIP"
        name_dip = f"{suffix}_{side}_DIP"

        bmcp = eb.new(name_mcp)
        bmcp.head = mcp
        bmcp.tail = pip
        bmcp.parent = b_wrist

        bpip = eb.new(name_pip)
        bpip.head = pip
        bpip.tail = dip
        bpip.parent = bmcp
        bpip.use_connect = True

        bdip = eb.new(name_dip)
        bdip.head = dip
        bdip.tail = tip
        bdip.parent = bpip
        bdip.use_connect = True

        # Align roll so local +X points cleanly along global +X for uniform Three.js curl
        for bn in (bmcp, bpip, bdip):
            bn.align_roll(Vector((0.0, 0.0, 1.0)))

        bone_endpoints[f"{fid_prefix}{f_code}"] = (name_mcp, name_pip, name_dip, mcp, pip, dip, tip, rad, zone)

    # Independent Thumb Chain (Thumb_{L,R}_{CMC,MCP,IP}) emerging medially clear of the palm over SpaceLeft / SpaceRight
    thumb_cmc = wrist_pos + Vector((-sign * 0.017, 0.024, 0.004))
    dir_t1 = Vector((-sign * 0.24, 0.92, -0.14)).normalized()
    thumb_mcp = thumb_cmc + dir_t1 * 0.024
    dir_t2 = Vector((-sign * 0.16, 0.94, -0.20)).normalized()
    thumb_ip = thumb_mcp + dir_t2 * 0.020
    dir_t3 = Vector((-sign * 0.08, 0.92, -0.26)).normalized()
    thumb_tip = thumb_ip + dir_t3 * 0.017

    t_cmc = eb.new(f"Thumb_{side}_CMC")
    t_cmc.head = thumb_cmc
    t_cmc.tail = thumb_mcp
    t_cmc.parent = b_wrist

    t_mcp = eb.new(f"Thumb_{side}_MCP")
    t_mcp.head = thumb_mcp
    t_mcp.tail = thumb_ip
    t_mcp.parent = t_cmc
    t_mcp.use_connect = True

    t_ip = eb.new(f"Thumb_{side}_IP")
    t_ip.head = thumb_ip
    t_ip.tail = thumb_tip
    t_ip.parent = t_mcp
    t_ip.use_connect = True

    for bn in (t_cmc, t_mcp, t_ip):
        bn.align_roll(Vector((0.0, 0.0, 1.0)))

    bone_endpoints[f"{fid_prefix}t"] = (
        f"Thumb_{side}_CMC",
        f"Thumb_{side}_MCP",
        f"Thumb_{side}_IP",
        thumb_cmc,
        thumb_mcp,
        thumb_ip,
        thumb_tip,
        0.0082,
        "thumb",
    )

    bpy.ops.object.mode_set(mode="OBJECT")

    # Build Anatomical Skinned Mesh with explicit vertex weights
    mesh_name = f"Mesh_Hand_{side}"
    bm = bmesh.new()
    vertex_records = []

    mat_list = [
        materials["skin"],        # 0
        materials["nail"],        # 1
        materials[f"zone_{fid_prefix}p"],  # 2
        materials[f"zone_{fid_prefix}r"],  # 3
        materials[f"zone_{fid_prefix}m"],  # 4
        materials[f"zone_{fid_prefix}i"],  # 5
        materials[f"zone_{fid_prefix}t"],  # 6
    ]
    zone_mat_idx = {
        f"{fid_prefix}p": 2,
        f"{fid_prefix}r": 3,
        f"{fid_prefix}m": 4,
        f"{fid_prefix}i": 5,
        f"{fid_prefix}t": 6,
    }

    # 1. Forearm + Wrist + Sculpted Metacarpal Palm (Lofted Rings bound to Wrist_{side})
    wrist_bone_name = f"Wrist_{side}"
    fwd = Vector((0.0, 1.0, 0.0))
    right = Vector((1.0, 0.0, 0.0))
    up = Vector((0.0, 0.0, 1.0))

    palm_rings = [
        ((wrist_pos + Vector((sign * 0.010, -0.055, -0.004)), fwd, right, up, 0.024, 0.015), {wrist_bone_name: 1.0}),
        ((wrist_pos + Vector((sign * 0.007, -0.025, -0.001)), fwd, right, up, 0.025, 0.0145), {wrist_bone_name: 1.0}),
        ((wrist_pos + Vector((sign * 0.004, 0.000, 0.001)), fwd, right, up, 0.0265, 0.014), {wrist_bone_name: 1.0}),
        ((wrist_pos + Vector((sign * 0.002, 0.022, 0.003)), fwd, right, up, 0.030, 0.013), {wrist_bone_name: 1.0}),
        ((Vector((home_x + sign * 0.004, -0.048, 0.039)), fwd, right, up, 0.032, 0.011), {wrist_bone_name: 1.0}),
    ]
    append_elliptical_loft(
        bm,
        [r[0] for r in palm_rings],
        [r[1] for r in palm_rings],
        18,
        0,
        vertex_records,
    )

    # 2. Five Articulated Fingers with smooth joint crease blending + dorsal zone tip & fingernail
    for fid, (n1, n2, n3, p0, p1, p2, p3, rad, _zone) in bone_endpoints.items():
        seg1_dir = (p1 - p0).normalized()
        seg2_dir = (p2 - p1).normalized()
        seg3_dir = (p3 - p2).normalized()

        def basis_for(d: Vector):
            r = d.cross(Vector((0.0, 0.0, 1.0)))
            if r.length < 1e-4:
                r = Vector((1.0, 0.0, 0.0))
            r.normalize()
            u = r.cross(d).normalized()
            return d, r, u

        d1, r1, u1 = basis_for(seg1_dir)
        d2, r2, u2 = basis_for(seg2_dir)
        d3, r3, u3 = basis_for(seg3_dir)

        finger_rings = [
            ((p0, d1, r1, u1, rad * 1.06, rad * 0.96), {wrist_bone_name: 0.35, n1: 0.65}),
            ((p0.lerp(p1, 0.5), d1, r1, u1, rad * 0.96, rad * 0.88), {n1: 1.0}),
            ((p1, (d1 + d2).normalized(), r1, u1, rad * 0.94, rad * 0.86), {n1: 0.5, n2: 0.5}),
            ((p1.lerp(p2, 0.5), d2, r2, u2, rad * 0.88, rad * 0.80), {n2: 1.0}),
            ((p2, (d2 + d3).normalized(), r2, u2, rad * 0.84, rad * 0.76), {n2: 0.5, n3: 0.5}),
            ((p2.lerp(p3, 0.65), d3, r3, u3, rad * 0.78, rad * 0.70), {n3: 1.0}),
            ((p3, d3, r3, u3, rad * 0.58, rad * 0.52), {n3: 1.0}),
        ]
        append_elliptical_loft(
            bm,
            [r[0] for r in finger_rings],
            [r[1] for r in finger_rings],
            FINGER_SEGMENTS_RADIAL,
            0,
            vertex_records,
        )

        # Anatomically tapered dorsal fingernail plate weighted 100% to distal bone
        nail_center = p2.lerp(p3, 0.68) + u3 * (rad * 0.66)
        nail_euler = Matrix((r3, d3, u3)).transposed().to_euler()
        append_uv_sphere(
            bm,
            nail_center,
            Vector((rad * 0.56, (p3 - p2).length * 0.34, rad * 0.22)),
            nail_euler,
            1,
            n3,
            vertex_records,
        )

        # Subtle D2 5-color distal finger cuff band weighted 100% to PIP/MCP for crisp finger ID
        zone_ring_center = p1.lerp(p2, 0.55) + u2 * (rad * 0.45)
        zone_euler = Matrix((r2, d2, u2)).transposed().to_euler()
        append_uv_sphere(
            bm,
            zone_ring_center,
            Vector((rad * 0.94, rad * 0.52, rad * 0.62)),
            zone_euler,
            zone_mat_idx[fid],
            n2,
            vertex_records,
        )

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.verts.index_update()
    resolved_weights = [(bm_vert.index, weight_map) for bm_vert, weight_map in vertex_records]
    mesh_data = bpy.data.meshes.new(mesh_name)
    bm.to_mesh(mesh_data)
    bm.free()

    for m in mat_list:
        mesh_data.materials.append(m)
    for poly in mesh_data.polygons:
        poly.use_smooth = True

    mesh_obj = bpy.data.objects.new(mesh_name, mesh_data)
    mesh_obj.parent = arm_obj
    col_root.objects.link(mesh_obj)

    # Create vertex groups matching armature bone names and assign normalized weights
    vgroups = {bone.name: mesh_obj.vertex_groups.new(name=bone.name) for bone in arm_data.bones}
    for v_index, weight_map in resolved_weights:
        for b_name, w_val in weight_map.items():
            if b_name in vgroups and w_val > 0.0:
                vgroups[b_name].add([v_index], w_val, "REPLACE")

    arm_mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
    arm_mod.object = arm_obj
    return arm_obj


def build_hands():
    clear_scene()
    scene = bpy.context.scene
    col_root = scene.collection

    hands_root = bpy.data.objects.new("Hands_Root", None)
    col_root.objects.link(hands_root)

    materials = {
        "skin": make_mat("Mat_Hand_Skin", (0.85, 0.76, 0.69, 1.0), roughness=0.56, metallic=0.02),
        "nail": make_mat("Mat_Hand_Nail", (0.95, 0.92, 0.89, 1.0), roughness=0.25, metallic=0.02),
    }

    for side_prefix in ("l", "r"):
        for code, zone in (("p", "pinky"), ("r", "ring"), ("m", "middle"), ("i", "index"), ("t", "thumb")):
            fid = f"{side_prefix}{code}"
            materials[f"zone_{fid}"] = make_mat(
                f"Mat_ZoneRing_{fid}",
                D2_COLORS_SRGB[zone],
                roughness=0.36,
                metallic=0.05,
            )

    arm_l = build_single_hand("L", col_root, materials)
    arm_r = build_single_hand("R", col_root, materials)
    arm_l.parent = hands_root
    arm_r.parent = hands_root

    blend_out = SCRIPT_DIR / "hands_ergonomic_rig.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))

    glb_out = SCRIPT_DIR.parent.parent / "public" / "models" / "hands_ergonomic_rig.glb"
    glb_out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_out),
        export_format="GLB",
        export_apply=False,
        export_skins=True,
        export_all_influences=False,
        export_def_bones=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )
    print(f"Saved {blend_out} and exported {glb_out} ({glb_out.stat().st_size} bytes)")


if __name__ == "__main__":
    build_hands()
