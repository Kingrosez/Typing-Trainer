# TYPING TRAINER — MASTER REMAINING VALIDATION AND RELEASE HANDOVER

**Date:** `2026-12-14`
**Repository:** `Kingrosez/Typing-Trainer`
**Branch:** `feat/master-project-completion`
**Base (`origin/main`):** `c34b34368cba60ce2685dd395556de113d505a11` *(Merge PR #2)*
**Installer Artifact:** `desktop/src-tauri/target/release/bundle/msi/Typing Trainer_0.1.0_x64_en-US.msi`
**Installer Size / SHA-256:** `110,254,476` B (`105.15 MiB`) / `356C9A3599CAD3460702D60430D0971091E8146C54DF93BF1A94ECFC8C872978`
**Installer Signature Status:** **`NotSigned`** (`Get-AuthenticodeSignature`: `SignerCertificate = null`, `TimeStamperCertificate = null`)

---

## 1. Consolidated Release Handover Status Table

Status values strictly use `PASS`, `FAIL`, `BLOCKED`, `PENDING`, or `NOT APPLICABLE`.

| ID | Workstream | Status | Evidence | Remaining action | Owner |
|---|---|---|---|---|---|
| **RH-01** | GitHub PR | **BLOCKED** | `gh auth status` & `gh pr list --state all` returned `HTTP 401: Bad credentials` (`GITHUB_TOKEN` invalid in shell). Exact PR title & body staged in [PR_3_MASTER_COMPLETION_DESCRIPTION.md](PR_3_MASTER_COMPLETION_DESCRIPTION.md). | Open PR at `https://github.com/Kingrosez/Typing-Trainer/pull/new/feat/master-project-completion` (or refresh `gh` auth) and paste prepared description. | Product Owner / Repo Admin |
| **RH-02** | GitHub CI | **BLOCKED** | Remote CI workflows (`Backend CI`, `Frontend CI` + `e2e-integration`, `Desktop Rust CI`) cannot be queried or triggered via `gh` due to `HTTP 401`, and no PR #3 exists yet. | Once PR #3 is opened, confirm all 3 GitHub Actions workflows complete green against the final pushed SHA. | Product Owner / CI |
| **RH-03** | Backend regression | **PASS** | `.\mvnw.cmd -B test` (`2026-12-14`, Windows 11 Build `26300`): exit `0`, `Tests run: 158, Failures: 0, Errors: 0, Skipped: 0`. | None. | Completed |
| **RH-04** | Frontend regression | **PASS** | `typecheck`, `lint` (`0` errors, `4` pre-existing warnings), `vite build` (`2636` modules), Vitest `44/44` files (`43` + `ansi65SoftwareContract.test.ts` `5/5` post-fix; `396` total assertions; `p99 = 0.101 ms` @ 150 WPM). | None. | Completed |
| **RH-05** | Rust/Tauri regression | **PASS** | `cargo fmt --all -- --check && cargo clippy --all-targets --locked -- -D warnings && cargo test --locked` (`2026-12-14`): exit `0`, `17 passed; 0 failed` (`0.15s`). | None. | Completed |
| **RH-06** | Playwright E2E | **PASS** | `npm.cmd --prefix desktop run test:e2e` (`2026-12-14`): exit `0`, `5/5` journeys passing (`3.0m`) covering Dashboard, Settings persistence/backup, Arena 3D Ghost Glass + T1 Escape/focus, Learning Mode 3D Solid + 2D fallback + `MOD1_LES01` (`3★`, `+40 XP`, Gold Trophy), Achievements Platinum Trophy, Light theme 3D contrast & `prefers-reduced-motion`. | None. | Completed |
| **RH-07** | Offline/security audit | **PASS** | Static scan: `0` secret matches across `560` tracked text files; `0` unsafe HTML/`eval`/`new Function`/`blob:`/CDN/Ollama usages; `0` remote URLs in `dist/index.html`; `0` external HTTP requests during Playwright E2E; loopback `127.0.0.1` + `X-Request-Token` + minimal `capabilities/default.json` verified. | None. | Completed |
| **RH-08** | 3D asset validation | **PASS** | `trophyStage3D.test.tsx` (`3/3`) validated glTF magic, SHA-256, zero `extensionsRequired`, zero external image URIs, and embedded clips across `keyboard_60_ansi.glb` (`368,164` B), `hands_ergonomic_rig.glb` (`121,372` B), and `trophy_mastery.glb` (`270,252` B). Dark & Light theme screenshots inspected cleanly with zero trophy clipping. | None *(note: stylized hand anatomy realism remains subjective visual review for PO).* | Completed |
| **RH-09** | MSI build | **PASS** | `tauri:build -- --bundles msi` (`2026-12-14`, WiX v3.14, Temurin `21.0.12.1` JRE): exit `0`, `Typing Trainer_0.1.0_x64_en-US.msi` (`110,254,476` B, SHA-256 `356C9A35...872978`). `msiexec /a` extract booted Flyway `v5` + `/api/v1/health` (`UP`, `32` lessons, `12` achievements) with `JAVA_HOME=""` and `PATH=C:\Windows\System32;C:\Windows`. | None for build/extraction. | Completed |
| **RH-10** | Clean Windows installation | **BLOCKED** | `Get-VM` denied (`VirtualizationException`: requires Hyper-V Admins/Administrator); no Windows Sandbox or secondary clean VM is accessible in this non-elevated session. | Execute `WIN-LIFE-01..06` (§3 below) on a clean Windows 11 VM without system Java. | QA / Product Owner |
| **RH-11** | Restart and persistence | **BLOCKED** | Software persistence verified in Playwright E2E, but clean-VM installed-app restart (`WIN-LIFE-07..08`) requires an isolated Windows VM. | Execute `WIN-LIFE-07..08` (§3 below) on the clean VM. | QA / Product Owner |
| **RH-12** | Uninstallation | **BLOCKED** | Requires clean Windows VM install first (`WIN-LIFE-09`). | Execute uninstall step in `WIN-LIFE-09` (§3 below), verify `%LOCALAPPDATA%\TypingTrainer` data preserved. | QA / Product Owner |
| **RH-13** | Reinstallation | **BLOCKED** | Requires clean Windows VM install + uninstall first (`WIN-LIFE-09`). | Reinstall `.msi` in `WIN-LIFE-09` (§3 below), verify existing sessions/lessons intact without duplication. | QA / Product Owner |
| **RH-14** | Physical keyboard tests | **PENDING** | Software-testable rules verified (`ansi65SoftwareContract.test.ts` `5/5`, `TypingTestArena.test.tsx` `26/26`, `useKeyboardShortcuts.test.ts` `8/8`), but no physical hardware input execution is possible for the agent. | Run `WIN-KBD-01..09` and `WIN-KBD-OPT-PF` (§4 below) using a real physical ANSI keyboard in `app.exe`. | QA / Product Owner |
| **RH-15** | `en-US-ANSI-65` mapping | **PENDING** | Software matrix (`60` keys, `15.0u × 5`, `Escape` at Row 1 Col 1, `ShiftLeft`/`ShiftRight`, `Fn` non-interactive, all 95 ASCII + 32 lessons) verified. Physical hardware scan mapping remains unverified. | Complete physical scan-code mapping table in §4 below on a physical ANSI keyboard. | QA / Product Owner |
| **RH-16** | Code signing | **PENDING** | `Get-AuthenticodeSignature` confirms **`Status: NotSigned`**. No signing certificate exists in repo or host environment. | Select Option A (unsigned internal testing) or Option B (Authenticode EV/OV signing + timestamp) in §5 below. | Product Owner |
| **RH-17** | Stage 2.5.3 Step 1 PO acceptance | **PENDING** | **Kept `NOT ACCEPTED`** per governance policy until physical keyboard evidence (`RH-14`, `RH-15`) is recorded and reviewed by PO. | Review completed §4 checklist results and explicitly accept/hold Step 1. | Product Owner |
| **RH-18** | Final PO release approval | **PENDING** | Awaits `RH-01`, `RH-02`, `RH-10..RH-17` closure. | Issue formal release decision after PR CI, clean-VM lifecycle, physical keyboard, and signing decisions close. | Product Owner |

---

## 2. Detailed Closure Notes for Blocked & Pending Items

### RH-01 & RH-02 — GitHub PR & Remote CI (`BLOCKED`)
1. **What is incomplete:** PR #3 has not been created on GitHub and GitHub Actions workflow runs have not been inspected.
2. **Why:** `GITHUB_TOKEN` in this shell fails with `HTTP 401: Bad credentials`. No bypass was attempted.
3. **Missing evidence:** Live PR #3 URL, GitHub Actions run IDs/URLs for `Backend CI`, `Frontend CI` (`frontend-verify` + `e2e-integration`), and `Desktop Rust CI`, and green check conclusions for the pushed SHA.
4. **Owner:** Product Owner / Repo Admin.
5. **Exact steps:**
   1. Open `https://github.com/Kingrosez/Typing-Trainer/pull/new/feat/master-project-completion` in an authenticated browser (or run `gh pr create --base main --head feat/master-project-completion` after fixing `GITHUB_TOKEN`).
   2. Paste the title and body from [PR_3_MASTER_COMPLETION_DESCRIPTION.md](PR_3_MASTER_COMPLETION_DESCRIPTION.md).
   3. Wait for all CI workflows to finish and verify green results (record run URLs/IDs).
   4. Do **not** merge until PO explicitly approves.

### RH-10..RH-13 — Clean Windows VM `.msi` Lifecycle (`BLOCKED`)
1. **What is incomplete:** Full installed-app lifecycle (`WIN-LIFE-01..09`) on a genuinely clean Windows 11 VM without system Java.
2. **Why:** `Get-VM` fails without elevated Hyper-V privileges; Windows Sandbox is not available as an accessible CLI/VM in this session.
3. **Missing evidence:** VM metadata, `msiexec /i` exit code, installed launch screenshots, `tasklist`/`netstat` loopback & orphan checks, DB path check (`%LOCALAPPDATA%\TypingTrainer`), restart persistence, uninstall data retention, and reinstall integrity evidence.
4. **Owner:** QA / Product Owner.
5. **Exact steps:** Follow §3 below verbatim.

### RH-14, RH-15 & RH-17 — Physical ANSI Keyboard Validation & Step 1 Acceptance (`PENDING`)
1. **What is incomplete:** Real physical hardware keypress verification (`WIN-KBD-01..09`, `WIN-KBD-OPT-PF`, `en-US-ANSI-65` scan mapping) and PO Step 1 decision.
2. **Why:** Automated browser/DOM tests cannot substitute for physical hardware scan-code dispatch inside WebView2.
3. **Missing evidence:** Completed §4 checklist signed by tester + date, screenshots/screen recordings of reload suppression, `Esc` pause/resume focus return, and physical `ShiftLeft`/`ShiftRight` checks.
4. **Owner:** QA / Product Owner.
5. **Exact steps:** Follow §4 below on a physical ANSI keyboard inside the installed `Typing Trainer` desktop window, then submit for PO Step 1 sign-off.

### RH-16 — Code Signing (`PENDING`)
1. **What is incomplete:** MSI digital signature (`NotSigned`).
2. **Why:** No signing certificate is authorized or configured.
3. **Missing evidence:** Signed MSI `Get-AuthenticodeSignature` output (`Status: Valid` + trusted timestamp) if Option B is chosen, OR documented PO waiver for Option A internal testing.
4. **Owner:** Product Owner.
5. **Exact steps:** Choose Option A or Option B in §5 below.

---

## 3. Repeatable Clean Windows VM Test Procedure & Evidence Template (`WIN-LIFE-01..09`)

### Environment Prerequisites & Metadata (Fill During Execution)
- Windows Edition & Build: `_______________________` *(verify clean VM; no Java installed via `java -version` -> command not found)*
- Architecture / Free Disk Space: `x64 / ____ GB free`
- Prior Typing Trainer Install or `%APPDATA%`/`%LOCALAPPDATA%\TypingTrainer` Present?: `[ ] No (Verified Clean)`
- MSI File: `Typing Trainer_0.1.0_x64_en-US.msi` (`110,254,476` B, SHA-256 `356C9A3599CAD3460702D60430D0971091E8146C54DF93BF1A94ECFC8C872978`, Version `0.1.0`)

### Execution Checklist (`WIN-LIFE-01` .. `WIN-LIFE-09`)

| Test ID | Procedure | Expected Result | Actual Result | Pass/Fail | Evidence / Log Path | Tester & Date |
|---|---|---|---|---|---|---|
| `WIN-LIFE-01` | Run `msiexec /i "Typing Trainer_0.1.0_x64_en-US.msi" /l*v install.log` (or GUI installer). | Installer finishes cleanly with SmartScreen/unsigned warning only (if Option A); files placed in `%ProgramFiles%\Typing Trainer\`. | `PENDING` | `PENDING` | `install.log` | `________ / ________` |
| `WIN-LIFE-02` | Confirm installer exit code (`$LASTEXITCODE` / `echo %ERRORLEVEL%`) and Start Menu/Desktop shortcuts. | Exit code `0`; no error dialogs. | `PENDING` | `PENDING` | Exit code screenshot | `________ / ________` |
| `WIN-LIFE-03` | Disconnect network adapter (offline check) and launch Typing Trainer from Start Menu. | Main window opens (`1440×900`), zero DLL errors, zero remote asset failures, 3D assets render locally. | `PENDING` | `PENDING` | Launch screenshot | `________ / ________` |
| `WIN-LIFE-04` | Observe `StatusBar` and run `netstat -ano \| findstr LISTENING` + `tasklist /FI "IMAGENAME eq java.exe"`. | Bundled `jre\bin\java.exe` spawns on `127.0.0.1:<ephemeral>` only (never `0.0.0.0`); `StatusBar` transitions `Checking` → `Local API: Ready`. | `PENDING` | `PENDING` | `netstat` + screenshot | `________ / ________` |
| `WIN-LIFE-05` | Check `%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db` and `logs\backend.log`. | SQLite DB created under `%LOCALAPPDATA%`; Flyway migrations `v1–v5` succeed cleanly. | `PENDING` | `PENDING` | Directory & log tail | `________ / ________` |
| `WIN-LIFE-06` | Open Learning Mode and Achievements. | `32` lessons across `4` modules and `12` achievements render; 3D keyboard, hands, and trophy load locally. | `PENDING` | `PENDING` | Screenshots | `________ / ________` |
| `WIN-LIFE-07` | Complete `MOD1_LES01` or one Typing Test, close app cleanly (`Alt+F4` / Close button), verify `0` lingering `java.exe`, then relaunch. | Clean exit (`0` orphan `java.exe`); fresh launch reconnects on a new ephemeral loopback port. | `PENDING` | `PENDING` | `tasklist` + relaunch log | `________ / ________` |
| `WIN-LIFE-08` | Inspect Dashboard, Learning Mode, and Achievements after relaunch. | Prior session/lesson/XP/star progress persists intact with zero duplication or `SQLITE_BUSY`. | `PENDING` | `PENDING` | Screenshot | `________ / ________` |
| `WIN-LIFE-09` | Uninstall Typing Trainer via Windows Settings → Apps, check `%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db` still exists, then reinstall the `.msi` and relaunch. | Uninstall leaves user data intact; reinstall succeeds cleanly and displays identical prior progress with zero corruption or duplicate rows. | `PENDING` | `PENDING` | Post-uninstall dir + post-reinstall screenshot | `________ / ________` |

---

## 4. Physical ANSI Hardware Keyboard Validation Suite (`WIN-KBD-01..09`, `WIN-KBD-OPT-PF`, `en-US-ANSI-65`)

> **Governance Reminder:** **`Stage 2.5.3 Step 1` remains `NOT ACCEPTED`.** Execute these checks on a real physical US-ANSI keyboard inside the live Windows Tauri WebView2 binary (`app.exe`). Do not fill results using synthetic DOM/Playwright runs.

| Test ID | Purpose | Preconditions | Exact Physical Key Sequence | Expected Result | Actual Result | Pass/Fail | Evidence Required | Tester & Date |
|---|---|---|---|---|---|---|---|---|
| `WIN-KBD-01` | Reload block (`F5`, `Shift+F5`) | App open on `/` and in `SCR-202` (`<= 10s`). | Press `F5`, then `Shift+F5`. | WebView2 never reloads; `Local API: Ready` holds; in `SCR-202 <= 10s`, test resets cleanly in-app. | `PENDING` | `PENDING` | Screen recording / log | `____ / ____` |
| `WIN-KBD-02` | Accelerator reload block (`Ctrl+R`, `Ctrl+Shift+R`) | CapsLock OFF then ON; `/` and `SCR-202 <= 10s`. | Press `Ctrl+R` and `Ctrl+Shift+R` in both CapsLock states. | No WebView reload; `Ctrl+R` restarts cleanly `<= 10s`. | `PENDING` | `PENDING` | Observation + port continuity | `____ / ____` |
| `WIN-KBD-OPT-PF` | Print/Find suppression | App open on `/` and `SCR-202`. | Press `Ctrl+P`, then `Ctrl+F`. | Native Print dialog & Find bar do not open. | `PENDING` | `PENDING` | Screenshot / observation | `____ / ____` |
| `WIN-KBD-03` | Input isolation & prose typing | `SCR-202` active; `SCR-201` `<textarea>`. | Type prose (`Space`, `Backspace`, punctuation, `Enter`); type digits `1-8` inside `<textarea>`. | Zero dropped chars; no page scroll; `<textarea>` typing never fires global `Ctrl+1..8` nav. | `PENDING` | `PENDING` | Results screen capture | `____ / ____` |
| `WIN-KBD-04` | `F1` help safety | App open on `/` and `SCR-202`. | Press physical `F1`. | No Edge help tab hijacks app; typing focus stays intact. | `PENDING` | `PENDING` | Screenshot / observation | `____ / ____` |
| `WIN-KBD-05a` | Pause trigger (`Esc`) | `SCR-202` active `< 10s`. | Type 5 chars, press `Escape`. | `pause-modal` opens, timer freezes, partial progress preserved. | `PENDING` | `PENDING` | Pause screenshot | `____ / ____` |
| `WIN-KBD-05b` | Modal `Esc` resume & focus | `pause-modal` / `Ctrl+K` / `restart-confirm-modal` open. | Press `Escape`, then immediately type next letter without clicking. | Modal closes, run resumes, focus returns automatically to typing canvas; keystroke registers. | `PENDING` | `PENDING` | Immediate keystroke capture | `____ / ____` |
| `WIN-KBD-06a` | Global route nav | No modal or `<input>` focused. | Press `Ctrl+1`..`Ctrl+8`, `Ctrl+,`. | Routes cleanly across all 9 pages. | `PENDING` | `PENDING` | Nav check log | `____ / ____` |
| `WIN-KBD-06b` | Nav suppression in modal | `pause-modal` or `restart-confirm-modal` open. | Press `Ctrl+1`..`Ctrl+8`. | Route does not change behind modal; progress intact. | `PENDING` | `PENDING` | Route unchanged note | `____ / ____` |
| `WIN-KBD-07` | Active run protection (`> 10s`) | `SCR-202` active `> 10s`. | Press `F5`, `Ctrl+R`, `Shift+F5`, `Ctrl+Shift+R`, and pause-modal `Restart Test`. | `restart-confirm-modal` opens; zero reload, zero silent discard. | `PENDING` | `PENDING` | Confirm modal screenshot | `____ / ____` |
| `WIN-KBD-08` | Restart cancel & focus | `restart-confirm-modal` open (`> 10s`). | Click `"Keep Typing (Esc)"`, repeat via physical `Escape`. | Resumes with identical WPM/chars & immediate typing focus. | `PENDING` | `PENDING` | Continued typing log | `____ / ____` |
| `WIN-KBD-09` | Confirmed discard reset | `restart-confirm-modal` open (`> 10s`). | Click `"Discard & Restart"`. | Clean `IDLE` reset; zero orphaned session row in SQLite/History. | `PENDING` | `PENDING` | History count check | `____ / ____` |
| `ANSI-65-MAP-01` | Physical `en-US-ANSI-65` scan mapping | Live `SCR-202` or Learning Mode with 3D keyboard visible. | Press each of the `59` interactive keys on a real US-ANSI keyboard including distinct `ShiftLeft` (`KeyP`/`KeyJ`) and `ShiftRight` (`KeyA`/`KeyE`) chords; verify `Fn` is not assumed captured by DOM. | Correct physical 3D key depresses/highlights 1:1 with `KeyboardEvent.code`; `ShiftLeft` vs `ShiftRight` animate independently; `Backquote`/`Tilde` documented as Developer Mode symbols (`CUR-03 Bundle 1`). | `PENDING` | `PENDING` | Key-mapping log + video | `____ / ____` |

---

## 5. Code Signing & Distribution Readiness Options

**Current Verified MSI Metadata (`WindowsInstaller.Installer`):**
- `ProductName`: `Typing Trainer`
- `ProductVersion`: `0.1.0`
- `Manufacturer`: `typingtrainer` *(derived from bundle identifier `com.typingtrainer.app` — recommend setting a display publisher string in `tauri.conf.json` `bundle.publisher` before public commercial release)*
- `ProductCode`: `{0776E37D-4862-40C0-A70C-9A8EF2F5BBE1}`
- `UpgradeCode`: `{A7135C15-AA00-5686-B1BA-90123CDF36D2}`
- `Authenticode Signature`: **`NotSigned`**

### Option A: Unsigned Internal / Testing Distribution
- **Security & Trust Limitations:** Windows cannot verify publisher identity or tamper integrity automatically; distribute SHA-256 checksum (`356C9A35...872978`) alongside the file over a trusted channel.
- **Expected Warnings:** Windows Defender SmartScreen displays *"Windows protected your PC — Unknown publisher"* (requires clicking *More info → Run anyway*). Browser downloads may flag the installer as uncommon.
- **Acceptable Use:** Internal QA, clean-VM `WIN-LIFE-01..09` validation, and closed PO testing only. Not recommended for public end-user release.

### Option B: Authenticode-Signed Public Distribution
- **Certificate Requirements:** Organization Validation (OV) or Extended Validation (EV) Windows Code Signing Certificate (FIPS 140-2 hardware token / cloud HSM such as Azure Trusted Signing, DigiCert KeyLocker, or Sectigo). Self-signed certificates do not eliminate SmartScreen warnings for external users.
- **Signing & Timestamping Process:** Sign both `app.exe` and `Typing Trainer_0.1.0_x64_en-US.msi` using `signtool.exe sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256` (or configure Tauri `bundle.windows.certificateThumbprint` + `timestampUrl` / custom `signCommand`).
- **Required Secrets / CI Config:** Store certificate credentials exclusively in encrypted GitHub Actions secrets / HSM (never in the repository).
- **Verification Command:** `Get-AuthenticodeSignature "Typing Trainer_0.1.0_x64_en-US.msi"` must report `Status: Valid`, expected `SignerCertificate.Subject`, and a valid `TimeStamperCertificate`.

---

## 6. Final Product Owner Decision Summary

Only the following genuine decisions remain with the Product Owner (previously approved architecture, curriculum, 3D, and T1–T5 decisions are not re-asked):

1. **GitHub PR #3 Creation & Merge Authorization:** Open `https://github.com/Kingrosez/Typing-Trainer/pull/new/feat/master-project-completion`, verify green GitHub Actions CI, and authorize merge into `main`.
2. **Stage 2.5.3 Step 1 Formal Acceptance (`WIN-KBD-01..09`, `WIN-KBD-OPT-PF`, `en-US-ANSI-65`):** Execute §4 on physical ANSI hardware and sign off Step 1 (or hold with defects).
3. **Clean-VM MSI Release Sign-Off (`WIN-LIFE-01..09`):** Execute §3 on a clean Windows 11 VM without system Java.
4. **Distribution Signing Option & Publisher Metadata:** Choose **Option A** (unsigned internal testing) or **Option B** (Authenticode OV/EV signing + formal `bundle.publisher` display name) before public distribution.
