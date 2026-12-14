# Mechanical Keyboard 3D Mesh, Matrix & Material Mapping (`CUR-03 Bundle 1`)

- **Blender Source:** `desktop/assets-src/blender/keyboard_60_ansi.blend`
- **Build Script:** `desktop/assets-src/blender/build_keyboard.py`
- **Runtime Binary:** `desktop/public/models/keyboard_60_ansi.glb`
- **Canonical Topology:** `CUR-03 Bundle 1` (`60` physical keys, `15.0u × 5` rows, `1u = 0.01905 m` Cherry MX pitch, `5°` deck incline)

## Scene Graph & Naming Hierarchy

```text
Keyboard_Root
└── KB_Deck (5° ergonomic tilt around X)
    ├── KB_Chassis            (Mat_Chassis anodized aluminum CNC enclosure)
    ├── KB_Plate              (Mat_Plate recessed switch plate)
    ├── KB_Switches           (Mat_Switch 60 merged polycarbonate housings)
    └── KB_Keys
        ├── <KeyCode>         (60 nodes named strictly by KeyboardEvent.code)
        │   ├── Body_<KeyCode>     (sculpted concave DSA keycap mesh, D2 zone material)
        │   ├── Legend_<KeyCode>   (UV-mapped quad into 2048x2048 8x8 atlas)
        │   └── HomingBar_KeyF / HomingBar_KeyJ (0.65mm raised tactile ridge on F and J)
        ├── KB_Target_<KeyCode>    (60 fingertip contact socket empties)
        ├── KB_Target_SpaceLeft    (CUR-02 Alt A L-Thumb socket on left Spacebar half)
        └── KB_Target_SpaceRight   (CUR-02 Alt A R-Thumb socket on right Spacebar half)
```

## Canonical D2 Five-Color Material Palette (`PO-253-02-D04`)

| Finger Zone | Canonical Swatch | Covered Physical Key Nodes (`KeyboardEvent.code`) |
|---|---|---|
| **Pinky** (`Mat_Zone_pinky`) | `#C4B5FD` (Soft Lavender) | `Escape`, `Digit1`, `Digit0`, `Minus`, `Equal`, `Backspace`, `Tab`, `KeyQ`, `KeyP`, `BracketLeft`, `BracketRight`, `Backslash`, `CapsLock`, `KeyA`, `Semicolon`, `Quote`, `Enter`, `ShiftLeft`, `KeyZ`, `Slash`, `ShiftRight`, `ControlLeft`, `MetaLeft`, `Fn` *(non-interactive)*, `ControlRight` |
| **Ring** (`Mat_Zone_ring`) | `#FECDD3` (Soft Rose) | `Digit2`, `Digit9`, `KeyW`, `KeyO`, `KeyS`, `KeyL`, `KeyX`, `Period` |
| **Middle** (`Mat_Zone_middle`) | `#FEF08A` (Soft Cream) | `Digit3`, `Digit8`, `KeyE`, `KeyI`, `KeyD`, `KeyK`, `KeyC`, `Comma` |
| **Index** (`Mat_Zone_index`) | `#A7F3D0` (Soft Mint) | `Digit4`, `Digit5`, `Digit6`, `Digit7`, `KeyR`, `KeyT`, `KeyY`, `KeyU`, `KeyF` *(homing ridge)*, `KeyG`, `KeyH`, `KeyJ` *(homing ridge)*, `KeyV`, `KeyB`, `KeyN`, `KeyM` |
| **Thumb** (`Mat_Zone_thumb`) | `#E2E8F0` (Muted Slate) | `AltLeft` (`lt`), `Space` (`lt` Left / `rt` Right per CUR-02 Alt A), `AltRight` (`rt`) |

## Layout Discrepancy Reconciliation (`CUR-03 Bundle 1` vs `en-US-ANSI-65`)

- **Documented Discrepancy:** Stage 2.5.3 planning documents reference `"layoutId": "en-US-ANSI-65"` in curriculum metadata (which some early hardware specs associated with a 67–68 key 65% matrix having a top-left Backquote/Tilde key and right-hand arrow/nav column), whereas the implemented compact typing deck (`COMPACT_60_KEY_ROWS` in `fingerPalette.ts` / `CUR-03 Bundle 1`) physically defines `60` keys (`14 + 14 + 13 + 12 + 7`, `15.0u × 5`, `Escape` at Row 1 Col 1, no right-hand nav column).
- **Resolution:** Per locked PO decision (`CUR-03 Bundle 1`), `keyboard_60_ansi.glb` and the 2D fallback SVG implement the canonical `60`-key matrix 1:1 with `COMPACT_60_KEY_ROWS`. If an unmapped symbol (such as backtick/tilde on Row 1 Col 1 in a Developer Mode snippet) has no dedicated `CUR-03 Bundle 1` mesh key, the controller avoids fabricated key nodes while preserving `Fn` as non-interactive.
