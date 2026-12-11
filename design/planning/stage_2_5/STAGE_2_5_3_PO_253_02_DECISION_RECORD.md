# PO-253-02 Governance Decision Record
## Stage 2.5.3: Learning Mode Hand Visualization & Design Reconciliation

**Decision Reference:** `PO-253-02`  
**Decision Date:** `30 November 2026` (`2026-11-30`)  
**Decision Status:** **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`**  
**Source Review Report:** [STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md](STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md)  
**Figma File Reviewed:** [Typing Trainer — Desktop UI/UX (`LvHRp11TZikdxNFeZvapO0`)](https://www.figma.com/design/LvHRp11TZikdxNFeZvapO0)  
**Task Scope:** Documentation-Only Governance Recording & Specification Reconciliation *(No source code, asset, dependency, database, API, or Figma changes)*

---

## 1. Preserved Governance Baseline (`30 November 2026`)

| Item | Current Governance Status | Notes |
| :--- | :--- | :--- |
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Accepted `2026-11-27`; `REV01-AUD-OB01`..`06` retained; prior record unchanged |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** | Accepted `2026-11-27`; `OBS-REV02-01` & `03` resolved; prior record unchanged |
| **`REV-03`** | **NOT AUTHORIZED** | Open packaging, `stderr`, `StatusBar.tsx`, modal `Esc`, and `18` `WIN-*` gates remain unauthorized |
| **`PO-253-02`** | **APPROVED FOR DESIGN AND TECHNICAL PLANNING** | Covers planning direction (`Option A`) and design clarifications `D01`–`D06` only |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** | Remains withheld pending `REV-03` and live Windows verification gates |
| **`Stage 2.5.3 Step 2`** | **NOT AUTHORIZED** | Not authorized by this planning decision |
| **`Stage 2.5.3 Steps 3–4`** | **NOT AUTHORIZED** | Not authorized by this planning decision |

> [!IMPORTANT]
> **Explicit Non-Authorization Boundary:** Recording `PO-253-02` as **`APPROVED FOR DESIGN AND TECHNICAL PLANNING`** approves design reconciliation and planning constraints only. **Implementation is NOT authorized**, **`REV-03` is NOT authorized**, **`Stage 2.5.3 Step 1` remains NOT ACCEPTED**, and **`Stage 2.5.3 Steps 2–4` remain NOT AUTHORIZED**.

---

## 2. Formally Approved Product Owner Decisions (`PO-253-02-D01`–`D06`)

### `PO-253-02-D01`: Design Authority for `SCR-302`, `SCR-303`, and `SCR-304` — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- Until replacement Figma frames are explicitly reviewed and approved, the existing approved Markdown specifications under `design/D5-learning-mode/` (starting with [LEARNING_MODE_UX_SPECIFICATION.md](../../D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md)) serve as the **authoritative design references** for `SCR-302`, `SCR-303`, and `SCR-304`.
- Missing Figma frames (`10:5` lacks `SCR-302`–`304` and hand assets) do not authorize inventing new UI; incomplete Figma prototypes do not override approved specifications; and any future Figma frames must be reconciled against approved specifications before replacing their authority.

### `PO-253-02-D02`: Hand Visualization During Learning Drills — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- Baseline live-drill instructional experience (`SCR-303`):
  1. Virtual keyboard visualization (`F2` toggle).
  2. Correct target-key highlighting.
  3. Finger-zone highlighting.
  4. Reach-arc visualization where required by the lesson.
  5. Clear finger assignment indicators (`F1` toggle).
- **Ghost Hand SVG visualization** is **optional and must not be mandatory** for initial implementation. Any Ghost Hand overlay added later must preserve instructional accuracy, avoid obscuring keyboard keys, remain synchronized with the keyboard, and be introduced only where justified by the approved lesson specification.
- **`SCR-304` Mini-Hand Retention:** Retains the approved hover mini-hand finger confirmation requirement on the module accuracy heatmap ([LEARNING_MODE_INTERACTIONS.md#L73](../../D5-learning-mode/LEARNING_MODE_INTERACTIONS.md#L73)) without inventing additional interaction behavior.

### `PO-253-02-D03`: Side-Profile Posture Illustration — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- Permits a **compact SVG side-profile posture illustration** in `SCR-302` communicating neutral wrist alignment, appropriate wrist elevation, floating wrist posture, and ergonomic typing guidance.
- Constraints: keep compact, align visually with D2 theme tokens, avoid unnecessary animation, **do not present illustrative dimensions (e.g., `10–15mm` visual offset cues) as medically validated measurements**, and ensure the illustration supplements rather than replaces written ergonomic guidance.

### `PO-253-02-D04`: Canonical Finger-Zone Palette — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- Standardizes on the **existing D2 canonical five-color finger-zone palette**:
  - **Mint** (Index)
  - **Cream** (Middle)
  - **Rose** (Ring)
  - **Lavender** (Pinky)
  - **Slate** (Thumbs)
- Must reuse existing D2 design tokens consistently across the virtual keyboard, hand visualization, and lesson guidance across both **Midnight Slate** and **Daylight Studio** themes.
- Prohibits introducing a separate **nine-tint** finger-zone palette or inventing replacement colors where approved D2 tokens already exist.
- Color must never be the sole means of communicating finger assignments; explicit text labels, shapes, homing markers, and directional vectors are mandatory.

### `PO-253-02-D05`: Module 4 Opposite-Hand `Shift` Chords — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- Module 4 lessons `MOD4_LES25` through `MOD4_LES32` must support correct **opposite-hand `Shift` and target-key instruction**:
  - Highlight the target key and the correct opposite-hand `Shift` key.
  - Identify all responsible fingers explicitly.
  - Ensure initial `SCR-302` multi-key briefing state accurately highlights and identifies all required keys consistent with approved lesson data (`lessons-v1.json`).
  - Does **not** authorize introducing alternative lesson mappings or modifying curriculum content.

### `PO-253-02-D06`: `SCR-301` Curriculum Authority — **APPROVED** (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`)
- The approved **4-module × 8-lessons-per-module (`32` total lessons)** curriculum defined in [`CURRICULUM_ROADMAP_SPECIFICATION.md`](../../D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md) and `backend/src/main/resources/curriculum/lessons-v1.json` *(withheld Step 1 resource outside this design commit)* governs `SCR-301`.
- Live Figma Node `5:2` (`3-column × 4-card`) is a prototype only and does not override the 32-lesson curriculum, lesson IDs, ordering, prerequisites, XP formulas, star thresholds, or progression rules.

---

## 3. Approved Technical Direction (`Option A` — Design & Planning Only)

- **Preferred Direction:** **Option A — React + semantic multi-layer SVG anatomical hand visualization**, synchronized with the existing 65% virtual keyboard (`APPROVED FOR DESIGN AND TECHNICAL PLANNING`).
- **Included Architectural Capabilities:**
  - Semantic SVG hand anatomy with individual finger highlighting.
  - Keyboard-coordinate synchronization and reach-arc visualization.
  - Optional compact SVG side-profile posture illustration (`D03`).
  - Existing React + CSS animation capabilities (`prefers-reduced-motion` compliant) and existing D2 design tokens.
- **Excluded Technologies & Constraints:**
  - **No** Three.js or React Three Fiber.
  - **No** raster sprite-based hand visualization as the primary solution.
  - **No** Rive or Lottie runtime dependencies.
  - **No** new `npm` dependencies (`package.json` and lockfiles unchanged).
  - Preserve Tauri 2 / WebView2 compatibility, strict `tauri.conf.json` CSP, and non-color-only accessible representation.
- **Performance Validation Boundary:** No runtime performance claim for the unimplemented hand visualization is treated as validated; runtime frame times and keystroke loop metrics must be measured during a separately authorized implementation and verification task.

---

## 4. Scope, Reconciled Documents & Files Intentionally Unchanged

### 4.1 Reconciled Documentation Files (`21` Modified Existing Files + `1` Newly Created Decision Record)
1. [`CURRICULUM_ROADMAP_SPECIFICATION.md`](../../D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md) (`D05`, `D06`)
2. [`LESSON_BRIEFING_SPECIFICATION.md`](../../D5-learning-mode/LESSON_BRIEFING_SPECIFICATION.md) (`D01`, `D03`, `D04`, `D05`, `Option A`, non-medical illustration clarification)
3. [`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md`](../../D5-learning-mode/INTERACTIVE_DRILL_STAGE_SPECIFICATION.md) (`D01`, `D02`, `D04`, `D05`, unvalidated target-latency wording)
4. [`MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`](../../D5-learning-mode/MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md) (`D01`, `D02` retained mini-hand hover)
5. [`LEARNING_MODE_UX_SPECIFICATION.md`](../../D5-learning-mode/LEARNING_MODE_UX_SPECIFICATION.md) (`D01`–`D06`, `Option A`, `[F2] Toggle Keyboard`)
6. [`LEARNING_MODE_DESIGN_DECISIONS.md`](../../D5-learning-mode/LEARNING_MODE_DESIGN_DECISIONS.md) (Decisions 02, 07, 10 reconciled for `Option A` & `D01`–`D06`)
7. [`LEARNING_MODE_RESPONSIVE_LAYOUT.md`](../../D5-learning-mode/LEARNING_MODE_RESPONSIVE_LAYOUT.md) (SVG DPI clarity over WebGL textures, `D03` inset fit)
8. [`LEARNING_MODE_STATES.md`](../../D5-learning-mode/LEARNING_MODE_STATES.md) (State 03 SVG, `D03`, `D04`, `D05`)
9. [`LEARNING_MODE_INTERACTIONS.md`](../../D5-learning-mode/LEARNING_MODE_INTERACTIONS.md) (`SCR-302` multi-key/Shift SVG, `F2` keyboard/optional Ghost Hand toggle, `SCR-304` hover retention)
10. [`LEARNING_MODE_ACCESSIBILITY.md`](../../D5-learning-mode/LEARNING_MODE_ACCESSIBILITY.md) (`D04` 5-color + non-color cues, `D02` optional SVG guides)
11. [`D5_COMPLETION_REPORT.md`](../../D5-learning-mode/D5_COMPLETION_REPORT.md) (`5:2` prototype status, missing Figma sub-flows, `Option A` superseding Meshy/Blender WebGL plan)
12. [`TYPING_COMPONENTS.md`](../../D2-design-system/TYPING_COMPONENTS.md) (`Option A` scaling, optional non-mandatory Ghost Hand rule, `D04`, `D05`)
13. [`DESIGN_SYSTEM_OVERVIEW.md`](../../D2-design-system/DESIGN_SYSTEM_OVERVIEW.md) (D2 5-color palette correction from `coral` to `Rose`/`Slate` + `Option A` hand-strategy alignment)
14. [`D2_COMPLETION_REPORT.md`](../../D2-design-system/D2_COMPLETION_REPORT.md) (`PO-253-02` Option A status note replacing future WebGL/GLTF runtime assumption for Learning Mode)
15. [`COMPONENT_INVENTORY.md`](../../D2-design-system/COMPONENT_INVENTORY.md) (`CMP-26` updated to explicitly include `Muted Slate` Thumbs & non-color labels per `D04`)
16. [`NEXT_STAGE_READINESS_REVIEW.md`](NEXT_STAGE_READINESS_REVIEW.md) (`PO-253-02` status updated to `APPROVED FOR DESIGN AND TECHNICAL PLANNING`; unvalidated `< 16ms` render claim removed)
17. [`NEXT_STAGE_ARCHITECTURE_PROPOSAL.md`](NEXT_STAGE_ARCHITECTURE_PROPOSAL.md) (`SCR-302`–`304` `D01`–`D05` alignment & unvalidated latency clarification)
18. [`NEXT_STAGE_ACCEPTANCE_CRITERIA.md`](NEXT_STAGE_ACCEPTANCE_CRITERIA.md) (`AC-253-02` updated for `D03`–`D05`)
19. [`NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md`](NEXT_STAGE_IMPLEMENTATION_BREAKDOWN.md) (`AnatomicalHandGuide.tsx` planning alignment; Step 3 remains not authorized)
20. `design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md` (`PO-253-02` status sync & `§12.4`, preserving `§12.3` REV-01 record; separately grouped `REV-02` report)
21. `design/planning/stage_2_5/STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md` (`PO-253-02` governance sync in header, `§8`, `§11.10`, `§12.1`, `§12.13`, and `§13`; withheld `Step 1` report outside this commit)
- **Newly Created Governance File (`1`):** [`STAGE_2_5_3_PO_253_02_DECISION_RECORD.md`](STAGE_2_5_3_PO_253_02_DECISION_RECORD.md) *(this document)*.

### 4.2 Documents & Artifacts Intentionally Left Unchanged
- **All Source Code, Config & Migrations:** Zero edits to `.java`, `.ts`, `.tsx` (including `desktop/src/features/typing-test/components/VirtualKeyboard.tsx` and [`LearningMode.tsx`](../../../desktop/src/pages/LearningMode.tsx)), `.rs`, `.css`, `desktop/package.json`, lockfiles, `tauri.conf.json`, `API_CONTRACT.md`, `DATABASE.md`, Flyway `V1`–`V4`, or `backend/src/main/resources/curriculum/lessons-v1.json`.
- **Historical & Out-of-Scope Documents Preserved Intact:**
  - [`STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md`](STAGE_2_5_3_PO_253_02_FIGMA_REVIEW_REPORT.md) (preserved verbatim as the pre-decision review input).
  - Dated `2026-11-27` acceptance records inside `design/planning/stage_2_5/STAGE_2_5_3_REV_02_COMPLETION_REPORT.md#L239-L274` *(separately grouped)* and `design/planning/stage_2_5/STAGE_2_5_3_STEP_1_COMPLETION_REPORT.md#L1-L621` *(withheld Step 1)* historical Sections 1–12.
  - [`D5_REVIEW_RESOLUTION.md`](../../D5-learning-mode/D5_REVIEW_RESOLUTION.md) and [`PEDAGOGICAL_CALCULATION_SPECIFICATION.md`](../../D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md) (already aligned cleanly with 32 lessons, XP formulas, stars, and non-medical ergonomics).
  - Pre-Stage-2.5.3 freeze inventories (`FIGMA_SCREEN_INVENTORY.md`, `FINAL_SCREEN_INVENTORY_RECONCILIATION.md`, `OPEN_ISSUES_AND_LIMITATIONS.md`) and out-of-scope Developer Mode spec [`D7_ASSET_REQUIREMENTS.md`](../../D7-developer-mode/D7_ASSET_REQUIREMENTS.md).
  - Live Figma file [`LvHRp11TZikdxNFeZvapO0`](https://www.figma.com/design/LvHRp11TZikdxNFeZvapO0) (zero writes or modifications).

---

## 5. Remaining Inconsistencies, Code Gaps & Risks (Requires Future Authorized Action)

These discrepancies live in executable code, static JSON curriculum data, or separate future modules and **cannot be resolved by documentation alone**:

1. **Implemented `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L96-L106` Nine-Tint Divergence (Untouched Code):**
   - Currently renders a 9-tint Tailwind palette (`rose/orange/amber/emerald/blue/teal/cyan/indigo/purple`) instead of the `PO-253-02-D04` canonical D2 5-color palette (`Mint`, `Cream`, `Rose`, `Lavender`, `Slate`), and omits `F`/`J` homing ridges, row stagger, shifted-symbol lookup (`?`, `!`, `"`, `(`, `+`, `&`), and opposite-hand `Shift` highlighting. Must be remediated only when implementation is explicitly authorized.
2. **Implemented `backend/src/main/resources/curriculum/lessons-v1.json` `targetKeys` vs. `practiceText` Edge Cases (Untouched Curriculum Data):**
   - `MOD4_LES25` (`targetKeys: ["Shift", "A", "Z", "J", "M"]`) includes `"Z"`, which does not appear in `MOD4_LES25.practiceText`, and uses literal `"Shift"` rather than a character symbol.
   - `MOD4_LES31` (`targetKeys: ["a", "z", "Shift", ",", ".", ";", "\""]`) includes `"\""`, though `MOD4_LES31.practiceText` contains no `"` characters.
   - `MOD4_LES32` (`targetKeys: ["Shift", "0", "9", "(", ")", "[", "]", "\"", "?"]`) includes `"\""` and `"?"`, though neither appears in `MOD4_LES32.practiceText`.
   - Additionally, `lessons-v1.json` provides a single combined `practiceText` string per lesson rather than five separate Stage `1–5` drill strings described conceptually in `CURRICULUM_ROADMAP_SPECIFICATION.md` §4.2. Preserved untouched for future PO curriculum review if edits are ever desired.
3. **Out-of-Scope Developer Mode Spec ([`D7_ASSET_REQUIREMENTS.md#L43-L53`](../../D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L43-L53)):**
   - Developer Mode (Phase D7 / Stage 2.5.4+) still documents Coral/Amber/Emerald/Cobalt/Purple keyboard tints and WebGL 3D hand references; deferred for separate harmonization prior to Developer Mode planning.
4. **Figma Visual Coverage Gap:**
   - Page `0:1` remained rate-limited during MCP inspection, and Page `10:5` still omits `SCR-302`–`304` and hand artwork (`PO-253-02-D01` resolves design authority cleanly using `design/D5-learning-mode/` specs).
5. **Unvalidated Runtime Targets:**
   - All render latency targets (e.g. DOM/SVG paint under `< 16ms`, `0` CDP Long Tasks `> 50ms`) in `NEXT_STAGE_*` and `D5` remain **design targets**, not measured validation results.

---

## 6. Explicit Non-Authorization Confirmation

- **Implementation NOT Authorized:** No frontend components, SVG hand assets, `VirtualKeyboard.tsx` changes, backend services, or tests were written or scheduled.

---

## 5. Subsequent Narrow 3D Supersession Addendum (`2026-12-08 / 2026-12-10`)

> [!NOTE]
> **Historical Record Preserved (`PO-253-02` `2026-11-30`):** Sections 1–4 above are preserved verbatim as the `2026-11-30` design-planning record. On `2026-12-08`, the Product Owner **narrowly superseded** the SVG-only technical constraint in Section 3 (`Option A`) by authorizing imperative **Three.js + local Blender `.glb` models** (`desktop/src/components/visuals/3d/`, `desktop/public/models/keyboard_60_ansi.glb` and `hands_ergonomic_rig.glb`) while **retaining** React SVG components (`AnatomicalHandGuide`, `PastelMechanicalKeyboard`) as automatic 2D fallback, **`PO-253-02-D01`–`D06`**, **`CUR-03 Bundle 1`**, and **`CUR-02 Alt A`**. Unrelated governance boundaries (`Stage 2.5.3 Step 1: NOT ACCEPTED`, `Steps 2–4: NOT AUTHORIZED`) remain unchanged.
- **`REV-03`:** Remains **`NOT AUTHORIZED`**.
- **`Stage 2.5.3 Step 1`:** Remains **`NOT ACCEPTED`**.
- **`Stage 2.5.3 Step 2` & `Steps 3–4`:** Remain **`NOT AUTHORIZED`**.
