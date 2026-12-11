# Rigged Anatomical Hands Skeleton & Animation Mapping (`CUR-02 Alt A`)

- **Blender Source:** `desktop/assets-src/blender/hands_ergonomic_rig.blend`
- **Build Script:** `desktop/assets-src/blender/build_hands.py`
- **Runtime Binary:** `desktop/public/models/hands_ergonomic_rig.glb`
- **Bone Count:** `32` bones total (`16` per independent left/right armature)

## Armature & Skeleton Bone Hierarchy

```text
Hands_Root
├── Armature_Hand_L  (positive non-mirrored vertex coordinates hovering over A S D F + L-Thumb)
│   ├── Mesh_Hand_L  (SkinnedMesh with Mat_Hand_Skin, Mat_Hand_Nail, Mat_ZoneRing_lp..lt)
│   └── Wrist_L
│       ├── Pinky_L_MCP -> Pinky_L_PIP -> Pinky_L_DIP   (lp, anchor KeyA)
│       ├── Ring_L_MCP  -> Ring_L_PIP  -> Ring_L_DIP    (lr, anchor KeyS)
│       ├── Middle_L_MCP-> Middle_L_PIP-> Middle_L_DIP  (lm, anchor KeyD)
│       ├── Index_L_MCP -> Index_L_PIP -> Index_L_DIP   (li, anchor KeyF)
│       └── Thumb_L_CMC -> Thumb_L_MCP -> Thumb_L_IP    (lt, anchor KB_Target_SpaceLeft)
└── Armature_Hand_R  (positive non-mirrored vertex coordinates hovering over J K L ; + R-Thumb)
    ├── Mesh_Hand_R  (SkinnedMesh with Mat_Hand_Skin, Mat_Hand_Nail, Mat_ZoneRing_rt..rp)
    └── Wrist_R
        ├── Thumb_R_CMC -> Thumb_R_MCP -> Thumb_R_IP    (rt, anchor KB_Target_SpaceRight)
        ├── Index_R_MCP -> Index_R_PIP -> Index_R_DIP   (ri, anchor KeyJ)
        ├── Middle_R_MCP-> Middle_R_PIP-> Middle_R_DIP  (rm, anchor KeyK)
        ├── Ring_R_MCP  -> Ring_R_PIP  -> Ring_R_DIP    (rr, anchor KeyL)
        └── Pinky_R_MCP -> Pinky_R_PIP -> Pinky_R_DIP   (rp, anchor Semicolon)
```

## Procedural Reach & Strike Animation System (`HandRigController.ts`)

Instead of 60 rigid pairwise keyframes, `HandRigController` blends continuous analytical bone offsets over the sculpted rest C-curve pose (`-10° / -38° / -58°` natural arch):
1. Resolves active finger (`lp..rp`, with independent `lt` vs `rt` under `CUR-02 Alt A`) from target key and opposite-hand `Shift` chord.
2. Reads `(targetPos - homeAnchorPos)` in Cherry MX `u` units directly from `KB_Target_*` socket empties.
3. Applies smooth lateral abduction (`Y` rotation), top/bottom row reach pitch (`X` rotation across `MCP/PIP/DIP`), slight neutral wrist translation (`Wrist_L/R` clamped `<= 24 mm`), and rapid damped keystrike flexion (`46 rad/s` attack, `24 rad/s` release).
4. Switches hand shader materials dynamically between **Ghost Glass** (`transparent: true, depthWrite: false, opacity: 0.30–0.42`, Live Arena default) and **Anatomical Solid** (`transparent: false, depthWrite: true`, Learning Mode default), plus hidden mode.
