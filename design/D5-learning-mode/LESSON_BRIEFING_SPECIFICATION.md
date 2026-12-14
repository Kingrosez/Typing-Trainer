# LESSON BRIEFING SPECIFICATION (SCR-302)
**Typing Trainer — Windows Desktop Application**
*Screen ID: SCR-302 | Route: /learning-mode/lesson/:id | Target Resolution: 1440 × 900*
*Document Version: 1.2.0 | Stage: D5 Reconciled per PO-253-02 (`2026-11-30`)*
*Date: 2026-11-17 (Reconciled 2026-11-30) | Status: AUTHORITATIVE SPEC (`PO-253-02: APPROVED FOR DESIGN AND TECHNICAL PLANNING`)*

> [!NOTE]
> **PO-253-02 Design Authority & Planning Direction (`SCR-302`, `2026-11-30`):** Because Figma Page 3 (`10:5`) does not include a `SCR-302` frame, this approved Markdown specification under `design/D5-learning-mode/` is the **authoritative design reference for `SCR-302`** until replacement Figma frames are explicitly reviewed and reconciled (`PO-253-02-D01`). Preferred hand-visualization planning direction is **Option A (`React + semantic multi-layer SVG anatomical hand rig + synchronized 65% virtual keyboard`)**; this approval covers design/planning only and does **not** authorize implementation.

---

## 1. Screen Mission & Pedagogical Role

**`SCR-302: Lesson Briefing & Ergonomic Finger Intro`** is the conceptual and physical preparation stage preceding every interactive drill. Sustainable, comfortable touch typing benefits from clear posture and ergonomic awareness before striking a single key.

### 1.1 Core Educational Objectives
1. **Physical Posture & Ergonomics:** Teach neutral wrist alignment, relaxed shoulders, comfortable elbow positioning, and avoiding prolonged wrist compression to promote comfortable, fatigue-free practice.
2. **Tactile Homing Anchors:** Reinforce the subconscious tactile awareness of the physical raised bumps on the **`F` and `J`** keycaps.
3. **Finger Assignment:** Clearly illustrate which digit is responsible for the new target keys using an articulated visual hand diagram with natural finger movement.
4. **The Return-to-Home-Row Discipline:** Emphasize that fingers should return toward their home-row resting positions after completing reach strokes.

---

## 2. Layout Architecture & Information Hierarchy (1440 × 900)

```
+-------------------------------------------------------------------------------+
| TITLEBAR: Windows Chrome • [⌨] Typing Trainer • Offline-Ready [●] • [Ctrl+K]  |
+-------------------+-----------------------------------------------------------+
| SIDEBAR (240px)   | MAIN STAGE: Centered Briefing Container (1100px)          |
|                   |                                                           |
| OVERVIEW          | [ ← Return to Curriculum (Ctrl+3) ]                       |
|   [📊] Dashboard  |                                                           |
| PRACTICE          | # LESSON 09: REACHING FOR E & I                           |
|   [⚡] Test       | Module 2: Upper Row Diagonal Reaches • Target Keys: [E] [I|
|   [🎓] Learning   |                                                           |
|        (ACTIVE)   | +-----------------------------+-------------------------+ |
|   [🎯] Drills     | | LEFT COLUMN: SVG ANATOMICAL | RIGHT COLUMN: ERGONOMIC | |
|   [💻] Developer  | | HAND RIG + POSTURE INSET    | THEORY & REACH RULES    | |
|   [🎮] Games      | | (540 × 420px)               | (540 × 420px)           | |
|                   | |                             |                         | |
| MASTERY           | | [ Realistic Human Hands ]   | • Target Key Anatomy:   | |
|   [📈] Analytics  | | - Defined knuckles & arches |   Left Middle -> [ E ]  | |
|   [🏆] Trophies   | | - Left Middle finger glows  |   Right Middle -> [ I ] | |
|   [⚙] Settings    | |   with cyan reach vector    |                         | |
|                   | | - Right Middle finger glows | • The Golden Rule:      | |
| [●] Lvl 12 Typist | | - F & J homing ridges lit   |   "Never look down.     | |
| 🔥 5 Day Streak   | | - Neutral elevated wrists   |    Feel the F & J bumps.| |
|                   | |                             |    Always return home." | |
|                   | | [ Pastel 65% Keyboard ]     |                         | |
|                   | |   E & I illuminated above   | • Posture Checklist:    | |
|                   | |   D & K home positions      |   [✓] Wrists hovering   | |
|                   | |                             |   [✓] Elbows at 90°     | |
|                   | +-----------------------------+-------------------------+ |
|                   |                                                           |
|                   | +-------------------------------------------------------+ |
|                   | | BOTTOM ACTION CONTROLS (Height: 60px)                 | |
|                   | | [ START INTERACTIVE DRILL (Space / Enter) → ]         | |
|                   | | [ Skip Briefing ]                Target: 95% Accuracy | |
|                   | +-------------------------------------------------------+ |
+-------------------+-----------------------------------------------------------+
| STATUS BAR: [Space/Enter] Start Drill | [Esc] Curriculum | Latency: 0ms       |
+-------------------------------------------------------------------------------+
```

---

## 3. Left Column: SVG Anatomical Hand Rig, Side-Profile Posture & Keyboard Visualization

- **Dimensions:** Width `540px`, Height `420px`, Background `#131B2E` (Dark Midnight Slate) / `#FFFFFF` (Light Daylight Studio), Border 1px `#1E293B` / `#E2E8F0`, Corner radius `12px`.
> [!NOTE]
> **Narrow `PO-253-02` 3D Supersession (`2026-12-08`):** While the `2026-11-30` planning record preferred SVG-only (`Option A`), the Product Owner subsequently approved an imperative `Three.js` + local Blender `.glb` 3D runtime (`desktop/src/components/visuals/3d/`) retaining D2 2D SVG (`AnatomicalHandGuide` / `PastelMechanicalKeyboard`) as automatic fallback and preserving `CUR-03 Bundle 1` (`60`-key compact matrix), `CUR-02 Alt A` (independent `L-Thumb`/`R-Thumb`), and `PO-253-02-D01`–`D06`.

- **Technical Planning Direction (`PO-253-02` Option A — Historical Baseline):** Implemented via native React + semantic multi-layer SVG hand anatomy synchronized with 65% keyboard coordinates and reach vectors (no Three.js, React Three Fiber, Rive/Lottie, or raster sprite sheets).
- **Anatomy & Visual Execution:**

```
               LEFT HAND                           RIGHT HAND
            (Resting on ASDF)                   (Resting on JKL;)
                
                [MIDDLE]                            [MIDDLE]
                 REACH                               REACH
                   ^                                   ^
                 [ E ]                               [ I ]
                   |                                   |
              (D) [ o ]                           (K) [ o ]
             /    |    \                         /    |    \
          (A)    (S)    (F)*                   *(J)   (L)   (;)
          Pinky  Ring  Index                   Index  Ring  Pinky
                         \                       /
                       [ THUMBS RESTING ON SPACEBAR ]
```

### 3.1 Anatomically Accurate Hand Representation
In strict accordance with project design governance:
- **No Cartoon Paws or Floating Blobs:** Hands are rendered with realistic human musculoskeletal proportions, showing natural knuckle joints, distinct phalanges, fingernails, and palm contours.
- **Natural Curved Arches:** Fingers are not depicted flat or rigid; they display a natural relaxed curvature (the "relaxed tennis ball grip").
- **Neutral Elevated Wrist Angle (`PO-253-02-D03`):** Forearms and wrists are illustrated aligned neutrally and floating slightly above the desk surface (visually conveying an illustrative offset such as ~`10–15mm` for ergonomic clarity only — **illustrative design cue, not a medically validated measurement**). A **compact SVG side-profile posture illustration** may accompany the primary top-down hand diagram in `SCR-302` to show neutral wrist alignment, appropriate elevation, and floating wrist posture without unnecessary animation and without replacing written ergonomic guidance.

### 3.2 Dynamic Reaching Finger Highlight, Finger Zones & Multi-Key / Shift Chords
- **Canonical Five-Color Finger-Zone Palette (`PO-253-02-D04`):** Resting finger zones across the virtual keyboard, hand rig, and lesson cues strictly reuse existing **D2 design tokens** (`Mint`, `Cream`, `Rose`, `Lavender`, `Slate`) calibrated for both **Midnight Slate** and **Daylight Studio** themes. No separate nine-tint finger palette may be introduced. Color must always be paired with non-color indicators (text labels such as `[ L-Mid ]` / `"Left Middle Finger"`, reach vectors, and homing markers).
- In Lesson 09 (teaching `E` and `I`):
  - **Left Middle Finger:** Highlighted in **Electric Sky Blue (`#38BDF8` Dark / `#0284C7` Light)** with an illuminated gradient extending from the proximal knuckle to the fingertip alongside explicit finger-label text.
  - **Reach Vector:** A subtle glowing dashed vector arrow extends upward from the `D` home keycap to the `E` upper keycap, illustrating the exact diagonal trajectory.
  - **Right Middle Finger:** Identically highlighted with a vector extending upward from `K` to `I`.
  - **All Other Digits:** Rendered in translucent D2 finger-zone tones (`Mint`, `Cream`, `Rose`, `Lavender`, `Slate`) remaining anchored on their home-row positions (`A`, `S`, `F`, `J`, `L`, `;`).
  - **Homing Ridge Indicator:** Visual homing landmark markers highlight `F` and `J` anchor keys/index positions consistently with D2/D5 accessibility rules.
- **Multi-Key Initial State & Module 4 Opposite-Hand `Shift` Chords (`PO-253-02-D05`):**
  - For multi-key lessons, the **initial briefing state must correctly highlight all required target keys** from the lesson definition (`lessons-v1.json`) rather than omitting secondary targets.
  - For Module 4 lessons **`MOD4_LES25` through `MOD4_LES32`**, uppercase letters and shifted symbols must highlight **both** the target key and the **correct opposite-hand `Shift` key** while explicitly identifying both responsible fingers (e.g., `L-Pinky (Shift)` + target digit), remaining strictly consistent with approved `lessons-v1.json` content.

---

## 4. Right Column: Ergonomic Theory & Touch-Typing Rules

- **Dimensions:** Width `540px`, Height `420px`, Background `#131B2E` (Dark) / `#FFFFFF` (Light), Border 1px `#1E293B` / `#E2E8F0`, Corner radius `12px`, Padding `24px`.
- **Content Sections:**

### 4.1 Target Key Mechanical Breakdown
- **Target Keys:** `[ E ]` (Left Hand) and `[ I ]` (Right Hand).
- **Physical Reach Rule:**
  > *"To reach **E**, extend your **Left Middle Finger** forward and slightly to the left from its home anchor **D**. Do not twist your wrist or lift your other fingers off the home row. Strike E, then immediately snap the middle finger back to rest on D."*
  > *"To reach **I**, extend your **Right Middle Finger** upward from **K**. Strike I with a light tap, then immediately return home."*

### 4.2 The Three Golden Rules of Touch Typing
1. **Rule 1: Blind Confidence (Never Look Down):**
   - Looking down forces your visual cortex to verify every stroke, hard-capping your speed at 40 WPM. Trust your fingers; use the screen's visual cues.
2. **Rule 2: Tactile Orientation (The F & J Homing Bumps):**
   - If you ever feel lost on the keyboard, slide your index fingers until you feel the small physical ridges on `F` and `J`. Your other fingers automatically fall into place on `A S D` and `K L ;`.
3. **Rule 3: The Spring-Back Reflex:**
   - The home row is your home base. Never let your fingers linger on the top or bottom rows after typing a letter.

### 4.3 Ergonomic Posture Checklist
A dedicated card displaying ergonomic posture best practices:
- `[✓] Neutral Wrist Alignment & Floating Wrists:` Keep forearms and hands in a straight line without excessive bending; avoid prolonged wrist compression against hard desk edges.
- `[✓] Relaxed Shoulders & 90°–100° Elbow Angle:` Upper arms hang naturally from relaxed shoulders with elbows comfortably positioned.
- `[✓] Natural Finger Movement:` Maintain gentle finger curves and smooth keystroke transitions.
- `[✓] Eye Level Display:` Monitor positioned so top of screen is at or slightly below eye level, preventing neck strain.

---

## 5. Action Controls & Transitions

- **Primary Action: "Begin Interactive Practice"**
  - Dimensions: `300 × 48px`, `#2563EB` fill, white text (contrast 5.17:1).
  - Keyboard Accelerator: **`[ Space / Enter ]`**.
  - Action: Immediately transitions into the active drill stage (`SCR-303`).
- **Secondary Action: "Skip Briefing"**
  - Dimensions: `140 × 48px`, Outline border.
  - Enabled for returning users who have previously viewed the briefing, jumping directly to practice.
- **Back Navigation:**
  - `[ ← Return to Curriculum ]` link in top-left (Shortcut: **`Ctrl + 3`** or **`Esc`**).

---

## 6. Accessibility & Motor Considerations (SCR-302)

1. **Screen Reader Architecture:**
   - The SVG anatomical hand diagram includes comprehensive descriptive text:
     `<div role="img" aria-label="Anatomical diagram of hands on keyboard. Left middle finger is highlighted reaching from home key D to upper key E. Right middle finger reaches from K to I. Wrists are neutrally aligned and floating above the surface.">`
2. **Color-Blind Safe Highlighting:**
   - Active fingers are distinguished by high luminance contrast, animated trajectory arrows, and textual labels (`"Left Middle Finger"`), ensuring full clarity for users with red-green or blue-yellow color vision deficiencies.
3. **Focus Sequencing:**
   - Initial focus on page load sits directly on the `"Begin Interactive Practice"` button. Typists can immediately press `Enter` or `Space` to begin drilling without reaching for the mouse.
