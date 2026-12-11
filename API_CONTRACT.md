# Typing Trainer - API Contract

**Status:** Initial API contract  
**API version:** `v1`  
**Base path:** `/api/v1`  
**Backend:** Spring Boot 3, Java 21  
**Persistence:** SQLite  
**Transport:** HTTP over loopback only  
**Last updated:** 12 November 2026

## 1. Purpose

This document defines the HTTP API contract between the Typing Trainer desktop frontend and its local Spring Boot backend.

The frontend owns the real-time typing interaction loop. It processes individual keystrokes locally and sends a request to the backend only when it needs application data or needs to persist a completed session.

The API is local-only. It is not a public or remote service.

## 2. API principles

- Use `/api/v1` as the versioned API base path.
- Use JSON for request and response bodies unless an endpoint explicitly states otherwise.
- Use ISO-8601 UTC timestamps, for example `2026-11-12T12:00:00Z`.
- Use UUID strings for client-generated session identifiers.
- Use request and response DTOs. Never expose JPA entities.
- Validate all request payloads.
- Use consistent error responses.
- Use pagination for potentially large collections.
- Keep all endpoints local and available offline.
- Do not send individual keystrokes to the backend.
- Do not include Ollama, LLM, or cloud AI endpoints.

## 3. Local service lifecycle and connectivity

The Tauri desktop shell starts the Spring Boot backend and owns its lifecycle.

### Requirements

- Spring Boot must bind only to `127.0.0.1`.
- The backend should use an available local port rather than assuming a fixed port is free.
- The selected port and a per-launch access credential or equivalent request protection mechanism must be communicated to the frontend through a controlled Tauri mechanism.
- Do not expose the credential to URLs, logs, analytics, or persistent frontend storage.
- The desktop shell must stop the backend during application shutdown.
- The frontend must show a recoverable error if the backend cannot start or becomes unavailable.

The precise bootstrap handshake is a desktop integration concern and must be finalized with the Tauri implementation. It is not a public API endpoint.

## 4. Common conventions

### 4.1 Content type

Requests with JSON bodies must send:

```http
Content-Type: application/json
Accept: application/json
```

### 4.2 Identifier format

IDs are UUID strings unless stated otherwise.

Example:

```json
{
  "sessionId": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c"
}
```

### 4.3 Pagination

Collection endpoints that support pagination use:

| Parameter | Type | Default | Description |
|---|---|---:|---|
| `page` | integer | `0` | Zero-based page index |
| `size` | integer | `20` | Page size, with a server-enforced maximum |
| `sort` | string | endpoint-specific | Supported sort field and direction |

Example:

```http
GET /api/v1/sessions?page=0&size=20&sort=completedAt,desc
```

Response:

```json
{
  "items": [],
  "page": 0,
  "size": 20,
  "totalItems": 0,
  "totalPages": 0
}
```

Do not accept arbitrary entity property names as sort fields. Each endpoint must whitelist supported sort fields.

### 4.4 Error response

Use a consistent error shape:

```json
{
  "timestamp": "2026-11-12T12:00:00Z",
  "status": 400,
  "code": "VALIDATION_ERROR",
  "message": "The request contains invalid fields.",
  "path": "/api/v1/sessions",
  "fieldErrors": [
    {
      "field": "durationSeconds",
      "message": "must be greater than zero"
    }
  ],
  "traceId": "a2c5a60e-4e26-46f5-b4d1-37a38e7192d7"
}
```

Rules:

- `fieldErrors` may be omitted when there are no field-specific errors.
- `traceId` should be a request correlation identifier, not a stack trace.
- Never return stack traces, SQL statements, filesystem paths, or secrets.
- Messages should be safe for display or mapping to user-friendly frontend text.
- Use stable error `code` values for frontend handling.

Recommended error codes:

| HTTP status | Code | Meaning |
|---:|---|---|
| 400 | `VALIDATION_ERROR` | Request validation failed |
| 401 | `UNAUTHORIZED` | Local request authentication failed |
| 403 | `FORBIDDEN` | Request is not permitted |
| 404 | `RESOURCE_NOT_FOUND` | Requested resource does not exist |
| 409 | `RESOURCE_CONFLICT` | Duplicate or conflicting operation |
| 413 | `PAYLOAD_TOO_LARGE` | Request exceeds allowed size |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Unsupported request content type |
| 429 | `RATE_LIMITED` | Request limit exceeded, if configured |
| 500 | `INTERNAL_ERROR` | Unexpected server failure |
| 503 | `SERVICE_UNAVAILABLE` | Backend is not ready or is shutting down |

## 5. Domain models

These are API-level representations. They are not database entity definitions.

### 5.1 Profile

```json
{
  "id": "2e03a2dd-6ac7-45bd-99e2-0b5bc8c0ac52",
  "displayName": "Local User",
  "createdAt": "2026-11-12T12:00:00Z",
  "updatedAt": "2026-11-12T12:00:00Z"
}
```

The initial release may support a single local profile. Do not build multi-user authentication unless product scope changes.

### 5.2 Typing session

```json
{
  "sessionId": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c",
  "mode": "TIMED",
  "sourceType": "BUILT_IN",
  "sourceId": "passage-001",
  "durationSeconds": 60,
  "elapsedSeconds": 58.4,
  "totalCharacters": 245,
  "correctCharacters": 239,
  "incorrectAttempts": 6,
  "uncorrectedErrors": 2,
  "grossWpm": 50.43,
  "netWpm": 48.36,
  "accuracy": 97.55,
  "completedAt": "2026-11-12T12:00:00Z",
  "keyStats": [
    {
      "key": "e",
      "attempts": 24,
      "errors": 1
    }
  ]
}
```

The metric fields are supplied by the frontend for session persistence, but the backend must validate their ranges and consistency. Where practical, the backend should recompute derived values from submitted raw statistics using the same documented calculation policy. It must not blindly trust arbitrary client-supplied metrics.

`sourceType` values:

- `BUILT_IN`
- `CUSTOM`
- `LESSON`
- `DEVELOPER`

`mode` values:

- `TIMED`
- `PASSAGE`
- `PRACTICE`

The final enum set must match the implemented product modes.

### 5.3 Lesson

```json
{
  "id": "home-row-01",
  "title": "Home Row Basics",
  "description": "Practice the home row keys.",
  "level": "BEGINNER",
  "order": 1,
  "estimatedMinutes": 5,
  "isUnlocked": true,
  "exerciseIds": ["exercise-home-row-01"]
}
```

### 5.4 Exercise

```json
{
  "id": "exercise-home-row-01",
  "title": "Home Row Words",
  "category": "HOME_ROW",
  "level": "BEGINNER",
  "content": "asdf jkl; sad flask",
  "language": "en",
  "tags": ["home-row", "accuracy"]
}
```

### 5.5 Application settings

```json
{
  "theme": "SYSTEM",
  "soundEnabled": false,
  "showKeyboard": true,
  "showLiveWpm": true,
  "defaultTestDurationSeconds": 60,
  "keyboardLayout": "US_QWERTY",
  "reducedMotion": false
}
```

## 6. Profile endpoints

### GET `/profile`

Retrieve the current local profile.

**Success:** `200 OK`

### PUT `/profile`

Update the current local profile.

Request:

```json
{
  "displayName": "Local User"
}
```

**Success:** `200 OK`

Validation:

- Trim leading and trailing whitespace.
- Display name must not be blank.
- Define and enforce a reasonable maximum length.
- Do not accept a client-supplied profile ID.

## 7. Lesson endpoints

### GET `/lessons`

List lessons.

Optional query parameters:

- `level`: `BEGINNER`, `INTERMEDIATE`, or `ADVANCED`
- `category`: lesson category
- `page`, `size`: pagination

**Success:** `200 OK`

### GET `/lessons/{lessonId}`

Retrieve lesson details, including ordered exercise references.

**Success:** `200 OK`  
**Not found:** `404 RESOURCE_NOT_FOUND`

> [!NOTE]
> **Legacy Draft Superseded for Learning Mode (`§10.2`):** The `/lessons/{lessonId}/progress` endpoints below reflect the pre-Stage 2.5.3 draft contract and are superseded for Learning Mode by **§10.2** (`/api/v1/learning/progress`, `/api/v1/learning/lessons/{lessonId}`, and `/api/v1/learning/lessons/{lessonId}/complete` per `PO-253-04` and §18 #7).

### GET `/lessons/{lessonId}/progress`

Retrieve the local user's progress for a lesson.

**Success:** `200 OK`

Example:

```json
{
  "lessonId": "home-row-01",
  "status": "IN_PROGRESS",
  "completedExercises": 2,
  "totalExercises": 5,
  "bestAccuracy": 98.2,
  "lastPracticedAt": "2026-11-12T12:00:00Z"
}
```

### PUT `/lessons/{lessonId}/progress`

Update progress after an exercise is completed.

Request:

```json
{
  "exerciseId": "exercise-home-row-01",
  "completed": true,
  "bestAccuracy": 98.2
}
```

**Success:** `200 OK`

The backend must verify that the lesson and exercise relationship is valid.

## 8. Exercise endpoints

### GET `/exercises`

List practice exercises.

Optional filters:

- `category`
- `level`
- `tag`
- `page`
- `size`

**Success:** `200 OK`

### GET `/exercises/{exerciseId}`

Retrieve one exercise.

**Success:** `200 OK`  
**Not found:** `404 RESOURCE_NOT_FOUND`

### POST `/exercises`

Create a user-defined exercise.

Request:

```json
{
  "title": "My Practice Passage",
  "category": "CUSTOM",
  "level": "INTERMEDIATE",
  "content": "Practice text goes here.",
  "language": "en",
  "tags": ["custom"]
}
```

**Success:** `201 Created`

The backend must enforce content length and allowed field values. Imported or user-authored content must be treated as untrusted data.

### DELETE `/exercises/{exerciseId}`

Delete a user-created exercise only.

**Success:** `204 No Content`  
**Conflict:** `409 RESOURCE_CONFLICT` if the exercise is protected or cannot be deleted under the retention policy.

Bundled exercises must not be deletable through this endpoint.

## 9. Typing test configuration

### GET `/tests/config`

Retrieve supported typing test configuration options.

Example response:

```json
{
  "durationsSeconds": [15, 30, 60, 120],
  "customDuration": {
    "enabled": true,
    "minimumSeconds": 15,
    "maximumSeconds": 600
  },
  "modes": ["TIMED", "PASSAGE", "PRACTICE"],
  "allowBackspace": true,
  "allowPaste": false
}
```

The values are product configuration, not assumptions that the frontend should hardcode.

**Success:** `200 OK`

## 10. Typing session endpoints

### POST `/sessions`

Save a completed typing session using deterministic, concurrency-safe payload idempotency (`REV-01`, `V4`).

Request (`TypingSessionSubmissionRequest` — 16 top-level fields + 4 `KeyTelemetryDto` fields):

```json
{
  "sessionId": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c",
  "grossWpm": 50.43,
  "netWpm": 48.36,
  "accuracy": 97.55,
  "totalErrors": 6,
  "rawCharacters": 245,
  "correctCharacters": 239,
  "durationSeconds": 59.4,
  "passage": "the quick brown fox",
  "sessionMode": "TYPING_TEST",
  "testDurationTarget": 60,
  "corpusType": "STANDARD",
  "pauseCount": 0,
  "cumulativePauseSeconds": 0.0,
  "keyTelemetry": [
    {
      "keyChar": "e",
      "opportunities": 24,
      "errors": 1,
      "totalLatencyMs": 2840
    }
  ],
  "telemetryOverflow": false
}
```

**Success:**
- **`201 Created`** on first-time persistence of `sessionId` (inserts `typing_sessions`, optional `key_telemetry`, and idempotent `user_reward_ledger` reward in a single atomic write transaction).
- **`200 OK`** on an exact verified idempotent replay whose computed canonical SHA-256 fingerprint (`version: 1`) matches the persisted `payload_fingerprint` for `sessionId` (returns the previously committed session response without creating duplicate rows or duplicate XP).

Response (`TypingSessionResponse`):

```json
{
  "id": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c",
  "grossWpm": 50.43,
  "netWpm": 48.36,
  "accuracy": 97.55,
  "totalErrors": 6,
  "rawCharacters": 245,
  "correctCharacters": 239,
  "durationSeconds": 59.4,
  "passage": "the quick brown fox",
  "completedAt": "2026-11-26T12:00:00Z",
  "sessionMode": "TYPING_TEST",
  "xpEarned": 25,
  "isOfficialBenchmark": true
}
```

**Conflict (`409 RESOURCE_CONFLICT`):**
- Returned when `sessionId` already exists and EITHER:
  - the incoming canonical SHA-256 `payload_fingerprint` differs from the stored `payload_fingerprint`, OR
  - the stored record is a legacy pre-V4 row with `payload_fingerprint IS NULL` or blank (fail closed; no fabricated backfill is performed).

**Validation / Malformed JSON (`400`):**
- Rejected before write transaction acquisition via strict Jackson deserialization (`StrictFiniteDoubleDeserializer`, `StrictIntegerDeserializer`, `StrictStringDeserializer`, `StrictBooleanDeserializer` — no string-to-number coercion, float-to-int truncation, int-to-string coercion, `"true"`-to-boolean coercion, or `NaN`/`Infinity`) and Jakarta Bean Validation + `KeyTelemetrySupport.validateTelemetryEntries`.

Idempotency & canonicalization (`v1`, `SessionFingerprintService`):

- `sessionId` must be a valid UUID (`java.util.UUID`) and is canonicalized to lowercase hyphenated form before hashing and lookup.
- Canonical SHA-256 v1 covers `"version": 1` plus all 16 request fields in lexicographical key order: `accuracy`, `corpusType`, `correctCharacters`, `cumulativePauseSeconds`, `durationSeconds`, `grossWpm`, `keyTelemetry` (elements sorted by `keyChar`, `opportunities`, `errors`, `totalLatencyMs` with object keys `errors`, `keyChar`, `opportunities`, `totalLatencyMs`), `netWpm`, `passage`, `pauseCount`, `rawCharacters`, `sessionId`, `sessionMode`, `telemetryOverflow`, `testDurationTarget`, `totalErrors`.
- Missing optional fields normalize to deterministic defaults solely for canonicalization (`passage=""`, `sessionMode="TYPING_TEST"`, `testDurationTarget=60`, `corpusType="STANDARD"`, `pauseCount=0`, `cumulativePauseSeconds=0.0`, `telemetryOverflow=false`, `keyTelemetry=[]`). Exact string values such as `""` vs `"TYPING_TEST"` and case differences remain distinct.
- Finite floating-point values normalize `-0.0` to `0.0` and strip trailing fractional zeros while keeping at least one decimal digit (e.g., `72`, `72.0`, and `72.000` serialize identically as `72.0`, while `95.0 != 95.0001`).
- Key telemetry characters normalize `" "` -> `"Space"`, `"\n"` -> `"Enter"`, `"\t"` -> `"Tab"`; encounter order in `keyTelemetry` is canonicalized by sorting.
- When `telemetryOverflow = true`, all submitted `keyTelemetry` entries are still strictly validated and included in the SHA-256 canonical fingerprint, while `key_telemetry` row insertion is skipped and `telemetry_overflow` is persisted as `1`/`true`.
- Write submission executes `BEGIN IMMEDIATE` in SQLite via `SqliteImmediateJpaDialect` inside an isolated `REQUIRES_NEW` write transaction; any concurrent primary-key `DataIntegrityViolationException` rolls back transaction 1 cleanly and executes a fresh `REQUIRES_NEW` read-only transaction to return `200 OK` (fingerprint match) or `409 Conflict` (mismatch or legacy `NULL` fingerprint). Unrelated persistence/constraint errors propagate cleanly as `500` rather than being misclassified as `409`.
- The frontend should retain a completed result temporarily if the backend is unavailable and retry safely using the exact original payload.

Validation requirements:

- Required metrics (`sessionId`, `grossWpm`, `netWpm`, `accuracy`, `totalErrors`, `rawCharacters`, `correctCharacters`, `durationSeconds`) are non-null and bounded (`accuracy` within `0.0..100.0`, `durationSeconds > 0`, counts `>= 0`).
- Optional bounds when supplied: `testDurationTarget >= 1`, `pauseCount >= 0`, `cumulativePauseSeconds >= 0.0`, `passage` length `<= 10000`, `keyTelemetry` size `<= 100`.
- Key-stat values must belong to the approved 97 US QWERTY inputs (`"Space"`, `"Enter"`, `"Tab"`, or printable ASCII 32..126), have unique normalized `keyChar` entries, non-null integers (`>= 0`), and `errors <= opportunities`.
- Telemetry and overflow payloads are validated unconditionally before canonical hashing and database write acquisition.

Do not include every raw keystroke event in the request; submit per-key aggregated telemetry (`<= 100` unique normalized keys) only.

### GET `/sessions`

Retrieve session history with pagination and sorting.

Supported query parameters:

- `page`: zero-based page index (default `0`)
- `size`: page size (default `20`, dashboard tables use `5`)
- `sort`: sort field and direction (e.g. `completedAt,desc`)

Example response:

```json
{
  "items": [
    {
      "id": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c",
      "grossWpm": 75.0,
      "netWpm": 72.4,
      "accuracy": 98.4,
      "totalErrors": 2,
      "rawCharacters": 362,
      "correctCharacters": 360,
      "durationSeconds": 60.0,
      "passage": "Sample text",
      "completedAt": "2026-11-20T10:00:00Z",
      "sessionMode": "TYPING_TEST",
      "testDurationTarget": 60,
      "isOfficialBenchmark": true,
      "xpEarned": 50
    }
  ],
  "page": 0,
  "size": 5,
  "totalItems": 142,
  "totalPages": 29
}
```

**Success:** `200 OK`

### GET `/sessions/{sessionId}`

Retrieve one saved session and its summary statistics.

**Success:** `200 OK`  
**Not found:** `404 RESOURCE_NOT_FOUND`

### DELETE `/sessions/{sessionId}`

Delete one locally stored session, if session deletion is enabled in product settings.

**Success:** `204 No Content`  
**Not found:** `404 RESOURCE_NOT_FOUND`

Deletion policy must account for dependent key statistics and analytics. Use a transaction and explicit foreign-key behavior.

## 10.2 Stage 2.5.3 Learning Mode, XP Authority & Benchmark Updates

This section records the implemented Stage 2.5.3 Step 1 contracts (superseding the legacy §7 `/lessons/{lessonId}/progress` draft where `/api/v1/learning/*` applies).

### Authoritative Learning Mode Endpoints (`/api/v1/learning`)

All Learning endpoints accept an optional `X-Timezone` request header (IANA zone ID such as `America/New_York`; invalid/absent headers safely fall back to `ZoneId.systemDefault()`). Canonical curriculum definitions (`4` modules, `32` lessons, catalog version `1.0.0`) live in immutable `lessons-v1.json`.

- **GET `/learning/progress`** — Returns `200 OK` with `LearningProgressResponse` (`catalogVersion`, `totalLessons`, `completedLessons`, `totalStarsEarned`, `maxPossibleStars`, `overallCompletionPercentage`, `modules` as `ModuleProgressDto[]`, `lessons` as `LessonProgressSummaryDto[]`). Initializes `MOD1_LES01` unlocked on first access if uninitialized.
- **GET `/learning/lessons/{lessonId}`** — Returns `200 OK` with `LessonDetailResponse` (curriculum metadata, `practiceText`, target/pass/mastery/three-star thresholds, user progress, and `attemptsToday` / `remainingFullXpAttemptsToday`), or `404 Not Found` (`ResourceNotFoundException`) when `lessonId` does not exist.
- **POST `/learning/lessons/{lessonId}/complete`** — Accepts `@Valid LessonCompletionRequest` (`sessionId`, `grossWpm`, `netWpm`, `accuracy`, `totalErrors`, `rawCharacters`, `correctCharacters`, `durationSeconds`, `passage`, optional `keyTelemetry` max 100 entries, `telemetryOverflow`):
  - **`201 Created`** (`idempotentReplay: false`) on newly persisted completion (`typing_sessions` with `session_mode = "LEARNING_MODE"`, normalized `key_telemetry`, `lesson_attempts`, `learning_progress`, `user_reward_ledger`, `user_gamification`).
  - **`200 OK`** (`idempotentReplay: true`) on identical replay of the same `sessionId` and `lessonId` (zero duplicate XP or attempt rows).
  - **`400 Bad Request`** on Bean Validation failure or `> 100` key telemetry entries.
  - **`403 Forbidden`** (`ForbiddenOperationException`) when `lessonId` is currently locked.
  - **`404 Not Found`** (`ResourceNotFoundException`) when `lessonId` does not exist.
  - **`409 Conflict`** (`ConflictException`) when reusing `sessionId` with a different `lessonId` or altered metric payload.
  - **Response:** `LessonCompletionResponse` (`sessionId`, `lessonId`, `moduleId`, `starsEarned`, `bestStars`, `isCompleted`, `isPassed`, `capstonePassed`, `unlockedLessonIds`, `xpAwarded`, `xpBreakdown` [`baseXp`, `accuracyMultiplier`, `adjustedBaseXp`, `diminishedBaseXp`, `qualityGateMet`, `firstTimeBonusXp`, `threeStarBonusXp`, `moduleMasteryBonusXp`, `dailyGoalBonusXp`], `attemptNumberToday`, `diminishingReturnsFactor`, `idempotentReplay`, `updatedUserStatus`).

### GAP-09: Authoritative XP Contract

- `GamificationService` computes authoritative XP: `calculateBaseXp = roundHalfUp((correctCharacters / 5.0) * 0.2) + roundHalfUp((durationSeconds / 60.0) * 5.0)`, then multiplies by the tier factor (`>=98%: 1.50`, `95-97.9%: 1.20`, `90-94.9%: 1.00`, `80-89.9%: 0.75`, `<80%: 0.50`) with `HALF_UP` rounding (`+0` fabricated PB bonus), and posts idempotent reward ledger rows.
- Learning lessons apply quality gating (`durationSeconds >= 30.0` AND words `>= 20.0`) and daily per-lesson diminishing returns (`1-3 = 1.0`, `4-5 = 0.5`, `6+ = 0.0`) plus one-time pass (`+25`), three-star (`+15`), and module capstone mastery (`+150`) bonuses.
- Frontend previews strictly match backend formulas and render unsubmitted/pending/failed XP as `Estimated`, switching to `Awarded` only after confirmed backend sync.

### GAP-10: Typing Test Benchmark Eligibility & Session Idempotency Scope

- Backend `TypingSessionService` and frontend `standardCorpora` / `resultsAnalytics` enforce approved **PO-253-07 Option B** plus the actual completion-duration gate (`durationSeconds >= testDurationTarget - 1.0`): non-blank `sessionMode === "TYPING_TEST"` (`null`/omitted optional request field defaults to `"TYPING_TEST"`, whereas blank/whitespace `""` returns `false`), non-blank approved standard corpus (`STANDARD`, `COMMON`, `COMMON_WORDS`, `QUOTES`, `SENTENCES`; `null`/omitted optional field defaults to `"STANDARD"`, whereas blank/whitespace `""` returns `false`), and `accuracy >= 95.0`. `CODE` (Developer Mode), `CUSTOM`, blank/unapproved corpora or modes, `LEARNING_MODE`, `DEVELOPER_MODE`, insufficient actual duration (`< 14.0s` for `15s` Sprint or `< 59.0s` for `60s` Standard), and non-15/60 durations (`30`, `120`, custom) return `false`.
- Category rules remain strictly disjoint:
  - **15-second Sprint (`best15sWpm`):** `testDurationTarget == 15` and `durationSeconds >= 14.0`; no pause-count or cumulative pause-duration restriction. A qualifying Sprint updates only `best15sWpm` and never updates `best60sWpm`.
  - **60-second Standard (`best60sWpm`):** `testDurationTarget == 60`, `durationSeconds >= 59.0`, `pauseCount <= 2`, and `cumulativePauseSeconds <= 60.0`. A qualifying Standard test updates only `best60sWpm` and never updates `best15sWpm`.
- **Session Payload Idempotency (`REV-01` — Resolved via `V4`):** `V4__add_session_audit_and_fingerprint.sql` extends `typing_sessions` with `corpus_type`, `pause_count`, `cumulative_pause_seconds`, `telemetry_overflow`, `payload_fingerprint` (SHA-256 hex, `length=64`), and `payload_fingerprint_version`. `POST /sessions` hashes all 16 request fields and canonicalized `keyTelemetry` entries (retaining telemetry items in the hash even when `telemetryOverflow = true`), returns `201 Created` on initial write and `200 OK` only when stored `payload_fingerprint` matches, and fails closed with `409 RESOURCE_CONFLICT` on any payload mutation or when replaying a historical pre-V4 row with `payload_fingerprint IS NULL`.

## 10.1 Dashboard endpoints

### GET `/dashboard/summary`

Retrieve comprehensive telemetry and metrics powering Dashboard widgets W-01 through W-10.

Optional query parameter:
- `clientTimeZone`: IANA time zone identifier (e.g. `America/New_York`, `UTC`) to accurately compute local calendar-day boundaries for daily goals, weekly activity, and streaks.

Example response:

```json
{
  "userStatus": {
    "displayName": "Alex",
    "currentLevel": 12,
    "currentTier": "Apprentice Touch Typist",
    "totalXp": 2450,
    "xpProgressInLevel": 450,
    "xpRequiredForNextLevel": 1000,
    "levelProgressPercentage": 45.0,
    "currentStreakDays": 5,
    "longestStreakDays": 14,
    "freezeShieldsAvailable": 2
  },
  "dailyGoal": {
    "targetMinutes": 20,
    "completedSecondsToday": 1320,
    "remainingSecondsToday": 0,
    "progressPercentage": 100.0,
    "isCompletedToday": true
  },
  "primaryMetrics": {
    "bestWpm": 72.0,
    "averageWpm": 58.3,
    "accuracy": 96.4,
    "totalPracticeSeconds": 66900.0,
    "completedSessionCount": 142,
    "currentSessionWpm": 64.0
  },
  "weeklyActivity": [
    {
      "dayOfWeek": "Mon",
      "date": "2026-11-16",
      "durationSeconds": 1500,
      "goalMet": true,
      "isToday": false
    }
  ],
  "wpmTrend": [
    {
      "sessionId": "sess-01",
      "netWpm": 52.0,
      "grossWpm": 54.0,
      "accuracy": 96.3,
      "totalErrors": 2,
      "completedAt": "2026-11-14T09:00:00Z"
    }
  ],
  "weakKeyRecommendations": [
    {
      "keyChar": "r",
      "errorRate": 0.142,
      "accuracy": 85.8,
      "opportunities": 85,
      "errors": 12,
      "wpi": 0.48,
      "tier": "Weak",
      "explanation": "Key 'r' has an error rate of 14.2% across 85 opportunities.",
      "consecutiveCleanSessions": 0,
      "isMastered": false
    }
  ],
  "weakKeyOverview": {
    "overallStatus": "WEAK",
    "headline": "Algorithmic Weak-Key Remediation",
    "explanation": "Elevated friction detected on key reaches. Dedicated target-key drills recommended to restore motor cadence.",
    "weakKeyCount": 1,
    "developingKeyCount": 0,
    "stableKeyCount": 2,
    "masteredKeyCount": 1
  },
  "personalBests": {
    "best15sWpm": 84.0,
    "best60sWpm": 72.0,
    "bestDevModeWpm": 58.0,
    "longestSessionSeconds": 2520.0,
    "best15sAccuracy": 97.5,
    "best60sAccuracy": 96.4,
    "bestDevModeAccuracy": 95.2,
    "longestSessionAccuracy": 94.8,
    "best15sDate": "2026-11-19T14:00:00Z",
    "best60sDate": "2026-11-18T16:30:00Z",
    "bestDevModeDate": "2026-11-15T10:15:00Z",
    "longestSessionDate": "2026-11-12T11:00:00Z"
  },
  "recentSessions": [
    {
      "id": "c8b40bb5-8b79-4c85-b2a4-7ec7cda9f21c",
      "sessionMode": "TYPING_TEST",
      "netWpm": 72.4,
      "grossWpm": 75.0,
      "accuracy": 98.4,
      "totalErrors": 2,
      "durationSeconds": 60.0,
      "xpEarned": 50,
      "completedAt": "2026-11-20T10:00:00Z",
      "isOfficialBenchmark": true
    }
  ]
}
```

**Success:** `200 OK`

### PUT `/dashboard/daily-goal`

Update the user's daily practice goal target in minutes.

Request body:
```json
{
  "targetMinutes": 30
}
```

Validation rules:
- `targetMinutes` must be between `1` and `120` inclusive (`@Min(1) @Max(120)`).

Response: Updated `DailyGoalDto` object.

**Success:** `200 OK`  
**Validation failure:** `400 BAD_REQUEST`

## 11. Analytics endpoints

### GET `/analytics/overview`

Retrieve dashboard summary metrics.

Optional query parameter:

- `period`: `TODAY`, `LAST_7_DAYS`, `LAST_30_DAYS`, `ALL_TIME`

Example response:

```json
{
  "period": "LAST_7_DAYS",
  "totalSessions": 12,
  "totalPracticeMinutes": 45.5,
  "averageWpm": 48.2,
  "bestWpm": 62.1,
  "averageAccuracy": 96.8,
  "currentStreakDays": 3
}
```

**Success:** `200 OK`

### GET `/analytics/trends`

Retrieve time-series performance data.

Query parameters:

- `from`
- `to`
- `groupBy`: `DAY` or `WEEK`

Example response:

```json
{
  "items": [
    {
      "date": "2026-11-12",
      "sessionCount": 3,
      "averageWpm": 48.2,
      "averageAccuracy": 96.8
    }
  ]
}
```

**Success:** `200 OK`

### GET `/analytics/weak-keys`

Retrieve key-level performance statistics.

Optional query parameters:

- `from`
- `to`
- `minimumAttempts`, defaulted by backend

Example response:

```json
{
  "items": [
    {
      "key": "e",
      "attempts": 120,
      "errors": 9,
      "errorRate": 7.5
    }
  ]
}
```

**Success:** `200 OK`

The backend must use a meaningful minimum sample size before identifying a weak key. Sort by error rate or another documented metric, and avoid implying statistical certainty from very small samples.

## 12. Achievements endpoints

### GET `/achievements`

List achievement definitions and the user's earned state.

Example response:

```json
{
  "items": [
    {
      "id": "first-test",
      "title": "First Steps",
      "description": "Complete your first typing test.",
      "unlocked": true,
      "unlockedAt": "2026-11-12T12:00:00Z"
    }
  ]
}
```

**Success:** `200 OK`

Achievements are evaluated by backend business rules when a session or lesson progress update is saved. The frontend must not independently award achievements.

## 13. Recommendation endpoints

### GET `/recommendations`

Retrieve rule-based practice recommendations.

Example response:

```json
{
  "items": [
    {
      "id": "practice-punctuation",
      "type": "PRACTICE_EXERCISE",
      "title": "Practice punctuation",
      "reason": "Your recent punctuation error rate is above your target.",
      "targetExerciseId": "punctuation-01",
      "priority": "MEDIUM"
    }
  ]
}
```

**Success:** `200 OK`

Rules:

- Recommendations must be deterministic and explainable.
- Use sufficient historical samples before generating a recommendation.
- Do not use LLMs, Ollama, cloud AI, or remote inference.
- Do not return recommendations that refer to unavailable exercises.
- Keep recommendation thresholds configurable and documented.

## 14. Settings endpoints

### GET `/settings`

Retrieve application settings.

**Success:** `200 OK`

### PUT `/settings`

Replace or update supported settings. The implementation must choose and document whether this endpoint uses full replacement or partial update semantics. The initial contract uses full replacement.

Request:

```json
{
  "theme": "SYSTEM",
  "soundEnabled": false,
  "showKeyboard": true,
  "showLiveWpm": true,
  "defaultTestDurationSeconds": 60,
  "keyboardLayout": "US_QWERTY",
  "reducedMotion": false
}
```

**Success:** `200 OK`

Validation:

- Reject unknown enum values.
- Validate duration against supported configuration.
- Apply safe defaults when optional settings are absent only if the documented update semantics permit it.
- Do not accept arbitrary file paths or executable commands as settings.

### POST `/settings/backup` & GET `/settings/backups` (`GAP-11`)

Create a consistent local SQLite snapshot via `VACUUM INTO` inside `%LOCALAPPDATA%\TypingTrainer\backups\` (retaining up to 5 newest snapshots) and list stored backup metadata (`fileName`, `sizeBytes`, `createdAt`). Requires `X-Request-Token`.

### GET / PUT `/profile` (`GAP-11`)

Retrieve and update the local typist profile (`id`, `displayName`, `createdAt`, `updatedAt`).

### Domain Feature Endpoints (`V5` Backend Core + Stage 2.5.3 Step 4)

- `GET /recommendations`: Rule-based practice recommendations backed by historical `key_telemetry` and session metrics (zero AI/LLM inference).
- `GET /analytics/overview`, `GET /analytics/trends`, `GET /analytics/weak-keys`: Historical telemetry aggregations over `typing_sessions` and `key_telemetry`.
- `GET /achievements`: Evaluates and returns all 12 milestone definitions, progress metrics, and unlocked timestamps (`user_achievements`).
- `GET / POST / DELETE /exercises`, `GET /exercises/{exerciseId}`: Lists 6 bundled category/weak-key drills plus custom drills (`custom_exercises`), returning `409 Conflict` when attempting to delete bundled drills.
- `GET / POST / DELETE /developer/snippets`: Lists 6 language-syntax tracks plus custom developer snippets (`developer_snippets`).
- `GET / POST /games/scores`: Records and retrieves personal high scores per arcade game (`game_high_scores`).
- `LessonDetailResponse` (`GET /learning/lessons/{lessonId}`): Includes `layoutId` (`"CUR-03-BUNDLE-1"`) and progressive `stages` (populated for `MOD4_LES25..32` per `M4-PO-02 Option C`).

## 15. Health and readiness

The desktop shell needs a way to determine whether Spring Boot has completed startup.

### GET `/internal/health`

Return minimal local readiness information.

Example response:

```json
{
  "status": "UP",
  "application": "typing-trainer",
  "apiVersion": "v1"
}
```

**Success:** `200 OK`

Requirements:

- Bind to loopback only.
- Do not expose environment variables, database paths, system details, or dependency diagnostics.
- Do not enable unrestricted public Actuator endpoints.
- The desktop shell should use a bounded startup timeout and retry policy.

## 16. Validation and limits

The backend must define and enforce explicit limits for:

- Display-name length.
- Custom exercise title and content length.
- Number of tags per exercise.
- Maximum request body size.
- Maximum page size.
- Maximum test duration.
- Number of key-stat entries per session.
- Date-range size for analytics queries.

Exact limits should be centralized in configuration or validation constants and covered by tests. Avoid accepting unbounded input.

## 17. API versioning and compatibility

- All initial endpoints are under `/api/v1`.
- Do not silently change the meaning of an existing field.
- Add optional response fields where backward compatibility permits.
- Treat enum additions as a frontend compatibility consideration.
- Update this document whenever a request, response, status code, validation rule, or metric policy changes.
- Keep frontend API types aligned with the backend DTOs.
- Consider generating or validating frontend types from the OpenAPI specification to reduce contract drift.

## 18. Open contract decisions

Finalize these during implementation:

1. Whether the first release supports one local profile or multiple local profiles.
2. Exact WPM and accuracy definitions, including corrected mistakes.
3. Whether session deletion is enabled.
4. Whether custom exercise import/export is supported and which file formats are accepted.
5. Exact limits for test duration, content length, and pagination.
6. The Tauri-to-backend startup handshake and local request protection mechanism — **Implemented baseline (`T5` & Security):** stdout port handshake `[TYPING_TRAINER_BACKEND_PORT] port=<port>`, per-launch `X-Request-Token` enforced by `RequestTokenFilter`, and `CorsConfig` allowlist (`http://localhost:1420`, `https://tauri.localhost`, `http://tauri.localhost`, `tauri://localhost`). Pending formal final PO closure review.
7. Whether lesson progress is updated per exercise or per completed lesson — **Resolved in Stage 2.5.3:** updated atomically per completed lesson via `POST /api/v1/learning/lessons/{lessonId}/complete` backed by `learning_progress` & `lesson_attempts`.
8. The exact response structure for lesson and exercise pagination.
9. **Resolved (`REV-02` / `PO-253-07` Option B Implemented):** Full frontend, backend, dashboard, analytics, and results parity is implemented: `15s` Sprint (`best15sWpm`, `>= 95.0%` accuracy, `durationSeconds >= 14.0s`, non-blank approved standard corpus, no pause-count or cumulative pause-duration limit) and `60s` Standard (`best60sWpm`, `>= 95.0%` accuracy, `durationSeconds >= 59.0s`, non-blank approved standard corpus, `<= 2` pauses, `<= 60.0s` cumulative pause) are evaluated consistently across layers (while preserving `null`/omitted optional defaults `"TYPING_TEST"` / `"STANDARD"` / `60`) and kept strictly separate from each other and from `""`/whitespace, `CODE`, `CUSTOM`, `LEARNING_MODE`, and `DEVELOPER_MODE`.
10. **Resolved (`REV-01` / `V4` Implemented):** Flyway `V4__add_session_audit_and_fingerprint.sql` and canonical SHA-256 `SessionFingerprintService` (`version: 1`) are implemented; `POST /sessions` returns `201 Created` on new sessions, `200 OK` on verified SHA-256 replay, and `409 RESOURCE_CONFLICT` (fail-closed) on payload mismatches or legacy pre-V4 `payload_fingerprint IS NULL` replays. (Historical pre-V4 rows remain unbackfilled by design.)

Do not invent behavior for unresolved decisions. Record the selected behavior here and in the relevant implementation tests before shipping it.

## 19. Definition of done

The API contract is implemented when:

- Every implemented endpoint matches its documented method, path, payload, and status codes.
- Request validation is covered by tests.
- Error responses follow the common structure.
- Session submissions are idempotent.
- Session and analytics data persist correctly in SQLite.
- No per-keystroke API calls are made.
- The backend is loopback-only and protected against unintended local cross-origin access.
- The desktop shell can detect readiness and handle backend failure.
- The API works without internet connectivity.
- OpenAPI documentation is available for the implemented endpoints.

---

**Contract baseline:** Local REST API, `/api/v1`, Spring Boot 3 + Java 21, SQLite persistence, frontend-owned typing loop, offline-first behavior, and no AI/LLM integration.
