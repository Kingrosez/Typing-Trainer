# Next Stage Acceptance Criteria & Definition of Done — Stage 2.5.3

**Project:** Typing Trainer (Phase 3)  
**Target Stage:** Stage 2.5.3 — Learning Mode & Touch-Typing Curriculum (`SCR-301`–`SCR-304`)  
**Status:** Proposed Acceptance Specification — Subject to PO Sign-Off  
**Date:** 2026-11-25

---

## 1. Measurable Functional & Non-Functional Acceptance Criteria

| ID | Category | Measurable Criterion | Verification Method |
| :--- | :--- | :--- | :--- |
| **`AC-253-01`** | **Curriculum Roadmap (`SCR-301`)** | `/learning-mode` renders 4 sequential modules containing all 32 lessons. Only Module 1 Lesson 1 is unlocked initially for a new profile; locked items visibly show lock icon + text label (not color alone) and block drill entry. | Vitest RTL + Playwright E2E |
| **`AC-253-02`** | **Lesson Briefing (`SCR-302`)** | Displays lesson title, all required newly introduced keys highlighted initially (`PO-253-02-D05`), Module 4 opposite-hand `Shift` + target-key identification (`MOD4_LES25`–`32`), target thresholds (`minimumWpm`, `targetAccuracy`), accessible React + SVG Anatomical Hand Guide (canonical D2 5-color `Mint/Cream/Rose/Lavender/Slate` + non-color labels per `PO-253-02-D04`, plus optional compact SVG side-profile posture inset per `D03` without medically validated claim), and working `Start Drill` / `Back` controls. | Vitest RTL + `1440×900` Light/Dark screenshots |
| **`AC-253-03`** | **Interactive Drill (`SCR-303`)** | Untimed drill completes cleanly on the final character; multi-word `Backspace` works across prior words; `viewportLineChunker` restricts passage viewport to `<= 20` DOM line elements (`240px` 5-line window); `F1` toggles finger hint guide **without blurring typing focus**; `Esc` pauses `useMonotonicTimer`. | Vitest + RTL + Playwright CDP |
| **`AC-253-04`** | **Deterministic Stars & Capstone Gate (`SCR-304`)** | Star ratings follow §2 truth table identically across backend Java and frontend TypeScript (`PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2). Standard lessons pass at `>= 1` star (`>= 90.0%` Acc). Module Capstones (`08`, `16`, `24`, `32`) require **`>= 2` Stars WITH `>= 95.0%` Accuracy AND `Speed >= WPM_target`** (`20`/`30`/`40`/`50` WPM) to set `capstonePassed = true` and unlock Module `N+1`. Both `1`-star Capstones and speed-short `2`-star Capstones (`>= 98.0%` Acc, `Speed < WPM_target`) keep Module `N+1` **locked**. | JUnit 5 + Vitest + E2E SQLite verification |
| **`AC-253-05`** | **Daily Diminishing XP & Quality Gate** | Sessions with `< 30s` active time OR `< 20` words typed award `0` Base XP. Eligible sessions invoke `GamificationService.applyDiminishingReturns`: local day attempts `1–3` earn `100%`, `4–5` earn `50%`, and `6+` earn `0` Base XP while preserving `100%` of active practice seconds toward daily goals & streaks, plus idempotent one-time milestone bonuses (`+25` pass, `+15` 3-star, `+150` capstone). `SCR-304` displays the exact breakdown returned by backend. | JUnit 5 timezone & attempt boundary tests + E2E |
| **`AC-253-06`** | **Backend Idempotency & Data Isolation** | Resubmitting `POST /api/v1/learning/lessons/{lessonId}/complete` with the same `sessionId` produces zero duplicate `typing_sessions`, `lesson_attempts`, or `user_reward_ledger` rows and preserves exact `user_gamification.total_xp`. | MockMvc + Real Spring Boot SQLite test |
| **`AC-253-07`** | **Flyway `V3` Migration Safety** | Fresh DB startup (`V1->V2->V3`) and populated `V2->V3` upgrade succeed cleanly with 0 dropped V1/V2 rows, enforced foreign keys, and required daily-attempt index present. | Flyway + SQLite integration test (`TC-LEA-MIG-01`) |
| **`AC-253-08`** | **Dashboard Live Telemetry Sync** | Completed Learning Mode drills (`session_mode = 'LEARNING_MODE'`) appear in Dashboard practice time, recent sessions, streak updates, XP progression, and aggregate per-key telemetry (`key_telemetry` / `weakKeyRecommendations`) without distorting official Typing Test 15s/60s PB records (`is_official_benchmark = 0`). | Real Spring Boot E2E |
| **`AC-253-09`** | **WebView2 `F5`/`Ctrl+R` Safety (`GAP-13`)** | Pressing `F5` or `Ctrl+R` during active typing drills on Windows desktop Tauri WebView2 never triggers a native browser reload; `F1`, `Esc`, typing characters, and `Ctrl+1..8` shell navigation continue operating normally without input lag or focus loss. | Native Windows WebView2 acceptance checklist + JS capture test |
| **`AC-253-10`** | **Performance & Security Compliance** | Zero per-keystroke HTTP calls; `0` CDP main-thread Long Tasks `> 50ms` during scripted `SCR-303` typing; zero unescaped HTML rendering (`dangerouslySetInnerHTML`); `127.0.0.1` loopback + `X-Request-Token` enforced. | Playwright CDP check + Code security audit |
| **`AC-253-11`** | **Visual Completeness (`1440 × 900`)** | `SCR-301`, `SCR-302`, `SCR-303`, and `SCR-304` fit cleanly at `1440 × 900` in both Dark and Light themes with zero clipped text, visible focus outlines, and verified non-color mastery/error cues. | Dark & Light screenshot review (`1440×900`) |
| **`AC-253-12`** | **Zero Regressions** | All pre-existing `>= 275` Vitest tests, `>= 98` JUnit/Spring Boot tests, TypeScript check (`0` errors), ESLint check (`0` errors), and production build pass after final edit. | CI / local test suite output |
| **`AC-253-13`** | **XP Authority Contract (`GAP-09`)** | `GamificationService` is sole awarded-XP authority. Frontend previews (`resultsAnalytics.ts` / Learning preview) match Java rounding & multipliers (`correctCharacters`, `1.20x` tier, `0.50x < 80%`, zero synthetic `+100` PB bonus); unsubmitted/offline states strictly display `"Estimated"` rather than `"Awarded"`; duplicate requests return stored XP with zero ledger duplication. | Vitest + JUnit + RTL unsubmitted vs persisted UI assertions |
| **`AC-253-14`** | **Authoritative Benchmark Eligibility (`GAP-10`)** | `TypingSessionService.evaluateBenchmarkEligibility` excludes `"CODE"` and `"CUSTOM"` corpora identically to frontend; `isPayloadIdentical` validates corpus/pause fields; `15s` Sprint classification matches approved `PO-253-07` matrix; zero disagreement across parameterized frontend & backend boundary tests. | `TC-BENCH-01` + `TC-BENCH-BE-01` parameterized truth tables |
| **`AC-253-15`** | **Weak-Key CTA Safety (`GAP-07`)** | `SCR-203` weak-key practice CTA & placeholder `/skill-drills` drill buttons clearly indicate Phase 6 status / remain safely non-misleading per `PO-253-08`, without silently bouncing users to `/` or building Skill Drills prematurely. | RTL test + SCR-203 CTA inspection |

---

## 2. Deterministic 0–3 Star & Capstone Verification Matrix

*(Authoritative decision table per `design/D5-learning-mode/PEDAGOGICAL_CALCULATION_SPECIFICATION.md` §2 & §2.1: Module targets are `20` WPM [M1], `30` WPM [M2], `40` WPM [M3], `50` WPM [M4].)*

| Context | Accuracy Range | Speed Condition | Stars | Standard Next Lesson | Capstone Module Mastered / Next Mod? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Standard / Capstone** | `Accuracy < 90.0%` | Any Speed | **0 Stars** | **No** (Incomplete) | **No** (Incomplete) |
| **Standard / Capstone** | `90.0% <= Acc < 95.0%` | `Speed < WPM_target` OR `>= WPM_target` | **1 Star** | **Yes** (`Passed`) | **No** (`INCOMPLETE*` — Module Locked) |
| **Standard / Capstone** | `95.0% <= Acc < 98.0%` | `Speed < WPM_target` | **1 Star** | **Yes** (`Passed`) | **No** (`INCOMPLETE*` — Module Locked) |
| **Standard / Capstone** | `95.0% <= Acc < 98.0%` | `Speed >= WPM_target` | **2 Stars** | **Yes** (`Passed`) | **Yes** (`MASTERED` — Unlocks Module `N+1`) |
| **Standard / Capstone** | `Accuracy >= 98.0%` | `Speed < WPM_target` | **2 Stars** | **Yes** (`Passed`) | **No** (`INCOMPLETE*` — Speed Short, Locked) |
| **Standard / Capstone** | `Accuracy >= 98.0%` | `Speed >= WPM_target` | **3 Stars** | **Yes** (`Passed`) | **Yes** (`MASTERED` — Unlocks Module `N+1`) |

---

## 3. Definition of Done (Stage 2.5.3 Closure Checklist)

- [ ] All PO decisions (`PO-253-01` through `PO-253-09`) recorded and resolved prior to coding.
- [ ] Sequential Steps 1–4 implemented, reviewed, and accepted.
- [ ] All 15 measurable acceptance criteria (`AC-253-01`..`AC-253-15`) verified with observed tool output.
- [ ] Real Spring Boot JAR + clean SQLite E2E and V2->V3 upgrade test pass with concrete DB row evidence.
- [ ] Dark & Light `1440 × 900` screenshots verified for `SCR-301..304` (and non-regression on `SCR-202`).
- [ ] Documentation updated (`API_CONTRACT.md`, `DATABASE.md`, `PROJECT_STRUCTURE.md` if applicable).
- [ ] Zero prohibited additions (no Ollama/LLM, no cloud dependency, no global keylogging, no unapproved dependencies, no debug leftovers).

---

## 4. Product Owner Authorization Gate

**This document is a proposed readiness acceptance specification only.** No Stage 2.5.3 source code, Flyway migration, or dependency changes may start until the Product Owner formally resolves `PO-253-01`..`PO-253-09` and authorizes Stage 2.5.3 Step 1.
