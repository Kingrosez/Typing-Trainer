"""
Generates the crisp 2048x2048 transparent RGBA keycap legend atlas for the
60-key compact CUR-03 Bundle 1 en-US ANSI mechanical keyboard.

All glyphs are rendered in pure #FFFFFF with smooth antialiased alpha so Three.js
can dynamically tint legend contrast for Midnight Slate (Dark) and Daylight Studio
(Light) themes using a single shared GPU texture.
"""

from pathlib import Path
from typing import Any

KEY_GRID_ORDER = [
    # Row 1 (14)
    ("Escape", "Esc", None),
    ("Digit1", "1", "!"),
    ("Digit2", "2", "@"),
    ("Digit3", "3", "#"),
    ("Digit4", "4", "$"),
    ("Digit5", "5", "%"),
    ("Digit6", "6", "^"),
    ("Digit7", "7", "&"),
    ("Digit8", "8", "*"),
    ("Digit9", "9", "("),
    ("Digit0", "0", ")"),
    ("Minus", "-", "_"),
    ("Equal", "=", "+"),
    ("Backspace", "Back", None),
    # Row 2 (14)
    ("Tab", "Tab", None),
    ("KeyQ", "Q", None),
    ("KeyW", "W", None),
    ("KeyE", "E", None),
    ("KeyR", "R", None),
    ("KeyT", "T", None),
    ("KeyY", "Y", None),
    ("KeyU", "U", None),
    ("KeyI", "I", None),
    ("KeyO", "O", None),
    ("KeyP", "P", None),
    ("BracketLeft", "[", "{"),
    ("BracketRight", "]", "}"),
    ("Backslash", "\\", "|"),
    # Row 3 (13)
    ("CapsLock", "Caps", None),
    ("KeyA", "A", None),
    ("KeyS", "S", None),
    ("KeyD", "D", None),
    ("KeyF", "F", None),
    ("KeyG", "G", None),
    ("KeyH", "H", None),
    ("KeyJ", "J", None),
    ("KeyK", "K", None),
    ("KeyL", "L", None),
    ("Semicolon", ";", ":"),
    ("Quote", "'", "\""),
    ("Enter", "Enter", None),
    # Row 4 (12)
    ("ShiftLeft", "Shift", None),
    ("KeyZ", "Z", None),
    ("KeyX", "X", None),
    ("KeyC", "C", None),
    ("KeyV", "V", None),
    ("KeyB", "B", None),
    ("KeyN", "N", None),
    ("KeyM", "M", None),
    ("Comma", ",", "<"),
    ("Period", ".", ">"),
    ("Slash", "/", "?"),
    ("ShiftRight", "Shift", None),
    # Row 5 (7)
    ("ControlLeft", "Ctrl", None),
    ("MetaLeft", "Win", None),
    ("AltLeft", "Alt", None),
    ("Space", "SPACE", "L-Thumb   |   R-Thumb"),
    ("AltRight", "Alt", None),
    ("Fn", "Fn", None),
    ("ControlRight", "Ctrl", None),
]


def load_font(size: int) -> Any:
    from PIL import ImageFont

    candidates = [
        r"C:\Windows\Fonts\consolab.ttf",
        r"C:\Windows\Fonts\consola.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def build_atlas(output_path: Path) -> None:
    from PIL import Image, ImageDraw

    size = 2048
    cols = 8
    cell = size // cols  # 256 px per cell
    img = Image.new("RGBA", (size, size), (255, 255, 255, 0))
    draw = ImageDraw.Draw(img)

    font_alpha = load_font(104)
    font_dual = load_font(76)
    font_shift = load_font(62)
    font_mod = load_font(64)
    font_space_sub = load_font(20)

    for idx, (code, label, shift_label) in enumerate(KEY_GRID_ORDER):
        col = idx % cols
        row = idx // cols
        x0 = col * cell
        y0 = row * cell
        cx = x0 + cell // 2
        cy = y0 + cell // 2

        if code == "Space":
            # Centered top SPACE legend + distinct CUR-02 L-Thumb / R-Thumb alignment tags
            draw.text((cx, y0 + 82), label, font=font_mod, fill=(255, 255, 255, 245), anchor="mm")
            draw.text(
                (cx, y0 + 162),
                shift_label or "L-Thumb   |   R-Thumb",
                font=font_space_sub,
                fill=(255, 255, 255, 200),
                anchor="mm",
            )
            continue

        if shift_label is not None:
            draw.text((x0 + 52, y0 + 58), shift_label, font=font_shift, fill=(255, 255, 255, 210), anchor="mm")
            draw.text((cx + 8, y0 + 164), label, font=font_dual, fill=(255, 255, 255, 255), anchor="mm")
        elif len(label) > 1:
            draw.text((cx, cy), label, font=font_mod, fill=(255, 255, 255, 245), anchor="mm")
        else:
            draw.text((cx, cy - 6), label, font=font_alpha, fill=(255, 255, 255, 255), anchor="mm")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(output_path, format="PNG")
    print(f"Generated {output_path} ({len(KEY_GRID_ORDER)} cells in 8x8 atlas)")


if __name__ == "__main__":
    build_atlas(Path(__file__).resolve().parent / "textures" / "key_legends_atlas.png")
