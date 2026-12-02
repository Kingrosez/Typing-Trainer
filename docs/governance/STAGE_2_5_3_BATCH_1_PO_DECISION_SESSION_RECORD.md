# Stage 2.5.3 Batch 1 Product Owner Decision Session Record

**Session Scope:** Formal Sequential PO Review of Stage 2.5.3 Batch 1 (`5` Decisions)  
**Primary Reference Briefing:** [`STAGE_2_5_3_BATCH_1_FINAL_PO_DECISION_BRIEFING.md`](STAGE_2_5_3_BATCH_1_FINAL_PO_DECISION_BRIEFING.md) (`READY FOR PO SIGN-OFF`)  
**Supporting Verification Report:** [`STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md`](STAGE_2_5_3_BATCH_1_FINAL_BRIEFING_VERIFICATION_REPORT.md)  
**Date Started:** `2026-12-02`  
**Date Batch 1 Completed:** `2026-12-02` (`5 of 5` Batch 1 PO decisions recorded)  
**Authorization Boundary:** **Decision Recording Only — Implementation Authorization: `NOT GRANTED`**

> **Repository Evidence Link Convention:** Active Markdown links below resolve to committed repository files or Batch 1 governance siblings inside `docs/governance/`. Backticked repository-relative paths (`path/file#L...`) denote uncommitted, modified, or separately grouped working-tree evidence files excluded from this Batch 1 governance-only commit (including Step 1 files, Module 4 pending planning docs, and excluded `REV-03` files).


> **Governance Guard:** Batch 1 Product Owner Decision Session is **`COMPLETE` (`5/5` decisions recorded)** as policy selection only. Zero source code, SQL migrations, curriculum JSON, API contracts, design specs, or sibling governance reports are modified or authorized by this record. **`Implementation Authorization: NOT GRANTED`**, **`Stage 2.5.3 Step 1: NOT ACCEPTED`**, **`REV-03: NOT AUTHORIZED`**, **`Stage 2.5.3 Step 2: NOT AUTHORIZED`**, **`Stage 2.5.3 Steps 3–4: NOT AUTHORIZED`**, **`M4-PO-01`, `M4-PO-04`–`M4-PO-08`: `PENDING`**, and **`CUR-01`, `CUR-02`, `CUR-04`–`CUR-08`: `PENDING`**.

---

## 1. Preserved Governance & Review Baseline (`Batch 1 PO Decisions 5 of 5 Completed`)

| Governance Item | Current Status | Notes |
|---|---|---|
| `M4-PO-02` | **`APPROVED, OPTION C`** | Decided `2026-12-02` (Hybrid 5-stage `stages[1..5]`; implementation **`NOT AUTHORIZED`**) |
| `CL-01` | **`APPROVED, YES`** | Decided `2026-12-02` (Discard uncommitted stages on confirmed early exit; implementation **`NOT AUTHORIZED`**) |
| `M4-PO-03` | **`APPROVED, OPTION C`** | Decided `2026-12-02` (`en-US-ANSI-65` **`NOT VERIFIED`**; D2 5-color palette & cues; implementation **`NOT AUTHORIZED`**) |
| `CUR-03` | **`APPROVED, BUNDLE 1`** | Decided `2026-12-02` (Compact 60-key matrix retained; 6 symbols & D7 deferred; `en-US-ANSI-65` **`NOT VERIFIED`**; implementation **`NOT AUTHORIZED`**) |
| `CL-04` | **`APPROVED, OPTION 2`** | Decided `2026-12-02` (Rust-managed AppData JSON outbox + `8` mandatory constraints + AppData path prerequisite unresolved; implementation **`NOT AUTHORIZED`**) |
| `Batch 1 PO decisions` | **`5 OF 5 COMPLETED`** | Product Owner decision session complete; does **NOT** mark the project implementation-ready |
| `REV-01` | `ACCEPTED WITH NON-BLOCKING OBSERVATIONS` | Unchanged |
| `REV-02` | `ACCEPTED WITH NON-BLOCKING OBSERVATIONS` | Unchanged |
| `REV-03` | `NOT AUTHORIZED` | Unchanged |
| `Stage 2.5.3 Step 1` | `NOT ACCEPTED` | Unchanged |
| `Stage 2.5.3 Step 2` | `NOT AUTHORIZED` | Unchanged; explicit separate written authorization and unresolved prerequisites required |
| `Stage 2.5.3 Steps 3–4` | `NOT AUTHORIZED` | Unchanged |
| `PO-253-02` | `DESIGN AND TECHNICAL PLANNING ONLY` | Unchanged |
| `M4-PO-01`, `M4-PO-04` through `M4-PO-08` | `PENDING` | Unchanged; all undecided Batch 2–4 `M4-PO-*` items remain `PENDING` |
| `CUR-01`, `CUR-02`, `CUR-04` through `CUR-08` | `PENDING` | Unchanged; all remaining `CUR-*` items remain `PENDING` |

---

## 2. Batch 1 Session Decision Register (`5 of 5` Completed)

### Decision 1: `M4-PO-02` — Five-Stage Lesson Structure, Persistence, and XP
- **Decision ID:** `M4-PO-02`
- **Status:** **`APPROVED, OPTION C`** *(Hybrid five-stage lesson structure using `stages[1..5]` + non-blank fallback `practiceText` + atomic `V3` lesson persistence)*
- **Product Owner's Exact Instruction:**  
  - Recorded `M4-PO-02: APPROVED, OPTION C`.  
  - Additional instructions: **`None`**  
  - Implementation authorization: **`NOT AUTHORIZED`** *(Policy recording only; **`NOT GRANTED`**)*
- **Recorded Decision Scope & Technical Consequences:**
  - Hybrid five-stage lesson structure using `stages[1..5]`.
  - Stages `1–4` are untimed; Stage `5` is timed and final (`SCR-303`).
  - Retain a nonblank fallback `practiceText` alongside `15`-arg `LessonDefinition` and `26`-arg `LessonDetailResponse` overloads so existing `MOD1–MOD3` compatibility and tests remain intact.
  - Hold completed stage snapshots in memory (planned `useLearningStore`, unbuilt today) until Stage `5` completion.
  - Submit **one atomic `V3` learning completion request** (`POST /api/v1/learning/lessons/{lessonId}/complete`, `API_CONTRACT.md#L966`) after Stage `5`, preserving `learning_progress`, `lesson_attempts`, `user_reward_ledger`, `user_gamification`, and daily diminishing returns (`1–3=100%`, `4–5=50%`, `6+=0`).
  - **No additional `V5` database DDL** under `M4-PO-02` alone (overall zero-`V5`-DDL boundary across Stage 2.5.3 still depends downstream on Batch 2 `M4-PO-06 Cap-Option B` per `CL-05`).
  - Preserve `MOD1–MOD3` compatibility.
  - Future authorized Step 2 execution remains gated on `useLearningStore` raw+telemetry aggregation (`<= 10,000`-char non-truncating passage validation per `backend/src/main/java/com/typingtrainer/learning/dto/LessonCompletionRequest.java#L39`) and fixing the timed continuation `resetSession()` bug (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L552-L578`).
  - **Implementation `NOT AUTHORIZED`.**
- **Dependencies & Remaining Pending Items:**
  - Enabled Batch 1 `CL-01` and `CL-04` (both now recorded in Decisions 2 and 5).
  - Feeds **`M4-PO-06`** (Batch 2), **`M4-PO-07`** & **`M4-PO-08`** (Batch 3), **`M4-PO-04`** (`CUR-04`, `CUR-07`, Batch 4), and **`CUR-06`** (`+25 XP` quirk & `R1` vs `R2` rounding) — all of which remain **`PENDING`**.

---

### Decision 2: `CL-01` — Early-Exit Behavior *(Under Approved `M4-PO-02 Option C`)*
- **Decision ID:** `CL-01`
- **Status:** **`APPROVED, YES`** *(Discard all uncommitted in-memory attempt data upon confirmed early exit before Stage `5` completion)*
- **Product Owner's Exact Instruction:**  
  - Recorded `CL-01: APPROVED, YES`.  
  - Additional instructions: **`None`**  
  - Implementation authorization: **`NOT AUTHORIZED`** *(Policy recording only; **`NOT GRANTED`**)*
- **Approved Behavior & Technical Consequences:**
  1. On confirmed early exit before Stage `5` completion, discard uncommitted completed stages `1` through `k−1` and incomplete current `stage k` in planned `useLearningStore` (next launch starts at Stage `1` of `5`).
  2. Pause and Resume (`Esc` or Pause button -> Resume) MUST preserve stage progress (`Stages 1..k-1` + `Stage k` buffer), cursor state, timing state (`MonotonicClock.pause()/resume()` + `TelemetryCollector.resetTimingAnchor()`), and `F1`/`F2` in-screen toggles.
  3. Zero HTTP `POST` requests (`POST /api/v1/learning/lessons/{lessonId}/complete` never dispatched) and zero SQLite writes on confirmed early exit.
  4. Previously persisted attempts (`lesson_attempts`), XP (`user_gamification`, `user_reward_ledger`), stars, unlocks, progress (`learning_progress`), `typing_sessions`, and daily goal seconds remain untouched.
  5. Abandoned attempts do not consume daily XP diminishing-return slots (`1–3 = 100%`, `4–5 = 50%`, `6+ = 0`).
  6. Cleanup MUST invoke the remediated `resetSession()` (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L552-L578`) and clear `useLearningStore`.
  7. Calling `abortSession()#L542-L550` (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L542-L550`) alone is insufficient (leaves non-empty characters, cursor index, metrics, history, `targetText`, and telemetry in RAM and causes `initializeSession()#L108-L112` (`desktop/src/features/typing-engine/store/useTypingEngineStore.ts#L108-L112`) to throw).
  8. **Implementation `NOT AUTHORIZED`.**
- **Preserved State & Reset Distinctions *(Zero Pre-Approval of Batch 3 `M4-PO-07` Options)*:**
  - **Confirmed Early Exit (`CL-01 YES` — Approved):** Exits drill (`SCR-301`/`SCR-302`), discards `Stages 1..k-1` + `Stage k`, `0` HTTP/`0` SQLite writes.
  - **Pause/Resume (`Esc` — Approved Invariant):** Stays in drill at `Stage k`, retains `Stages 1..k-1` + `Stage k` + timing exclusions + `F1`/`F2`.
  - **`M4-PO-07` Stage Reset (`Option A` `F5` / `REG-15A [1]` + `#10` — Still `PENDING`):** Restarts only `Stage k` inside drill, retaining `Stages 1..k-1` and `F1`/`F2`.
  - **`M4-PO-07` Full-Lesson Reset (`Option A` + `#4` `Shift+F5` / `[ Restart Lesson ]` — Still `PENDING`):** Discards `Stages 1..k-1` + `Stage k` (`0` HTTP/`0` SQLite) and restarts at Stage `1` inside drill (distinct from **`M4-PO-07 Option B` / `REG-15C Option B`**, immediate unguarded Pause Modal restart).
- **Dependencies:** Depends on `M4-PO-02 Option C`; feeds `CL-04` (recorded in Decision 5) and `M4-PO-07` (Batch 3, **`PENDING`**).

---

### Decision 3: `M4-PO-03` — Keyboard Layout, Physical Key Coverage, and Module 4 Scope
- **Decision ID:** `M4-PO-03`
- **Status:** **`APPROVED, OPTION C`** *(Intended canonical layout identifier `en-US-ANSI-65` + approved D2 `5`-colour palette & non-colour cues + unique physical modifier IDs + firmware `Fn` excluded + symbol boundary & `60`-key vs `67`-key discrepancy deferred to `CUR-03`)*
- **Product Owner's Exact Instruction:**  
  - Recorded `M4-PO-03: APPROVED, OPTION C`.  
  - Additional instructions: **`None`**  
  - Implementation authorization: **`NOT AUTHORIZED`** *(Policy recording only; **`NOT GRANTED`**)*
- **Approved Scope & Architectural Consequences:**
  1. Intended canonical layout ID: **`en-US-ANSI-65`**.
  2. Physical mapping remains **`NOT VERIFIED`** until `CUR-03` is decided and verified *(while `CUR-03 Bundle 1` is recorded in Decision 4, physical verification of `en-US-ANSI-65` remains unresolved / `NOT VERIFIED`)*.
  3. Preserve the approved **`PO-253-02-D04`** D2 five-colour finger-zone palette ([`COLOR_TOKENS.md#L77-L82`](../../design/D2-design-system/COLOR_TOKENS.md#L77-L82)), replacing `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L96-L106`'s `9` hues in future authorized work:

     | Finger zone | Colour | Hex |
     |---|---|---|
     | Mint | Mint | `#A7F3D0` |
     | Cream | Cream | `#FEF08A` |
     | Rose | Rose | `#FECDD3` |
     | Lavender | Lavender | `#C4B5FD` |
     | Slate | Slate | `#E2E8F0` |

  4. Mandatory non-colour finger cues: **keycap legends**, **`F`/`J` raised ridges**, **floating finger badges**, and **directional reach vectors**.
  5. Use unique physical modifier IDs (`#L70/#L81`, `#L85/#L91`, `#L87/#L89`): `ShiftLeft`, `ShiftRight`, `ControlLeft`, `ControlRight`, `AltLeft`, `AltRight`.
  6. Exclude firmware `Fn` (`desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L90`) from interactive DOM targets.
  7. Step 2 capture must extend `KeyboardEvent.code` and `shiftKey` (`desktop/src/features/typing-engine/hooks/useKeystrokeCapture.ts`).
  8. Reserve `@`, `$`, `^`, `*`, `_`, `{`, `}`, `:`, `<` for Developer Mode ([`DeveloperMode.tsx#L13-L48`](../../desktop/src/pages/DeveloperMode.tsx#L13-L48)).
  9. **Implementation `NOT AUTHORIZED`.**
- **Dependencies:** Coupled with `CUR-03` (Decision 4); together they inform pending Batch 2 **`M4-PO-01`**, Batch 3 **`M4-PO-05`** & **`M4-PO-08`**, and Batch 4 **`M4-PO-04`** (all **`PENDING`**).

---

### Decision 4: `CUR-03` — Keyboard Layout and Symbol Bundle Selection
- **Decision ID:** `CUR-03`
- **Status:** **`APPROVED, BUNDLE 1`** *(Compact `60`-key `VirtualKeyboard` matrix retained + `Escape` at Row `1`, Column `1` + `6` symbols deferred to Developer Mode + `D7` harmonization deferred to Stage `2.5.4+`: `C1-Remove` + `C2-DevOnly` + `C3-Compact-Esc`)*
- **Product Owner's Exact Instruction:**  
  - Recorded `CUR-03: APPROVED, BUNDLE 1`.  
  - Additional instructions / `Escape` placement: **`None`**  
  - Implementation authorization: **`NOT AUTHORIZED`** *(Policy recording only; **`NOT GRANTED`**)*
- **Recorded Decision Details:**
  1. Retain the existing compact `60`-key `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L17-L93` matrix (`46` Row `1–4` printable keys + `1` Spacebar = `47` unshifted inputs; `0` navigation/arrow keys); do not modify existing `60`-key physical mapping.
  2. Retain `Escape` at Row `1`, Column `1` (`desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L20`).
  3. Defer these six symbols from Module 4 (`MOD4_LES30` / `backend/src/main/resources/curriculum/lessons-v1.json#L554` and `MOD4_LES29–32`) strictly to Developer Mode ([`DeveloperMode.tsx#L13-L48`](../../desktop/src/pages/DeveloperMode.tsx#L13-L48)):
     - `#`
     - `>`
     - Backslash (`\`)
     - Pipe (`|`)
     - Grave accent (`` ` ``)
     - Tilde (`~`)
  4. Defer [`D7_ASSET_REQUIREMENTS.md`](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md) keyboard matrix harmonization to **Stage `2.5.4` or later**.
  5. Additional instructions / `Escape` placement: **`None`**.
  6. `en-US-ANSI-65` physical mapping remains **`NOT VERIFIED`**.
  7. Do not silently reconcile the `60`-key `VirtualKeyboard` (labeled `"65% Mechanical US-QWERTY"` at `desktop/src/features/typing-test/components/VirtualKeyboard.tsx#L139`) and `67`-key [`D7_ASSET_REQUIREMENTS.md#L34-L40`](../../design/D7-developer-mode/D7_ASSET_REQUIREMENTS.md#L34-L40) discrepancy.
  8. **Implementation `NOT AUTHORIZED`.**
- **Dependencies:** Builds on `M4-PO-03 Option C`; clarifies scope for still-pending `M4-PO-01`, `M4-PO-05`, `M4-PO-04`, and `M4-PO-08` (`design/D5-learning-mode/CURRICULUM_ROADMAP_SPECIFICATION.md#L195` `"Full 47 Keys"`).

---

### Decision 5: `CL-04` — Learning Mode Outbox Hardening *(Under `M4-PO-02 Option C` & `CL-01 YES`)*
- **Decision ID:** `CL-04`
- **Status:** **`APPROVED, OPTION 2`**
- **Approved Architecture:** **Rust-managed AppData JSON outbox using narrowly scoped Tauri commands.**
- **Product Owner's Exact Instruction:**  
  - Recorded `CL-04: APPROVED, OPTION 2`.  
  - Implementation authorization: **`NOT AUTHORIZED`** *(Policy recording only; **`NOT GRANTED`**)*

#### Mandatory Implementation Constraints (`1–8` — All Required Prior to / Within Future Authorized Implementation)
1. **Atomic writes:**
   - Use temporary-file writes followed by flush/sync and atomic replacement.
   - Prevent partial writes from corrupting the active outbox.
2. **Corruption recovery:**
   - Preserve unreadable or corrupted records.
   - Use backup recovery and non-destructive corruption quarantine.
   - Never replace a corrupted outbox with an empty queue silently.
3. **FIFO processing:**
   - Process pending learning completions in their original completion order (`createdAt`).
   - Ensure prerequisite lesson completion is committed before dependent lesson completion.
   - Prevent avoidable prerequisite-related HTTP `403` failures.
4. **Bounded retries with backoff:**
   - Define maximum retry attempts.
   - Implement exponential backoff for transient failures (network error, `8000ms` timeout (`desktop/src/services/api/apiClient.ts#L5`), `5xx`, or per-launch `401` refresh).
   - Define startup recovery and retry scheduling.
   - Do not retry permanent validation or conflict failures blindly.
5. **Immutable request payloads:**
   - Preserve the original `sessionId` UUID and complete validated request payload.
   - Do not mutate the payload during retries.
   - Preserve exact values required by `LearningService.isAttemptPayloadIdentical()` (`backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L538-L559`).
   - Never silently generate a replacement UUID for an existing attempt.
6. **Non-destructive quarantine:**
   - Preserve records receiving HTTP `400`, `403`, `404`, or `409` (`backend/src/main/java/com/typingtrainer/common/exception/GlobalExceptionHandler.java#L19-L135`, `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L251-L265`, `backend/src/main/java/com/typingtrainer/learning/curriculum/CurriculumRegistry.java#L261-L267`).
   - Keep diagnostic information.
   - Provide explicit inspect/export/manual-dismiss behavior.
   - Never silently delete quarantined records or overwrite previously committed database attempts.
7. **Concurrency protection:**
   - Prevent simultaneous outbox writes and duplicate queue drains.
   - Protect records during retry, acknowledgement, and application shutdown.
   - Ensure an acknowledged record cannot be accidentally restored as pending.
8. **Resolve the AppData path discrepancy before implementation (`MANDATORY PRE-IMPLEMENTATION PREREQUISITE — UNRESOLVED`):**
   - Investigate the discrepancy between `dirs::data_dir()` / `%APPDATA%` in Rust (`desktop/src-tauri/src/lib.rs#L76`, [`manager.rs#L162`](../../desktop/src-tauri/src/backend/manager.rs#L162)) and the `%LOCALAPPDATA%` location documented in `DATABASE.md#L29` and `#L36` *(canonical separately grouped modified database spec; identical `%LOCALAPPDATA%` text also appears in legacy `docs/DATABASE.md#L29` and `#L36`, retained in tree as a superseded copy)*.
   - Establish one authoritative application data location.
   - Ensure the outbox and SQLite database use the intended, documented location.
   - Record the verified path decision before implementation begins. *(This discrepancy is **NOT yet resolved**.)*

#### Additional Architectural Constraints (`CL-04 Option 2`)
- **No `V5` SQLite migration** is authorized by `CL-04`.
- **Do not store** `X-Request-Token`, secrets, arbitrary filesystem paths, or raw keystroke streams in outbox records ([`SECURITY.md#L168`](../../SECURITY.md#L168)).
- **Use narrowly scoped typed Tauri commands** ([`SECURITY.md#L129-L135`](../../SECURITY.md#L129-L135)).
- **Rust must resolve its own canonical AppData location;** do not accept arbitrary file paths from JavaScript ([`SECURITY.md#L79-L84`](../../SECURITY.md#L79-L84)).
- **Preserve `REV-01` idempotency compatibility** (`backend/src/main/java/com/typingtrainer/typing/service/SessionFingerprintService.java` principles & `backend/src/main/java/com/typingtrainer/learning/service/LearningService.java#L248-L259` and `#L538-L559`).
- **Activate the outbox strictly after Stage `5` completion.**
- **`CL-01` early-exit behavior remains unchanged** (abandoned Stages `1..k` never enter the outbox).
- **Implementation `NOT AUTHORIZED`.**

---

## 3. Batch 1 Completion & Non-Authorization Boundary

**Batch 1 Product Owner Decision Session: `COMPLETE` (`5/5` decisions recorded).**

**Implementation Authorization: `NOT GRANTED`.**

**Stage 2.5.3 Step 2: `NOT AUTHORIZED`.**

**REV-03: `NOT AUTHORIZED`.**

**Stage 2.5.3 Step 1: `NOT ACCEPTED`.**

> **Boundary Clarification:** Completion of the Batch 1 Product Owner decision session records policy direction for these five items only. It does **NOT** mark the project implementation-ready, does **NOT** accept `Stage 2.5.3 Step 1`, does **NOT** authorize `REV-03` or `Stage 2.5.3 Step 2` (or `Steps 3–4`), does **NOT** approve `M4-PO-01` or `M4-PO-04` through `M4-PO-08` (all `PENDING`), does **NOT** approve `CUR-01`, `CUR-02`, or `CUR-04` through `CUR-08` (all `PENDING`), does **NOT** resolve `en-US-ANSI-65` physical mapping verification (`NOT VERIFIED`), and does **NOT** resolve `CL-04` Constraint #8 (`dirs::data_dir()` vs `%LOCALAPPDATA%`). Separate explicit Product Owner review and authorization are required before any implementation begins.
