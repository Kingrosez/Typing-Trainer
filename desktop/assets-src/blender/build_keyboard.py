"""
Blender procedural construction script for Typing Trainer's custom 3D Pastel Mechanical Keyboard.
Strictly adheres to:
- CUR-03 Bundle 1: 60-key compact en-US ANSI matrix (15.0u wide, Esc at Row 1 Col 1)
- Physical keycap addressing via DOM KeyboardEvent.code node names
- DSA uniform profile concave keycaps with F & J tactile homing ridges
- Canonical D2 5-color material zone slots
- Exact Cherry MX key pitch (1u = 0.01905 m), 5 deg typing deck angle
- Saves editable .blend source + exports offline CSP-safe glTF 2.0 (.glb) binary.
"""

import math
import os
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

SCRIPT_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(SCRIPT_DIR))
import generate_legend_atlas as atlas_gen  # noqa: E402

U = 0.01905  # 19.05 mm standard mechanical switch pitch
GAP = 0.00125  # Inter-keycap gap
ROW_CENTER_Y = [0.0]  # placeholder
DECK_TILT_RAD = math.radians(5.0)  # Tilts top rows slightly higher than front row

# Canonical CUR-03 Bundle 1 60-key matrix matching fingerPalette.ts verbatim
KEY_ROWS = [
    [
        ("Escape", 1.0, "pinky"),
        ("Digit1", 1.0, "pinky"),
        ("Digit2", 1.0, "ring"),
        ("Digit3", 1.0, "middle"),
        ("Digit4", 1.0, "index"),
        ("Digit5", 1.0, "index"),
        ("Digit6", 1.0, "index"),
        ("Digit7", 1.0, "index"),
        ("Digit8", 1.0, "middle"),
        ("Digit9", 1.0, "ring"),
        ("Digit0", 1.0, "pinky"),
        ("Minus", 1.0, "pinky"),
        ("Equal", 1.0, "pinky"),
        ("Backspace", 2.0, "pinky"),
    ],
    [
        ("Tab", 1.5, "pinky"),
        ("KeyQ", 1.0, "pinky"),
        ("KeyW", 1.0, "ring"),
        ("KeyE", 1.0, "middle"),
        ("KeyR", 1.0, "index"),
        ("KeyT", 1.0, "index"),
        ("KeyY", 1.0, "index"),
        ("KeyU", 1.0, "index"),
        ("KeyI", 1.0, "middle"),
        ("KeyO", 1.0, "ring"),
        ("KeyP", 1.0, "pinky"),
        ("BracketLeft", 1.0, "pinky"),
        ("BracketRight", 1.0, "pinky"),
        ("Backslash", 1.5, "pinky"),
    ],
    [
        ("CapsLock", 1.75, "pinky"),
        ("KeyA", 1.0, "pinky"),
        ("KeyS", 1.0, "ring"),
        ("KeyD", 1.0, "middle"),
        ("KeyF", 1.0, "index"),
        ("KeyG", 1.0, "index"),
        ("KeyH", 1.0, "index"),
        ("KeyJ", 1.0, "index"),
        ("KeyK", 1.0, "middle"),
        ("KeyL", 1.0, "ring"),
        ("Semicolon", 1.0, "pinky"),
        ("Quote", 1.0, "pinky"),
        ("Enter", 2.25, "pinky"),
    ],
    [
        ("ShiftLeft", 2.25, "pinky"),
        ("KeyZ", 1.0, "pinky"),
        ("KeyX", 1.0, "ring"),
        ("KeyC", 1.0, "middle"),
        ("KeyV", 1.0, "index"),
        ("KeyB", 1.0, "index"),
        ("KeyN", 1.0, "index"),
        ("KeyM", 1.0, "index"),
        ("Comma", 1.0, "middle"),
        ("Period", 1.0, "ring"),
        ("Slash", 1.0, "pinky"),
        ("ShiftRight", 2.75, "pinky"),
    ],
    [
        ("ControlLeft", 1.25, "pinky"),
        ("MetaLeft", 1.25, "pinky"),
        ("AltLeft", 1.25, "thumb"),
        ("Space", 6.25, "thumb"),
        ("AltRight", 1.25, "thumb"),
        ("Fn", 1.25, "pinky"),
        ("ControlRight", 2.5, "pinky"),
    ],
]

D2_COLORS_SRGB = {
    "pinky": (0.7686, 0.7098, 0.9922, 1.0),  # #C4B5FD
    "ring": (0.9961, 0.8039, 0.8275, 1.0),   # #FECDD3
    "middle": (0.9961, 0.9412, 0.5412, 1.0), # #FEF08A
    "index": (0.6549, 0.9529, 0.8157, 1.0),  # #A7F3D0
    "thumb": (0.8863, 0.9098, 0.9412, 1.0),  # #E2E8F0
}


def srgb_to_linear(rgba):
    def conv(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    return (conv(rgba[0]), conv(rgba[1]), conv(rgba[2]), rgba[3])


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_principled_material(name: str, rgba_srgb, roughness=0.45, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = srgb_to_linear(rgba_srgb)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def make_legend_material(atlas_image):
    mat = bpy.data.materials.new(name="Mat_KeyLegendAtlas")
    mat.use_nodes = True
    if hasattr(mat, "blend_method"):
        mat.blend_method = "BLEND"
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1.0, 1.0, 1.0, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.55
    bsdf.inputs["Metallic"].default_value = 0.0

    tex_node = nt.nodes.new("ShaderNodeTexImage")
    tex_node.image = atlas_image
    tex_node.extension = "CLIP"
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_node.outputs["Alpha"], bsdf.inputs["Alpha"])
    return mat


def create_dsa_keycap_mesh(name: str, width_u: float, depth_u: float = 1.0):
    """Creates a clean beveled DSA uniform keycap mesh in Blender Z-up local space."""
    w_bot = width_u * U - GAP
    d_bot = depth_u * U - GAP
    inset = 0.0022
    w_top = w_bot - inset * 2.0
    d_top = d_bot - inset * 2.0
    height = 0.0080

    bm = bmesh.new()
    # Grid of vertices on top & bottom for smooth spherical DSA concave dish
    nx, ny = 4, 4
    top_grid = []
    bot_grid = []

    for iy in range(ny + 1):
        ty = (iy / ny) * 2.0 - 1.0  # -1..+1
        t_row = []
        b_row = []
        for ix in range(nx + 1):
            tx = (ix / nx) * 2.0 - 1.0
            # Dish sag strongest at center, 0 at perimeter
            radial2 = max(0.0, (1.0 - tx * tx) * (1.0 - ty * ty))
            dish = -0.00055 * radial2
            v_top = bm.verts.new((tx * w_top * 0.5, ty * d_top * 0.5, height + dish))
            v_bot = bm.verts.new((tx * w_bot * 0.5, ty * d_bot * 0.5, 0.0))
            t_row.append(v_top)
            b_row.append(v_bot)
        top_grid.append(t_row)
        bot_grid.append(b_row)

    bm.verts.ensure_lookup_table()

    # Top face quads
    for iy in range(ny):
        for ix in range(nx):
            bm.faces.new((
                top_grid[iy][ix],
                top_grid[iy][ix + 1],
                top_grid[iy + 1][ix + 1],
                top_grid[iy + 1][ix],
            ))

    # Perimeter skirt quads linking bottom border to top border
    ring_top = (
        top_grid[0][:]
        + [top_grid[iy][nx] for iy in range(1, ny + 1)]
        + [top_grid[ny][ix] for ix in range(nx - 1, -1, -1)]
        + [top_grid[iy][0] for iy in range(ny - 1, 0, -1)]
    )
    ring_bot = (
        bot_grid[0][:]
        + [bot_grid[iy][nx] for iy in range(1, ny + 1)]
        + [bot_grid[ny][ix] for ix in range(nx - 1, -1, -1)]
        + [bot_grid[iy][0] for iy in range(ny - 1, 0, -1)]
    )

    count = len(ring_top)
    for i in range(count):
        j = (i + 1) % count
        bm.faces.new((ring_bot[i], ring_bot[j], ring_top[j], ring_top[i]))

    # Edge bevel on top rim & corners for soft pastel highlights
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    sharp_edges = [e for e in bm.edges if e.calc_face_angle(0.0) > math.radians(32)]
    if sharp_edges:
        bmesh.ops.bevel(
            bm,
            geom=sharp_edges,
            offset=0.00055,
            segments=2,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    return mesh


def create_legend_plane_mesh(name: str, width_u: float, cell_index: int):
    w_top = (width_u * U - GAP) - 0.0048
    d_top = (1.0 * U - GAP) - 0.0048
    z_pos = 0.00782  # Floats cleanly above concave dish center without z-fighting

    cols = 8
    col = cell_index % cols
    row = cell_index // cols
    # UV V=0 is bottom in glTF / Blender image space
    u0 = col / cols
    u1 = (col + 1) / cols
    v_top = 1.0 - (row / cols)
    v_bot = 1.0 - ((row + 1) / cols)

    bm = bmesh.new()
    v0 = bm.verts.new((-w_top * 0.5, -d_top * 0.5, z_pos))
    v1 = bm.verts.new((w_top * 0.5, -d_top * 0.5, z_pos))
    v2 = bm.verts.new((w_top * 0.5, d_top * 0.5, z_pos))
    v3 = bm.verts.new((-w_top * 0.5, d_top * 0.5, z_pos))
    face = bm.faces.new((v0, v1, v2, v3))

    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(u0, v_bot), (u1, v_bot), (u1, v_top), (u0, v_top)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def create_homing_ridge_mesh(name: str):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(0.0076, 0.0011, 0.00065), verts=bm.verts)
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.00018, segments=2, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return mesh


def create_chamfered_box(name: str, sx: float, sy: float, sz: float, bevel_offset: float):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel_offset > 0:
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel_offset, segments=2, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = True
    return mesh


def build_keyboard():
    clear_scene()
    atlas_path = SCRIPT_DIR / "textures" / "key_legends_atlas.png"
    try:
        atlas_gen.build_atlas(atlas_path)
    except ModuleNotFoundError:
        if not atlas_path.exists():
            raise
        print(f"PIL not bundled in Blender Python; using pre-generated atlas {atlas_path}")
    atlas_img = bpy.data.images.load(str(atlas_path))
    atlas_img.pack()

    scene = bpy.context.scene
    col_root = scene.collection

    mat_chassis = make_principled_material("Mat_Chassis", (0.10, 0.14, 0.22, 1.0), roughness=0.38, metallic=0.65)
    mat_plate = make_principled_material("Mat_Plate", (0.04, 0.06, 0.11, 1.0), roughness=0.55, metallic=0.35)
    mat_switch = make_principled_material("Mat_Switch", (0.14, 0.18, 0.28, 1.0), roughness=0.50, metallic=0.05)
    mat_homing = make_principled_material("Mat_HomingRidge", (0.23, 0.51, 0.96, 1.0), roughness=0.32, metallic=0.1)
    mat_legend = make_legend_material(atlas_img)
    zone_mats = {
        z: make_principled_material(f"Mat_Zone_{z}", D2_COLORS_SRGB[z], roughness=0.45, metallic=0.04)
        for z in D2_COLORS_SRGB
    }

    # Blender native Z-up coordinates convert automatically to glTF Y-up on export (+Y -> -Z, +Z -> +Y)
    kb_root = bpy.data.objects.new("Keyboard_Root", None)
    col_root.objects.link(kb_root)

    # Tilted deck parent (5 deg incline toward front -Y edge -> Row 1 higher in Blender +Z)
    kb_deck = bpy.data.objects.new("KB_Deck", None)
    kb_deck.parent = kb_root
    kb_deck.location = (0.0, 0.0, 0.0135)
    kb_deck.rotation_euler = (DECK_TILT_RAD, 0.0, 0.0)
    col_root.objects.link(kb_deck)

    # CNC Aluminum Chassis Frame & Recessed Plate
    chassis_w = 15.0 * U + 0.014
    chassis_d = 5.0 * U + 0.014
    chassis_h = 0.014

    chassis_mesh = create_chamfered_box("ChassisMesh", chassis_w, chassis_d, chassis_h, 0.0022)
    chassis_obj = bpy.data.objects.new("KB_Chassis", chassis_mesh)
    chassis_obj.parent = kb_deck
    chassis_obj.location = (0.0, 0.0, -chassis_h * 0.5)
    chassis_obj.data.materials.append(mat_chassis)
    col_root.objects.link(chassis_obj)

    plate_mesh = create_chamfered_box("PlateMesh", 15.0 * U + 0.002, 5.0 * U + 0.002, 0.002, 0.0004)
    plate_obj = bpy.data.objects.new("KB_Plate", plate_mesh)
    plate_obj.parent = kb_deck
    plate_obj.location = (0.0, 0.0, 0.0006)
    plate_obj.data.materials.append(mat_plate)
    col_root.objects.link(plate_obj)

    kb_keys = bpy.data.objects.new("KB_Keys", None)
    kb_keys.parent = kb_deck
    col_root.objects.link(kb_keys)

    # Merge switch housings into a single clean static mesh to keep draw calls minimal
    switches_bm = bmesh.new()
    atlas_index_by_code = {code: idx for idx, (code, _, _) in enumerate(atlas_gen.KEY_GRID_ORDER)}

    for row_idx, row in enumerate(KEY_ROWS):
        # Row 0 (numbers) sits at +2u in Blender +Y (rear/upper), Row 4 (Space) at -2u (front/lower)
        row_y = (2.0 - row_idx) * U
        cursor_x = -7.5 * U

        for code, width_u, zone in row:
            key_w = width_u * U
            cx = cursor_x + key_w * 0.5
            cursor_x += key_w

            # Add mechanical switch housing base at plate level under key skirt
            sw = bmesh.ops.create_cube(switches_bm, size=1.0)
            bmesh.ops.scale(switches_bm, vec=(0.0135, 0.0135, 0.0046), verts=sw["verts"])
            bmesh.ops.translate(switches_bm, vec=(cx, row_y, 0.0038), verts=sw["verts"])

            # Keycap parent node named strictly by KeyboardEvent.code
            key_node = bpy.data.objects.new(code, None)
            key_node.parent = kb_keys
            key_node.location = (cx, row_y, 0.0046)
            col_root.objects.link(key_node)

            cap_mesh = create_dsa_keycap_mesh(f"Mesh_{code}", width_u, 1.0)
            cap_obj = bpy.data.objects.new(f"Body_{code}", cap_mesh)
            cap_obj.parent = key_node
            cap_obj.data.materials.append(zone_mats[zone])
            col_root.objects.link(cap_obj)

            cell_idx = atlas_index_by_code[code]
            leg_mesh = create_legend_plane_mesh(f"LegendMesh_{code}", width_u, cell_idx)
            leg_obj = bpy.data.objects.new(f"Legend_{code}", leg_mesh)
            leg_obj.parent = key_node
            leg_obj.data.materials.append(mat_legend)
            col_root.objects.link(leg_obj)

            if code in ("KeyF", "KeyJ"):
                ridge_mesh = create_homing_ridge_mesh(f"HomingMesh_{code}")
                ridge_obj = bpy.data.objects.new(f"HomingBar_{code}", ridge_mesh)
                ridge_obj.parent = key_node
                ridge_obj.location = (0.0, -0.0042, 0.00805)
                ridge_obj.data.materials.append(mat_homing)
                col_root.objects.link(ridge_obj)

            # Empty target socket on exact keycap dish surface for HandRigController
            target_empty = bpy.data.objects.new(f"KB_Target_{code}", None)
            target_empty.parent = kb_keys
            target_empty.location = (cx, row_y, 0.0046 + 0.0076)
            col_root.objects.link(target_empty)

            if code == "Space":
                for suffix, dx in (("SpaceLeft", -0.028), ("SpaceRight", 0.028)):
                    thumb_empty = bpy.data.objects.new(f"KB_Target_{suffix}", None)
                    thumb_empty.parent = kb_keys
                    thumb_empty.location = (cx + dx, row_y, 0.0046 + 0.0076)
                    col_root.objects.link(thumb_empty)

    switches_mesh = bpy.data.meshes.new("SwitchesMesh")
    switches_bm.to_mesh(switches_mesh)
    switches_bm.free()
    switches_obj = bpy.data.objects.new("KB_Switches", switches_mesh)
    switches_obj.parent = kb_deck
    switches_obj.data.materials.append(mat_switch)
    col_root.objects.link(switches_obj)

    blend_out = SCRIPT_DIR / "keyboard_60_ansi.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_out))

    glb_out = SCRIPT_DIR.parent.parent / "public" / "models" / "keyboard_60_ansi.glb"
    glb_out.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_out),
        export_format="GLB",
        export_apply=False,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
        export_draco_mesh_compression_enable=False,
    )
    print(f"Saved {blend_out} and exported {glb_out} ({glb_out.stat().st_size} bytes)")


if __name__ == "__main__":
    build_keyboard()
