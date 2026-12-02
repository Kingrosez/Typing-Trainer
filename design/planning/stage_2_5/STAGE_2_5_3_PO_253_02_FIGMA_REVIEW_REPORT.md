# PO-253-02 Figma Design & Hand-Visualization Review Report
## Stage 2.5.3: Learning Mode & Touch-Typing Curriculum (`SCR-301`–`SCR-304`)

**Project:** Typing Trainer (Offline-First Windows Desktop Application)  
**Decision Supported:** `PO-253-02` *(Hand Visualization Technology Selection Gate for Stage 2.5.3 Step 2)*  
**Figma File Reviewed:** [Typing Trainer — Desktop UI/UX (`LvHRp11TZikdxNFeZvapO0`)](https://www.figma.com/design/LvHRp11TZikdxNFeZvapO0)  
**Review Type:** Read-Only Architecture, Live Figma Inspection & Specification Audit  
**Date:** `2026-11-30`  
**Implementation Status:** Analysis Only — **No implementation code, dependencies, Figma nodes, or existing files modified**

---

### Governance Baseline Preserved (`30 November 2026`)

| Item | Status |
| :--- | :--- |
| **`REV-01`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`REV-02`** | **ACCEPTED WITH NON-BLOCKING OBSERVATIONS** |
| **`REV-03`** | **NOT AUTHORIZED** |
| **`PO-253-02`** | **PENDING** |
| **`Stage 2.5.3 Step 1`** | **NOT ACCEPTED** |
| **`Stage 2.5.3 Steps 2–4`** | **NOT AUTHORIZED** |

---

## 1. Executive Summary

An evidence-based, read-only technical review was conducted across the live Figma file (`LvHRp11TZikdxNFeZvapO0` via Figma MCP), all 13 Phase D5 Learning Mode specifications (`design/D5-learning-mode/`), D2 Design System & D7 Asset guidelines, Stage 2.5 planning records, and the existing React/Tauri/Spring Boot codebase.

### Key Findings

1. **Critical Live Figma Gap (Hands & Screens Missing on Canvas):**
   - Live XML metadata for Page `10:5` (`🖥 03. Desktop Flows & Screen Templates`) and Page `10:4` (`🧩 02. Component Library & Specialized Systems`) proves that **only `SCR-301` (Node `5:2`) exists in Figma for Learning Mode**, and even `5:2` shows an outdated 3-module × 4-lesson (`12`-card) PoC rather than the 4-module × 8-lesson (`32`-lesson) D5 specification.
   - **`SCR-302` (Lesson Briefing), `SCR-303` (Interactive Drill Stage), and `SCR-304` (Module Mastery Assessment) do not exist as frames anywhere on Page `10:5`.**
   - **`14:2` / `14:15` (`Component / Pastel Mechanical Keyboard (65%)`) on Page `10:4` and `2:69` on Page `10:5` contain only flat 2D keycap rectangles and one descriptive text caption (`14:123`: *"🖐 Realistic Hand Anatomy..."*) — there are zero vector hand illustrations, zero articulated finger paths, zero sprite overlays, and zero 3D hand meshes anywhere in the inspected Figma nodes.** Page `0:1` (`🎨 01. Foundations, Tokens & Themes`) and `get_screenshot` / `get_design_context` calls were blocked by the Figma Starter plan MCP tool-call ceiling, and `D2_COMPLETION_REPORT.md` / `D5_COMPLETION_REPORT.md` explicitly classify 3D hand and keyboard models as *"Missing 3D Assets"*.
2. **Design & Specification Conflicts Require Normalization:**
   - Specs disagree on whether the hand guide is **3D WebGL vs Vector SVG vs translucent "Ghost Hand Overlay"**, whether `F2` toggles the **Keyboard** or **Hands**, whether `SCR-303` displays hands or only keycaps + bezier reach arcs + floating finger pills, and which **finger-zone pastel palette** governs (`D2` vs `D5` vs `D7` vs the 9-tint palette currently implemented in `VirtualKeyboard.tsx`).
   - Backend `lessons-v1.json` already ships `32` lessons (`targetKeys` + flat `practiceText`), including shifted uppercase letters and symbols (`Shift`, `?`, `!`, `"`, `(`, `)`, `+`, `&`), which `VirtualKeyboard.tsx` does not currently highlight (`isKeyActive` ignores shifted characters and opposite-hand `Shift`).
3. **Technology Readiness & `PO-253-02` Verdict:**
   - **Are current Figma designs sufficiently detailed by themselves to serve as a complete visual blueprint for hand implementation?** **No.** Figma lacks `SCR-302`–`304` frames and all hand artwork, and prose specs leave critical posture, layout, and color contradictions unresolved.
   - **Can `PO-253-02` still select an engineering technology cleanly once clarifications are answered?** **Yes (Conditional Option A Recommendation):** From desktop architecture, Tauri CSP (`tauri.conf.json`), `React 19.3.1` compatibility, `< 1ms` typing-loop isolation, offline bundle size, accessibility, and zero-dependency constraints, **Option A (Pure React + Semantic Multi-Layer SVG Anatomical Hand Rig + Ergonomic Side-Profile Inset SVG + Synchronized CSS/SVG 65% `VirtualKeyboard`)** is strongly recommended over **Option C (Three.js / React Three Fiber)** and **Option B (2D Raster Sprites)** — subject to resolving the 6 design clarifications in Section 10 before authorizing Step 2/3 implementation.

---

## 2. Figma Screen-by-Screen & Component Library Findings

### 2.1 Live Figma File Coverage & Access Boundary

- **Figma MCP Calls Succeeded:** `create_session`, `get_metadata` (file root listing 3 pages), `get_metadata` on `5:2` (`SCR-301`, 90+ nodes), `get_metadata` on Page `10:4` (`🧩 02. Component Library & Specialized Systems`, `348` XML lines), and `get_metadata` on Page `10:5` (`🖥 03. Desktop Flows & Screen Templates`, `540` XML lines).
- **Inaccessible Figma Resources (Observed Rate Limit Error):**
  - `get_metadata` on Page `0:1` (`🎨 01. Foundations, Tokens & Themes`) failed with: *"You've reached the Figma MCP tool call limit on the Starter plan. Upgrade your plan for more tool calls (`upgrade=mcp_rate_limit_paywall`)."*
  - Consequently, `0:1` (`03. 3D Visual Guidelines & Pastel Keycaps` per `D2_COMPLETION_REPORT.md#L27-L30`), `get_screenshot`, `get_design_context`, `get_motion_context`, and `get_variable_defs` could not be retrieved visually.
  - Because live Page `0:1` could not be inspected, **no assumptions are made about visual artwork inside `0:1`** beyond what project documents (`D2_COMPLETION_REPORT.md#L27-L30,L114-L118` and `D5_COMPLETION_REPORT.md#L148-L149`) already state.

### 2.2 Screen & Component Matrix (Observed Figma vs. Documented Specs)

| Target | Live Figma Node(s) Observed | Documented Specification Reference | Observed Reality in Figma vs. Spec Discrepancies |
| :--- | :--- | :--- | :--- |
| **Page 2 Hand & Keyboard System** | `10:4` -> `14:2` (`03. Typing & Ergonomic Specialized Systems`), `14:15` (`Component / Pastel Mechanical Keyboard (65%)`, `1204 × 340`) | `TYPING_COMPONENTS.md`, `COLOR_TOKENS.md#L68-L88`, `D2_REVIEW_REPORT.md#L129-L133` | **No hand artwork present.** `14:15` has keycap rectangles (`1`–`BACK`, `TAB`–`]`, `CAPS`–`ENTER` with `2.5px` homing frames `14:79` inside `F` and `14:86` inside `J`, `SHIFT`–`SHIFT`, `SPACEBAR (THUMBS)`) and text captions `14:16` (finger-zone color legend) and `14:123` (`"🖐 Realistic Hand Anatomy: Neutral elevated wrists • C-curved finger arch..."`). Also note `14:15` rows are frame-layered visual PoCs rather than published Figma `COMPONENT_SET` variants (`D2_REVIEW_REPORT.md#L130-L133`), and `\` + bottom modifier row (`Ctrl/Win/Alt/Fn/Ctrl`) are omitted from `14:15` despite appearing in `TYPING_COMPONENTS.md#L19` and `VirtualKeyboard.tsx#L84-L92`. |
| **`SCR-202` Keyboard Reference** | `10:5` -> `2:2` (`02. Screen — Core Typing Test (1440x900)`), `2:69` (`Visual Keyboard & Finger Guide`, `780 × 240`) | `LIVE_TYPING_INTERFACE_SPECIFICATION.md`, `VirtualKeyboard.tsx` | `2:69` contains label `2:70` (`"LIVE FINGER GUIDE — HOME ROW POSITION"`) and key rectangles (`Q..P`, `A..;`, `Z../`, `SPACE (THUMBS)`) without number row, modifiers, or any hand overlay graphic. |
| **`SCR-301` Curriculum Roadmap** | `10:5` -> `5:2` (`04. Screen — Learning Mode (1440x900)`) | `CURRICULUM_ROADMAP_SPECIFICATION.md`, `FIGMA_SCREEN_INVENTORY.md#L37`, `lessons-v1.json` | **Observed discrepancies:** Node `5:2` renders `Sidebar` (`5:3`) + `Learning View Container` (`5:32`) with a progress card (`5:37`: `"14 of 32 Lessons Completed"` / `"44% Completed"`) and **3 vertical module columns (`5:41`, `5:57`, `5:75`) containing 4 lesson cards each (`12` lessons visible total)** (`01. F & J`..`12. Z & /`). By contrast, approved D5 `CURRICULUM_ROADMAP_SPECIFICATION.md` and implemented `lessons-v1.json` specify **4 modules × 8 lessons (`32` total)** presented via **4 horizontal module tabs + a 4×2 8-lesson grid**, where `E & I` is Lesson 09 and `Z & /` is Lesson 21. No hand visualization appears on `SCR-301`. |
| **`SCR-302` Lesson Briefing & Finger Intro** | **NOT PRESENT ON `10:5`** *(0 frames)* | `LESSON_BRIEFING_SPECIFICATION.md` (`540 × 420` hand rig left column + `540 × 420` theory right column), `FIGMA_SCREEN_INVENTORY.md#L38` (`Documented Layout Spec`) | **Missing from Figma.** Despite `D5_COMPLETION_REPORT.md#L30` claiming sub-flow frames are integrated on Page 3, `get_metadata` for `10:5` confirms only `15:2`, `2:2`, `4:2`, and `5:2` exist. Therefore, **zero visual art, hand camera angle, proportions, wrist-elevation graphic, skin tone/material treatment, or reach-arrow placement exists in Figma for `SCR-302`.** |
| **`SCR-303` Interactive Drill Stage** | **NOT PRESENT ON `10:5`** *(0 frames)* | `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md` (`220px` text canvas + `[ L-Mid ]` floating pill + `920 × 260` keyboard + dashed reach arc), `LEARNING_MODE_UX_SPECIFICATION.md#L131` | **Missing from Figma.** Additionally, specs disagree internally on whether `SCR-303` renders **only** the 65% keyboard + bezier reach arcs + `[ L-Mid ]` floating pill (`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L46-L51,L98-L111`) or also renders an active hand overlay toggled by `F2` (`LEARNING_MODE_UX_SPECIFICATION.md#L131`, `TYPING_COMPONENTS.md#L69`). |
| **`SCR-304` Module Mastery Assessment** | **NOT PRESENT ON `10:5`** *(0 frames)* | `MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md`, `LEARNING_MODE_INTERACTIONS.md#L73` | **Missing from Figma.** Mostly non-hand UI (hero banner, 3 gold stars, key accuracy heatmap, Recharts cadence stability graph), *except* `LEARNING_MODE_INTERACTIONS.md#L72-L73` specifies hovering a key in the heatmap *"highlights the responsible finger on a mini-hand diagram and reveals the error count"*, which is unrepresented in `MODULE_MASTERY_ASSESSMENT_SPECIFICATION.md` (`#L49-L57`, `#L103-L117`). |

---

## 3. Hand Visualization Requirements (Observed Facts vs. Gaps)

Based strictly on approved specifications (`D2`, `D5`, `D7`, `OPEN_ISSUES_AND_LIMITATIONS.md`) and live Figma text (`14:123`):

1. **Anatomical Fidelity (`D2-04`, `D5-02`, `D2/DESIGN_DECISIONS.md#L27-L30`, `LESSON_BRIEFING_SPECIFICATION.md#L87-L92`):**
   - Observed requirement: Must depict **realistic human hand proportions** — distinct metacarpals, knuckle joints, 3 phalanges per finger (2 for thumb), fingernail landmarks, and natural palm contours.
   - Observed prohibition: Strictly prohibits geometric blobs, stick figures, rubbery tubes, or cartoon gloves/paws (`DESIGN_DECISIONS.md#L30`, `D7_ASSET_REQUIREMENTS.md#L63`).
   - Ergonomic posture cues: Natural relaxed **C-curved finger arch** (*"relaxed tennis ball grip"*), **neutral straight wrists** (no ulnar/radial twist or hyperextension), **elevated wrists** (`10–15mm` in D5 `#L91`, `18mm` knuckles in D7 `#L61`), and left/right **thumbs hovering over left/right halves of Spacebar** (`14:123`).
   - **Design Gap:** A purely top-down (`bird's-eye`) 2D view hides vertical `10–18mm` wrist elevation and finger C-curvature, whereas a tilted perspective view distorts key-to-finger reach geometry. Neither Figma nor D5 specifies the exact camera angle or whether an auxiliary side-profile wrist posture vignette accompanies the top-down view.

2. **Bilateral 10-Finger Home Anchors & Reach Roles (`TYPING_COMPONENTS.md#L51-L63`, `lessons-v1.json`):**
   - Left home anchors: `A` (`L-Pinky`), `S` (`L-Ring`), `D` (`L-Mid`), `F` (`L-Ind`, with tactile homing bar/ridge).
   - Right home anchors: `J` (`R-Ind`, with tactile homing bar/ridge), `K` (`R-Mid`), `L` (`R-Ring`), `;` (`R-Pinky`).
   - Thumbs: Left & Right Spacebar zones.
   - Reaches cover all **47 primary keys + Shift combinations** across Modules 1–4 (`lessons-v1.json`), including center index extensions (`G`, `H`, `T`, `Y`, `B`, `N`, `5`, `6`), pinky extensions (`1`, `Q`, `Z`, `0`, `-`, `=`, `P`, `[`, `]`, `'`, `/`, `Enter`, `L-Shift`, `R-Shift`), and simultaneous **two-hand `Shift + Key` chords** (Lesson `MOD4_LES25`, `28`, `29`, `32`).
   - **Design Gap:** None of the specs define simultaneous two-hand visualization rules for `Shift + Target` (e.g., highlighting opposite-hand `L-Pinky Shift` *and* `R-Index U` simultaneously, or displaying one vs. two highlighted digits during 2-key briefings like `E & I` in Lesson 09).

3. **Finger Highlighting & Visual Separation (`LESSON_BRIEFING_SPECIFICATION.md#L93-L99`):**
   - Reaching finger(s) illuminated in high-luminance accent (`#38BDF8` Sky Blue in Dark / `#0284C7` Cobalt in Light) from proximal knuckle to fingertip.
   - Homing anchors `F` & `J` receive tactile landmark indicator highlights (amber dot in `SCR-302` `#L99`, `#3B82F6` bar in `TYPING_COMPONENTS.md#L33` and Figma `14:79`/`14:86`).
   - Non-reaching digits remain softly tinted / translucent (`TYPING_COMPONENTS.md#L69` *"Ghost Hand Overlay"*) anchored on home row so they never obscure key labels underneath.

4. **Non-Color Accessibility & Reduced Motion (`LEARNING_MODE_ACCESSIBILITY.md#L50-L90`):**
   - Color must **never** be the sole indicator (`WCAG 1.4.1`): finger assignments pair highlights with explicit text badges (`[ L-Mid ]`, `"Left Middle Finger"`), directional reach arrows/arcs, and descriptive `<div role="img" aria-label="...">` semantics (`LESSON_BRIEFING_SPECIFICATION.md#L148-L149`).
   - Both visualizers must be **strictly optional** (`F1` / `F2` / settings) and obey `prefers-reduced-motion` (replacing animated dashed flow with clean static geometry).

---

## 4. Finger-Position, Keyboard & Movement Interaction Requirements

### 4.1 Screen-by-Screen Interaction Profile

| Screen | Interactive Requirements Observed in Spec | Movement / Animation Requirement | Existing Codebase Alignment |
| :--- | :--- | :--- | :--- |
| **`SCR-301`** | Curriculum hub (`4` modules, `32` lessons, `0–3` stars). | Card hover (`-2px`), tab crossfade (`150ms`), locked wiggle (`120ms`). **No hand visualization.** | Backend `LearningController` (`GET /progress`) & `lessons-v1.json` (`32` lessons) implemented cleanly; frontend `LearningMode.tsx` is still a 4-card placeholder. |
| **`SCR-302`** | `540 × 420px` left pedagogical card (`SCR-302`). Pressing or clicking target keys (`LESSON_BRIEFING_SPECIFICATION.md#L148`, `LEARNING_MODE_INTERACTIONS.md#L38`) highlights the corresponding reaching finger and diagonal reach vector (e.g. `D -> E`, `K -> I`) cleanly inside the briefing card. | Gentle reach transition or pulse (`~150–300ms` CSS/SVG cubic-bezier) showing finger extension from home row + arrow vector from home key to target key; `0ms` under `prefers-reduced-motion`. | `LessonDetailResponse.java` already delivers `targetKeys: List<String>`, `learningObjective`, thresholds, and `practiceText`. **Gap:** `lessons-v1.json` has `practiceText` (single string) rather than 5 separate `Stage 1..5` texts (`CURRICULUM_ROADMAP_SPECIFICATION.md#L160-L193`). |
| **`SCR-303`** | High-speed live drill (`60–120+ WPM` = `5–10+ keystrokes/sec`). Floating `[ L-Mid ]` pill above active glyph (`F1` toggle, `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L72-L76`); collapsible 65% mechanical keyboard (`920 × 260px`, `F2` toggle) illuminating next target key (`#2563EB`), home anchor rim glow (`#38BDF8` / Emerald), dashed quadratic/cubic bezier reach arc from home anchor to target key (`2px`), 120ms green flash + home-anchor pulse on correct strike, amber flash + 3-strike tooltip on repeated error (`INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L102-L143`). | **Critical Constraint:** Must synchronize with `< 1ms` local keystroke state (`useTypingEngineStore.ts`) without delaying input or dropping frames. Keycap transitions `<= 80–150ms`. If an animated hand overlay is rendered during typing, rapid `80ms/stroke` bursts require low-latency CSS transform / pre-baked interpolation without garbage-collection or WebGL draw-call stalls. | `useTypingEngineStore.ts` already supports `SessionMode = 'learning-mode'`, untimed finish, and multi-word `handleBackspace()`. Existing `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L1-L182` *(Stage 2.5.2 working-tree component outside this design commit)* renders a flat 5-row flex box (`Escape`–`Ctrl`) with `FINGER_TINTS` + active key (`bg-blue-600`). |
| **`SCR-304`** | Module Mastery scorecard; `LEARNING_MODE_INTERACTIONS.md#L73` requests hovering a heatmap key to highlight the responsible finger on a mini-hand diagram. | Hover-driven static highlight (`0ms`/`150ms` highlight swap; **no real-time animation loop**). | Backend returns `ModuleProgressDto` & telemetry; heatmap + optional mini-hand cue not yet implemented. |

### 4.2 Gaps Found in Existing `VirtualKeyboard.tsx` (`desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L10-L176`)

Direct code inspection reveals `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L10-L176` *(Stage 2.5.2 working-tree component outside this design commit)* currently cannot fulfill Learning Mode's keyboard + finger-mapping spec without enhancement:
1. **Asymmetric 9-color tints (`#L96-L106`)** diverge from both D2 (`Lavender/Rose/Cream/Mint/Slate`) and D7 (`Coral/Amber/Emerald/Cobalt/Purple`), and contrast in Dark mode (`bg-purple-950/20 text-rose-200`) differs from spec.
2. **Missing DSA row stagger (`11px / 6px / 16px` per `TYPING_COMPONENTS.md#L29-L32`)**, making geometric coordinate alignment for bezier reach arcs (`D -> E`, `F -> R`, `; -> P`) imprecise unless row stagger and `ref`/SVG coordinate math are added.
3. **Missing `F` & `J` homing bump markers** (explicitly drawn in Figma `14:79`, `14:86` and mandated by `D2-04`/`D5`).
4. **No shifted character / `Shift` chord resolution (`#L156-L159`):** `normalizedTarget = activeChar.toLowerCase()` fails to highlight `2` for `@`, `/` for `?`, `'` for `"`, `9` for `(`, `;` for `:`, `=` for `+`, or opposite-hand `Shift` for uppercase letters required by Module 4 lessons (`MOD4_LES25`–`32` in `lessons-v1.json#L455-L589`).
5. **Dual Spacebar thumb attribution:** Single `{ key: ' ', finger: 't' }` does not distinguish left-thumb vs. right-thumb resting zone (`14:123`).

---

## 5. Hand Visualization Technology Comparison Matrix (Options A–D)

| Evaluation Criterion | **Option A: CSS + Semantic SVG Anatomical Hand Rig** *(with Side-Profile Ergonomic Inset)* | **Option B: 2D Raster Sprites / Layered PNG/WebP Assets** | **Option C: Three.js / React Three Fiber (`GLTF` Rig)** | **Option D: Hybrid Runtime Vector/Animation Libraries** *(Rive / Lottie `.riv`/`.json`)* |
| :--- | :--- | :--- | :--- | :--- |
| **Visual Quality** | Clean, razor-sharp at 720p–4K DPI; stylized anatomical realism (multi-tone shading, linear gradients, knuckle contours, soft glows); native Dark/Light CSS token integration. Cannot rotate arbitrarily in 3D space. | Can bake Blender Cycles/Eevee studio lighting & skin realism directly into images, **but** fixed resolution/DPI scaling and jarring Dark/Light surface cutout transitions unless dual-theme packs are exported. | Highest volumetric lighting/shading potential (`PBR`, dynamic shadows), **if** production-grade Blender anatomical rig assets are authored. Otherwise looks uncannily low-poly/plastic (`D2-04` risk). | Smooth vector curves (Lottie/Rive), similar look to SVG/Canvas, **but** tied to opaque exported timeline binaries rather than native React theme tokens. |
| **Anatomical Accuracy** | High in 2D dorsal/ergonomic view: exact metacarpal silhouettes, joint crease vectors, fingernail anchors, and `C`-curve arch cues; pairs cleanly with a dedicated side-profile SVG inset to show `10–18mm` wrist elevation unambiguously. | High in fixed authored poses, **but** poor for arbitrary multi-finger states (e.g., `E & I` simultaneous lesson intro or `Shift + Key` chords) without combinatorial sprite sheets. | Highest theoretical 3D fidelity across depth & elevation, **but** high risk of unnatural mesh skinning/joint deformation unless professionally weight-painted (`DESIGN_DECISIONS.md#L30`). | Same as Option A for 2D shapes; state-machine blend deformations require external Rive/After Effects skeletal authoring. |
| **Finger-Position Instructional Accuracy** | **Highest (`Optimal`).** Zero perspective foreshortening parallax; exact 1:1 coordinate lock between fingertip SVG target, `F`/`J` homing bars, keyboard keycaps, and dashed bezier reach arcs across every window resize (`1280×720` to `2560×1440`). | **Low–Moderate.** Fixed aspect-ratio bitmaps drift relative to responsive CSS/Flex keyboard rows across window sizes and DPI scaling (`125%`/`150%`). | **Moderate–Low risk.** Perspective camera projection shifts visual alignment between fingertip and underlying keycap row unless locked to near-orthographic top-down projection (negating 3D benefit). | **Moderate.** Rive canvas coordinates decouple from responsive DOM keycap boxes unless keyboard is also rebuilt inside Rive. |
| **Animation Capability** | CSS transforms, SVG path morph/pose switching, animated `stroke-dashoffset` bezier reach vectors, keycap glow/120ms pulse, smooth `cubic-bezier(0.16, 1, 0.3, 1)` transitions, trivial `0ms` `prefers-reduced-motion` switch. | Frame-by-frame sprite swapping or crossfading opaque layers (`transform`/`opacity`); choppy or heavy (`24–60` frames × `47` reaches = asset explosion). | Full continuous skeletal IK/FK bone articulation per stroke, **but** rapid typing (`100 WPM` = `~8.3 strokes/s` = `~120ms/key`) creates unnatural twitching unless blended carefully. | Smooth vector skeletal/mesh deformation (`Rive` state machine), continuous transitions; requires maintaining external state graph. |
| **Runtime Performance** | **Excellent (`< 1ms` React update, `< 16ms` mount).** Pure DOM/SVG layer composited by GPU; zero impact on `useTypingEngineStore` (`0.039 ms` keystroke budget). | **Good** once decoded into textures (`<img>`), **minor decode stutter** when swapping uncached large PNG sprites on cold frame change. | **Heaviest.** Continuous or on-demand WebGL2 render loop, shader compilation (`100–500ms` first open), draw calls & GC pressure competing on main thread with active typing telemetry. | **Moderate.** Canvas/WASM tick loop + runtime parser overhead; adds initialization latency on screen mount. |
| **Memory Consumption** | **Negligible (`~2–8 MB` DOM/paint layer).** Single component tree reused across `SCR-302`, `SCR-303`, and `SCR-304` mini-diagram. | **Moderate–High (`25–100+ MB` decoded RGBA GPU textures)** if high-DPI (`@2x`) sprites cover resting + 10–47 key states across Dark & Light themes. | **High (`~80–180+ MB` JS heap + WebGL textures/buffers/contexts)** per active `<canvas>`, plus context-retention risk across route navigation. | **Low–Moderate (`~15–40 MB` WASM runtime + decoded canvas buffers).** |
| **Bundle Size Impact** | **`0 KB` external dependencies** (`~15–40 KB` gzipped TypeScript + SVG geometry data inside existing bundle). | **`0 KB` JS dependencies**, **+`3–15 MB`** static raster assets bundled in Vite `dist/` & Windows MSI installer. | **`+600–900 KB` JS (`~170–260 KB` gzipped)** for `three` + `@react-three/fiber` v9 + `@react-three/drei`, **+`2–10 MB`** `.glb`/texture assets. | **`+150–450 KB` JS/WASM** (`@rive-app/react-canvas` / `lottie-web`) + binary `.riv`/`.json` assets. |
| **Implementation Complexity** | **Low–Moderate.** Standard React components, TypeScript finger-map dictionary (`47` keys + `Shift` chords), CSS variables, and shared SVG coordinate container. | **Moderate.** Alignment math across responsive layouts + preloading sprite cache + Dark/Light mask blending. | **Very High.** Asset loading lifecycle, WebGL error boundary, React 19 peer dependency integration (`@react-three/fiber` v9), camera calibration, IK/pose solver, **plus** mandatory 2D SVG fallback (`D7_ASSET_REQUIREMENTS.md#L93-L108`). | **Moderate–High.** Two-system workflow (external `.riv`/AE authoring + React JS state bridge) + reduced-motion synchronization. |
| **Asset Creation Requirements** | Programmatic/vector SVG illustration of Left/Right anatomical hands + 10 finger/phalanx overlay groups + side-profile posture SVG (versionable cleanly in Git code review). | Requires external 3D Blender renders or digital painting exported across dozens of transparent layers/states + Dark/Light variants. | **Blocked:** Requires unbuilt custom-rigged Blender/Meshy human hand mesh, clean skinning weights, 3D 65% mechanical keyboard mesh, PBT textures, and studio lighting rig (**zero assets currently exist**). | Requires paid/external Rive Editor or After Effects + Bodymovin expertise and non-diffable binary `.riv` / giant `.json` artifacts. |
| **Maintenance Cost** | **Very Low.** Plain TypeScript/TSX/SVG inside Git; diffs are line-reviewable; future Dvorak/Colemak (`SCR-903`) and Dev symbols (`SCR-603`) need only key-map data changes. | **High.** Any new keycap highlight, theme tweak, or posture adjustment requires regenerating bitmap image sets. | **Very High.** Updating colors, themes, keyboard layouts (`CMP-27`), or animations demands both Blender re-export and Three.js material/shader/controller updates, plus keeping the fallback SVG in sync. | **High.** Source `.riv` authoring project vs compiled runtime asset divergence; dependency updates tied to WASM runtimes. |
| **Tauri 2 / WebView2 Compatibility** | **100% Native & Verified.** Zero CSP changes needed in `tauri.conf.json`; works identically on WebView2 GPU or software fallback, headless Playwright, and JSDOM Vitest (`RTL`). | **100% Native** under `img-src 'self' data:` if bundled normally; no WebGL/WASM risks. | **Fragile / Conditional Risk.** WebGL2 initialization can fail in older Windows GPUs / VMs / RDP; GLB/Draco loaders often need `blob:` / `'wasm-unsafe-eval'` CSP relaxation in `tauri.conf.json#L27` (requiring `SECURITY.md` approval per `AGENTS.md`); JSDOM Vitest requires mocking canvas/WebGL entirely. | **Conditional Risk.** Rive WASM needs `'wasm-unsafe-eval'` or careful JS-only build; Playwright/Vitest DOM assertion is opaque inside `<canvas>`. |

---

## 6. Performance & Tauri / React Architecture Compatibility Assessment

1. **Keystroke Input Loop Protection (`AGENTS.md` §6 & `useTypingEngineStore.ts`):**
   - `STAGE_2_5_ARCHITECTURE_PLAN.md#L18` and `NEXT_STAGE_READINESS_REVIEW.md#L17` document an in-memory typing engine averaging `0.039 ms` (`p99: 0.113 ms`), strictly isolated from backend REST persistence.
   - Because `TypingTestArena` and future `SCR-303` render high-frequency keystroke highlights (`5–10+ chars/sec`), any visualizer subscribed to `cursorIndex` / `activeChar` must render inside lightweight localized components (`React.memo` on static hand/key geometry + targeted CSS class/transform toggles on the active finger and keycap).
   - **Option A** accomplishes per-keystroke updates via single CSS variable / attribute toggles on 1–2 SVG finger `<g>` groups and 1–2 DOM keycaps (`~0.1–0.3 ms` paint work), leaving headroom well under the `16.6 ms` (`60 FPS`) frame budget.
   - **Option C** adds `three` frame loops, React reconciler overhead via R3F, and bone matrix/mesh skinning on Windows laptops/VMs — risking main-thread micro-stutters if triggered inside active drills (`SCR-303`).

2. **Tauri 2 Security Baseline & `tauri.conf.json` CSP (`desktop/src-tauri/tauri.conf.json#L27`):**
   - Verified production CSP:  
     `default-src 'self' data:; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' http://127.0.0.1:*; font-src 'self' data:;`
   - **Option A** uses inline React `<svg>` JSX and Tailwind CSS classes, requiring **zero** CSP modifications.
   - **Option C / Option D2 (Rive WASM)** risk breaking strict CSP rules in packaged Windows builds (`tauri:build`) if GLTF object URLs (`blob:`) or Draco/WASM decoders (`'wasm-unsafe-eval'`) are triggered, which triggers `AGENTS.md` §10 mandatory security impact review.

3. **React `19.3.1` Dependency & Installer Footprint (`desktop/package.json#L24-L28`, `TECH_STACK.md`):**
   - Approved runtime dependencies are minimal (`@tauri-apps/api`, `@tauri-apps/plugin-opener`, `lucide-react`, `react 19.3.1`, `react-dom 19.3.1`, `react-router-dom`, `recharts`, `zustand`).
   - `AGENTS.md` §13 prefers existing approved dependencies unless a new dependency's purpose and maintenance cost are justified. `@react-three/fiber` v8 does not support React `19.3.1` cleanly (requiring v9 migration), whereas **Option A requires zero new dependencies (`0` npm additions)**.
   - Typing Trainer already bundles a Java 21 runtime + Spring Boot JAR + SQLite + WebView2 shell (`AGENTS.md` §2); avoiding `+2–15 MB` of 3D meshes or multi-DPI sprite sheets keeps installer size and offline cold-start memory trim.

4. **Responsive Desktop Scaling (`LEARNING_MODE_RESPONSIVE_LAYOUT.md#L34-L40`):**
   - Required viewports span `1280 × 720` (`880px` stage), `1440 × 900` (`1100px` baseline stage, side-by-side `540px + 540px` cards on `SCR-302`), `1920 × 1080`, and `2560 × 1440` with Windows `125%`/`150%` DPI scaling.
   - Vector `<svg>` with deterministic `viewBox` scales crisply at arbitrary DPI without pixelation or aspect distortion, whereas `SCR-302` (`540 × 420px`) stacks cleanly at `1280 × 720`.

5. **Accessibility & Automated Verification (`AGENTS.md` §11, `LEARNING_MODE_ACCESSIBILITY.md`):**
   - Option A renders inspectable semantic DOM/SVG elements (`role="img"`, `aria-label`, `data-finger="lm"`, `data-key="e"`, reduced-motion utility hooks), making **Vitest + React Testing Library** and **Playwright** verification 100% deterministic without headless WebGL stubs.

---

## 7. Risks & Technical Limitations

1. **[Blocking Pre-Implementation Gap] Missing Figma Visuals (`SCR-302`, `SCR-303`, `SCR-304`, and Hand Assets):** Because no hand artwork or `SCR-302`/`303`/`304` screens exist in live Figma Page `10:4` or `10:5` (and Page `0:1` could not be inspected live due to Figma Starter plan MCP limits), implementing directly without PO visual sign-off risks mismatching Product Owner expectations for "realistic human anatomy".
2. **[Quality Risk in Option A] Hand-Crafted SVG Anatomy Can Look Flat or Schematic Without Care:** Poorly proportioned SVG outlines violate `D2-04` (`"No Cartoon Paws or Floating Blobs"`). Mitigation: Author layered anatomical SVG paths (palm contour, knuckle highlights, 3-segment articulated fingers with fingernails, subtle directional shading matching Midnight Slate and Daylight Studio palettes) + include a lightweight side-profile posture vignette in `SCR-302`, reviewed by Product Owner screenshot approval before freezing Step 3.
3. **[Ergonomic Depth Ambiguity] 2D Top-Down View Cannot Simultaneously Show Wrist Elevation (`10–18mm`):** Adding a dedicated side-profile posture inset inside `SCR-302` resolves wrist-angle pedagogy cleanly without WebGL complexity.
4. **[Coordinate Drift Risk] Keyboard Stagger vs. Trajectory Reach Arcs:** Existing `VirtualKeyboard.tsx` uses Flexbox rows without ANSI `11px / 6px / 16px` stagger geometry or key coordinates. Overlaying bezier reach arcs dynamically requires either fixed coordinate geometry inside a unified SVG/CSS coordinate box (`viewBox`) or stable key-center lookup tables so `1280×720` through `2560×1440` resizes never misalign arc endpoints.
5. **[Contradictory Finger-Zone Palettes Across D2 / D5 / D7 / Code]:** `TYPING_COMPONENTS.md`, `D7_ASSET_REQUIREMENTS.md`, `D5`, and existing `VirtualKeyboard.tsx` define incompatible finger colors. Choosing one canonical bilateral color scheme (plus high-luminance active target override `#2563EB` / `#38BDF8`) must be resolved before UI coding.
6. **[Curriculum Data Alignment Gap]:** `CURRICULUM_ROADMAP_SPECIFICATION.md` describes 5 stages per lesson (`Isolation -> Bigrams -> Words -> Phrases -> Speed Check`) and `SCR-302` dual-key highlighting, whereas implemented `lessons-v1.json` exposes one flat `practiceText` and `targetKeys` list (including multi-key/Shift lessons like `MOD4_LES25`–`32`).

---

## 8. Recommended Implementation Approach (For PO Consideration)

> **Technical Recommendation:** **Option A — Pure React + Semantic Multi-Layer SVG Anatomical Hand Rig + Ergonomic Posture Side-Inset SVG + Synchronized 65% Pastel CSS/SVG `VirtualKeyboard`** *(Zero New Dependencies)*.

### Recommended Architectural Shape

1. **Pre-Drill Ergonomic Briefing Visual (`SCR-302`, `540 × 420px` Stage):**
   - **Primary Graphic (Top-Down Dorsal Anatomical SVG):** Realistic proportional left & right hands hovering over an aligned 65% ANSI pastel keyboard diagram (or paired directly above/over it in one `viewBox`), showing fingers lightly curved on `A S D F` / `J K L ;`, raised glowing homing indicators on `F` & `J`, active reaching finger(s) illuminated cleanly (`#38BDF8` Dark / `#0284C7` Light) with articulated phalanx extension toward the target key(s), glowing dashed cubic-bezier trajectory vector(s), and thumbs positioned over left/right Spacebar halves.
   - **Posture Vignette (Compact Side-Profile SVG Corner/Sub-Card):** Clearly illustrates neutral straight wrist alignment, `10–15mm` wrist float above desk surface, and natural finger `C`-curvature (delivering the ergonomic depth cue that top-down views omit, without 3D WebGL cost).
   - **Interactive Key/Click Exploration:** Clicking or pressing target keys on `SCR-302` dynamically highlights the corresponding finger, reach vector, and `"Left Middle -> [E]"` badge cleanly, backed by `aria-label` descriptions (`LESSON_BRIEFING_SPECIFICATION.md#L148-L149`).

2. **Live Drill Stage Visual (`SCR-303`):**
   - **Extended `VirtualKeyboard` (65% ANSI Pastel Mechanical Keyboard, `F2` toggle):** Upgrade existing `VirtualKeyboard.tsx` cleanly (while keeping `SCR-202` visually safe) with accurate ANSI row stagger, `F`/`J` homing bars, canonical bilateral pastel finger-zone tints, **shifted character + opposite-hand `Shift` resolution**, and an aligned SVG overlay layer rendering the `2px` dashed bezier reach arc from home anchor to active key (static under `prefers-reduced-motion`, flashing green `120ms` on correct strike / amber on error pulse).
   - **Optional Lightweight Finger Cue / Compact Hand Strip:** Preserve floating `[ L-Mid ]` finger pill (`F1` toggle) and keep heavy articulated hand animation **out** of the critical keystroke loop unless the Product Owner explicitly wants an optional lightweight Ghost-Hand SVG toggle during drills (never mandatory, zero layout shift).

3. **Module Mastery Assessment (`SCR-304`):**
   - Reuse the exact same `<AnatomicalHandGuide compact />` React SVG component on heatmap key hover (`LEARNING_MODE_INTERACTIONS.md#L73`) with zero duplicated graphics code.

### Technical Justification Summary
- **Zero dependency bloat & full stack compliance:** Respects `AGENTS.md` §13 (`react 19.3.1`, Tailwind CSS, shadcn/ui, strict `tauri.conf.json` CSP, offline desktop reliability).
- **Superior instructional precision:** Guarantees exact `1:1` coordinate alignment between fingers, homing bumps, keys, and reach vectors across every supported resolution without WebGL perspective parallax or asset latency.
- **Deterministic testability:** Enables Vitest RTL DOM/SVG queries and Playwright visual Light/Dark contrast verification (`AC-253-02`), aligning with prior planning recommendations in `NEXT_STAGE_READINESS_REVIEW.md#L107` and `NEXT_STAGE_ARCHITECTURE_PROPOSAL.md#L57`.

---

## 9. Primary Alternative & Reasons for Rejection

### Primary Rejected Alternative: **Option C — Three.js / React Three Fiber (3D Rigged Hands & 3D Keyboard)**

*(Contemplated in early `D2` / `D5` prose docs via a future Meshy AI / Blender `.glb` pipeline, and formally listed as Option B in `NEXT_STAGE_READINESS_REVIEW.md#L107`.)*

**Reasons for Technical Rejection:**
1. **Zero Authoritative 3D Assets or Rig Specs Exist:** Both live Figma audit and D2/D5 completion reports confirm neither a rigged 3D anatomical hand mesh nor a 3D 65% mechanical keyboard mesh exists. Authoring anatomically accurate human hands with distortion-free finger-joint skinning weights, 47+ reach poses, `Shift` chords, dual-theme materials, and camera calibration would stall engineering behind major 3D art production.
2. **Double Implementation Mandate:** `D7_ASSET_REQUIREMENTS.md#L93-L108` already mandates building a complete 2D SVG/CSS visualizer fallback whenever WebGL fails or `prefers-reduced-motion` is enabled — meaning Three.js **cannot even replace** building Option A; it forces maintaining both engines simultaneously.
3. **Unjustified Runtime, Memory & Compatibility Risk:** Adding `three` + `@react-three/fiber` v9 (React `19.3.1`) + `.glb` assets increases bundle/installer payload (`~2–10+ MB`), consumes `~80–180+ MB` runtime GPU/JS memory for WebGL buffers, introduces shader-compile delays and Windows driver/VM software-rasterization issues, and risks `blob:` / WASM conflicts against the strict `tauri.conf.json#L27` CSP.
4. **Inferior Key-to-Finger Alignment:** 3D perspective camera tilt introduces visual parallax between lifted fingertips and background keycaps, reducing beginners' certainty on diagonal reaches compared to orthographic SVG + side-profile posture cues.

*(Note: **Option B (2D Raster Sprites)** is also rejected due to `3–15 MB` image bloat, Dark/Light cutout friction, DPI scaling blur, and rigid non-responsive coordinates for multi-key / `Shift` states; **Option D2 (Rive / Lottie)** is rejected because external WASM/binary runtime dependencies add CSP/testing friction without improving instructional clarity over native React SVG.)*

---

## 10. Questions Requiring Product Owner Clarification

Before transitioning from `PO-253-02` into Stage 2.5.3 Step 2/3 UI design/implementation, please clarify the following six points:

1. **Visual Reference Authority (`SCR-302`, `SCR-303`, `SCR-304` Missing in Figma):**  
   Since `SCR-302`–`304` and the hand illustration do not exist in live Figma (`10:4` / `10:5`), should engineering proceed from approved **Markdown layouts + a React interactive prototype/visual review checkpoint**, or will updated Figma frames (or exported screenshot mockups of Page `0:1` / new frames) be supplied before Step 3 UI work starts?
2. **Scope of Hand Visualization (`SCR-302` Only vs. Active `SCR-303` Overlay vs. `SCR-304` Mini-Hand):**  
   - In **`SCR-303` (Interactive Drill)**, should active guidance use **only** the `65% VirtualKeyboard` + bezier reach arcs + `[ L-Mid ]` floating pill (with `F2` toggling the **Keyboard**, per `INTERACTIVE_DRILL_STAGE_SPECIFICATION.md#L156`), **or** also include a toggleable translucent **Ghost Hand SVG overlay** (`TYPING_COMPONENTS.md#L69`) during drills?
   - In **`SCR-304` (Mastery Assessment)**, should key-accuracy heatmap hover include the compact **mini-hand finger diagram** (`LEARNING_MODE_INTERACTIONS.md#L73`)?
3. **Ergonomic Depth Presentation (`SCR-302`):**  
   If **Option A (SVG)** is selected, do you approve pairing the **top-down articulated SVG hand+keyboard view** with a compact **side-profile posture vignette SVG** (`10–15mm` floating wrist + `90°–100°` elbow + `C`-curve illustration) to cover the neutral-wrist posture objective without WebGL 3D?
4. **Canonical Pastel Finger-Zone Color Palette (`VirtualKeyboard` & Hands):**  
   Should Learning Mode standardize on:
   - **D2 Bilaterally Symmetric Palette (`COLOR_TOKENS.md` / Figma `14:16`):** Mint (Index), Cream (Middle), Rose (Ring), Lavender (Pinky), Slate (Thumbs) — updating `VirtualKeyboard.tsx` to match D2/Figma cleanly; **OR**
   - Keep `VirtualKeyboard.tsx`'s current 9-color Tailwind palette (`rose/orange/amber/emerald/blue/teal/cyan/indigo/purple`)?  
   *(With Cobalt Blue `#2563EB` / Sky Blue `#38BDF8` always overriding active target key & reaching finger regardless of resting zone color.)*
5. **Shifted Keys, `Shift` Chords & Multi-Key Lesson Highlighting (`lessons-v1.json`):**  
   In Module 4 (`MOD4_LES25`–`32`), when prompting uppercase letters or shifted symbols (e.g. `?`, `!`, `"`, `(`, `+`), should the visualizer highlight **both** the opposite-hand `Shift` pinky **and** the target key/finger simultaneously? And on `SCR-302` for multi-key lessons (e.g., 8 keys in Home Row Review or `F & J`), should initial display highlight all `targetKeys` at once or allow clicking/stepping one key pair at a time?
6. **`SCR-301` Roadmap Fidelity vs. Live Figma `5:2`:**  
   Live Figma Node `5:2` renders 3 side-by-side columns × 4 cards (`12` lessons), whereas `CURRICULUM_ROADMAP_SPECIFICATION.md` & implemented `lessons-v1.json` define **4 modules × 8 lessons (`32` total)** with horizontal module tabs and a 4×2 card grid. Confirm that the **4×8 D5 Markdown spec & `lessons-v1.json`** (not the older 3×4 Figma PoC layout in `5:2`) is the authoritative UI target for `SCR-301`.

---

## 11. `PO-253-02` Decision Recommendation

### Readiness Assessment: Are Current Figma Designs Sufficiently Detailed to Select a Technology?

- **For Pixel-Level Visual Implementation from Figma Alone:** **No.** Current live Figma frames lack `SCR-302`–`304` and contain **zero** hand illustration geometry (`14:15` has flat keycap rectangles + one caption line `14:123`; `SCR-301` `5:2` reflects an outdated 12-card draft; Page `0:1` could not be inspected live due to Figma Starter plan MCP limits).
- **For Architectural Technology Selection (`PO-253-02`):** **Yes — Architecture Constraints Are Clear, Pending Design Clarifications.** The functional and pedagogical requirements across D2/D5 specs, combined with verified desktop constraints (`Tauri 2 + WebView2`, strict `tauri.conf.json` CSP, `React 19.3.1`, zero new dependency policy, `< 1ms` typing loop, and mandatory 2D SVG fallback rule), decisively establish that **WebGL 3D (Option C)** and **2D raster sprites (Option B)** introduce high cost and technical risk without solving instructional alignment, whereas **CSS/SVG (Option A)** directly fulfills accuracy, dual-theme, performance, and accessibility requirements.

### Recommended Product Owner Action on `PO-253-02`

Recommend the Product Owner record **`PO-253-02` Option A (`CSS/SVG Anatomical Hand Rig + Ergonomic Side-Profile Inset + Synchronized 65% Pastel VirtualKeyboard`)** **with explicit answers to Questions 1–6 in Section 10** before authorizing Stage 2.5.3 Step 2/3 frontend implementation, while keeping:
- **`REV-03`:** `NOT AUTHORIZED`
- **`Stage 2.5.3 Step 1`:** `NOT ACCEPTED`
- **`Stage 2.5.3 Steps 2–4`:** `NOT AUTHORIZED`
