# Typing Trainer - Database Specification & Architecture
**Database Engine:** SQLite 3  
**Migration Framework:** Flyway  
**ORM / Persistence:** Spring Data JPA / Hibernate 6  
**Dialect:** Community SQLite Dialect (`org.hibernate.community.dialect.SQLiteDialect`)  
**Target Platform:** Windows Desktop (Offline-First)  
**Last Updated:** 2026-11-19  

---

## 1. Overview & Architectural Principles

Typing Trainer is an offline-first Windows desktop application. All user progress, session telemetry, lesson milestones, and preferences are persisted locally on the user's workstation.

### Core Persistence Rules:
1. **Single-User Local Storage:** The database is single-user and resides exclusively in the user's local application data directory. No cloud database or remote synchronization is involved.
2. **Flyway Migration Exclusivity:** All schema definitions, table creation, and modifications are managed exclusively via versioned Flyway SQL migration scripts located in `backend/src/main/resources/db/migration/`. JPA entity auto-DDL is strictly disabled (`spring.jpa.hibernate.ddl-auto: validate`).
3. **SQLite Single-Writer Concurrency:** SQLite supports concurrent readers but only one writer at a time. The backend configures HikariCP with `maximum-pool-size: 1` to serialize all writes through a single dedicated connection, avoiding `SQLITE_BUSY` lock contention.
4. **Write-Ahead Logging (WAL):** SQLite WAL mode (`PRAGMA journal_mode = WAL;`) is recommended for production to allow non-blocking concurrent reads during write operations.
5. **No Per-Keystroke Persistence:** Keystroke streams are processed in-memory in the React frontend. The database receives writes only when a session reaches terminal state (completed or aborted).

---

## 2. Database Location & File Handling

In production, the SQLite database file resides outside the application installation directory in the user's Windows AppData directory:

```text
%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db
```

> [!NOTE]
> **Resolved AppData Storage Location (`PO-PATH-APPDATA` & `CL-04 Option 2`):** `%LOCALAPPDATA%\TypingTrainer\data\typing-trainer.db` (`AppData/Local/TypingTrainer`) is the canonical location across [`application.yml#L5`](backend/src/main/resources/application.yml#L5), [`desktop/src-tauri/src/lib.rs`](desktop/src-tauri/src/lib.rs) (`get_app_data_dir()` via `dirs::data_local_dir()`), [`desktop/src-tauri/src/backend/manager.rs`](desktop/src-tauri/src/backend/manager.rs) (`prepare_database_path()`), and [`desktop/src-tauri/src/backend/outbox.rs`](desktop/src-tauri/src/backend/outbox.rs) (`%LOCALAPPDATA%\TypingTrainer\outbox`). On startup before launching Spring Boot, if no Local DB exists yet and a legacy Roaming DB exists at `%APPDATA%\TypingTrainer\data\typing-trainer.db`, `manager.rs` performs an atomic copy-if-absent migration of `.db` (plus non-empty `-wal`) to `%LOCALAPPDATA%` while keeping legacy Roaming files intact as backup.

Resolved in Spring Boot configuration (`application.yml`):
```yaml
spring:
  datasource:
    url: jdbc:sqlite:file:${user.home}/AppData/Local/TypingTrainer/data/typing-trainer.db
    driver-class-name: org.sqlite.JDBC
    hikari:
      maximum-pool-size: 1
```

For automated testing (`src/test/resources/application.yml`), an isolated database file is used:
```yaml
spring:
  datasource:
    url: jdbc:sqlite:file:target/test-typing-trainer.db
```

---

## 3. Schema Versioning & Migrations

### Migration Directory
All SQL migrations are placed in:
```text
backend/src/main/resources/db/migration/
```

### Migration History

| Version | Script Name | Description | Status |
|---|---|---|:---:|
| **V1** | `V1__create_initial_schema.sql` | Initial schema: `typing_sessions` and `user_settings` tables | **Applied** |
| **V2** | `V2__create_dashboard_schema.sql` | Phase 3 Dashboard schema: user profile, gamification, reward ledger, key telemetry, and session mode extensions | **Applied** |
| **V3** | `V3__create_learning_mode_schema.sql` | Stage 2.5.3 Learning Mode schema: `learning_progress` & `lesson_attempts` (learning-only DDL) | **Applied** (Stage 2.5.3) |
| **V4** | `V4__add_session_audit_and_fingerprint.sql` | Stage 2.5.3 (`REV-01`): `typing_sessions` audit columns, `payload_fingerprint` (SHA-256), `payload_fingerprint_version`, and `idx_typing_sessions_fingerprint` | **Applied** (Stage 2.5.3 REV-01) |
| **V5** | `V5__add_feature_persistence_tables.sql` | Feature persistence tables: `user_achievements`, `custom_exercises`, `developer_snippets`, and `game_high_scores` (plus `user_settings.daily_practice_goal_minutes` / `visual_renderer_mode`) | **Applied** |

---

## 4. Table Definitions (V1 Baseline)

### 4.1 Table: `typing_sessions`
Stores completed typing test and practice sessions.

```sql
CREATE TABLE typing_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    gross_wpm REAL NOT NULL,
    net_wpm REAL NOT NULL,
    accuracy REAL NOT NULL,
    total_errors INTEGER NOT NULL,
    raw_characters INTEGER NOT NULL,
    correct_characters INTEGER NOT NULL,
    duration_seconds REAL NOT NULL,
    passage TEXT NOT NULL,
    completed_at TEXT NOT NULL
);
```

#### Column Specifications:
- `id` (`TEXT`, PK): UUIDv4 string generated by the client prior to submission for idempotency. In JPA, mapped via `@JdbcTypeCode(SqlTypes.VARCHAR)` on `java.util.UUID`.
- `gross_wpm` (`REAL`): Total keystrokes per 5 characters per minute.
- `net_wpm` (`REAL`): Gross WPM minus uncorrected errors per minute.
- `accuracy` (`REAL`): Percentage of correct keystrokes (`0.0` to `100.0`).
- `total_errors` (`INTEGER`): Total number of incorrect character attempts.
- `raw_characters` (`INTEGER`): Total character count typed.
- `correct_characters` (`INTEGER`): Count of correctly typed characters.
- `duration_seconds` (`REAL`): Total test duration in seconds.
- `passage` (`TEXT`): The practice text passage (up to 10,000 characters).
- `completed_at` (`TEXT`): ISO-8601 UTC timestamp (e.g. `2026-11-19T12:00:00Z`). In JPA, mapped via `@JdbcTypeCode(SqlTypes.VARCHAR)` on `java.time.Instant`.

### 4.2 Table: `user_settings`
Key-value store for application configuration and user preferences.

```sql
CREATE TABLE IF NOT EXISTS user_settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
);
```

#### Supported Keys:
- `theme`: Active color theme (`SYSTEM`, `DARK`, `LIGHT`).
- `sound_enabled`: Sound effects toggle (`true`, `false`).
- `mechanical_switch`: Switch audio profile (`BLUE_CLICKY`, `BROWN_TACTILE`, `RED_LINEAR`).
- `default_duration`: Default test duration in seconds (`15`, `30`, `60`, `120`).
- `caret_style`: Caret animation style (`SMOOTH_LIQUID`, `BLOCK`, `UNDERLINE`).
- `sidebar_collapsed`: UI navigation rail state (`true`, `false`).

---

## 5. JPA Entity Mapping Standards

Because SQLite has dynamic typing (type affinity), Hibernate entity mappings must declare explicit JDBC type codes to prevent schema validation mismatch:

```java
@Entity
@Table(name = "typing_sessions")
public class TypingSessionEntity {

    @Id
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "id", nullable = false, unique = true, columnDefinition = "TEXT")
    private UUID id;

    @Column(name = "gross_wpm", nullable = false)
    private double grossWpm;

    @Column(name = "net_wpm", nullable = false)
    private double netWpm;

    @Column(name = "accuracy", nullable = false)
    private double accuracy;

    @Column(name = "total_errors", nullable = false)
    private int totalErrors;

    @Column(name = "raw_characters", nullable = false)
    private int rawCharacters;

    @Column(name = "correct_characters", nullable = false)
    private int correctCharacters;

    @Column(name = "duration_seconds", nullable = false)
    private double durationSeconds;

    @Column(name = "passage", nullable = false, columnDefinition = "TEXT")
    private String passage;

    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "completed_at", nullable = false, columnDefinition = "TEXT")
    private Instant completedAt;
    
    // Constructors, getters
}
```

---

## 5. Table Definitions (V2 Phase 3 Dashboard Extension)

### 5.1 Table: `user_profile`
Stores user identity and display preferences.

```sql
CREATE TABLE user_profile (
    id TEXT PRIMARY KEY NOT NULL,
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
```

### 5.2 Table: `user_gamification`
Stores core progression, streaks, level, and shield inventory.

```sql
CREATE TABLE user_gamification (
    user_id TEXT PRIMARY KEY NOT NULL,
    total_xp INTEGER NOT NULL DEFAULT 0,
    current_level INTEGER NOT NULL DEFAULT 1,
    current_tier TEXT NOT NULL DEFAULT 'Novice',
    current_streak_days INTEGER NOT NULL DEFAULT 0,
    longest_streak_days INTEGER NOT NULL DEFAULT 0,
    freeze_shields_available INTEGER NOT NULL DEFAULT 0,
    last_practice_date TEXT,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user_profile(id) ON DELETE CASCADE
);
```

### 5.3 Table: `user_reward_ledger`
Immutable ledger ensuring idempotent award issuance. Prevents duplicate XP rewards.

```sql
CREATE TABLE user_reward_ledger (
    reward_event_id TEXT PRIMARY KEY NOT NULL,
    session_id TEXT,
    reward_type TEXT NOT NULL,
    xp_amount INTEGER NOT NULL,
    awarded_at TEXT NOT NULL
);

CREATE INDEX idx_reward_ledger_session ON user_reward_ledger(session_id);
CREATE INDEX idx_reward_ledger_type ON user_reward_ledger(reward_type);
```

### 5.4 Table: `key_telemetry`
Per-key diagnostic sample records supporting the D6 algorithmic weak-key remediation engine.

```sql
CREATE TABLE key_telemetry (
    id TEXT PRIMARY KEY NOT NULL,
    session_id TEXT NOT NULL,
    key_char TEXT NOT NULL,
    opportunities INTEGER NOT NULL,
    errors INTEGER NOT NULL,
    total_latency_ms INTEGER NOT NULL DEFAULT 0,
    recorded_at TEXT NOT NULL,
    FOREIGN KEY (session_id) REFERENCES typing_sessions(id) ON DELETE CASCADE
);

CREATE INDEX idx_key_telemetry_key_date ON key_telemetry(key_char, recorded_at);
CREATE INDEX idx_key_telemetry_session ON key_telemetry(session_id);
```

### 5.5 Extended Columns on `typing_sessions` (V2)
```sql
ALTER TABLE typing_sessions ADD COLUMN session_mode TEXT NOT NULL DEFAULT 'TYPING_TEST';
ALTER TABLE typing_sessions ADD COLUMN test_duration_target INTEGER NOT NULL DEFAULT 60;
ALTER TABLE typing_sessions ADD COLUMN is_official_benchmark BOOLEAN NOT NULL DEFAULT 1;
ALTER TABLE typing_sessions ADD COLUMN xp_earned INTEGER NOT NULL DEFAULT 0;

CREATE INDEX idx_typing_sessions_completed ON typing_sessions(completed_at);
CREATE INDEX idx_typing_sessions_mode ON typing_sessions(session_mode);
```

### 5.6 Audit Metadata & Fingerprint Columns on `typing_sessions` (V4)
```sql
ALTER TABLE typing_sessions ADD COLUMN corpus_type TEXT NULL;
ALTER TABLE typing_sessions ADD COLUMN pause_count INTEGER NULL CHECK (pause_count IS NULL OR pause_count >= 0);
ALTER TABLE typing_sessions ADD COLUMN cumulative_pause_seconds REAL NULL CHECK (cumulative_pause_seconds IS NULL OR cumulative_pause_seconds >= 0.0);
ALTER TABLE typing_sessions ADD COLUMN telemetry_overflow BOOLEAN NULL CHECK (telemetry_overflow IS NULL OR telemetry_overflow IN (0, 1));
ALTER TABLE typing_sessions ADD COLUMN payload_fingerprint TEXT NULL CHECK (payload_fingerprint IS NULL OR length(payload_fingerprint) = 64);
ALTER TABLE typing_sessions ADD COLUMN payload_fingerprint_version INTEGER NULL CHECK (payload_fingerprint_version IS NULL OR payload_fingerprint_version >= 1);

CREATE INDEX IF NOT EXISTS idx_typing_sessions_fingerprint ON typing_sessions(payload_fingerprint);
```

---

## 6. Data Integrity & Concurrency Controls

1. **Deterministic Idempotent Session Submission (`REV-01`):** The `id` UUID is generated by the client before submission and canonicalized to lowercase. `TypingSessionService.submitSessionWithOutcome()` computes a deterministic v1 SHA-256 digest (`SessionFingerprintService`) across all 16 request fields and canonicalized `keyTelemetry` items, storing it in `payload_fingerprint` (`payload_fingerprint_version = 1`). Exact verified retries return `200 OK` with zero duplicate rows or XP; any conflicting payload or replay of a legacy pre-V4 row (`payload_fingerprint IS NULL`) fails closed with `409 RESOURCE_CONFLICT`.
2. **SQLite `BEGIN IMMEDIATE` & Connection Serialization:** Application production config uses Hikari `maximum-pool-size: 1` with SQLite WAL mode and `busy_timeout = 5000`. Additionally, `SqliteTransactionConfig` (`SqliteImmediateJpaDialect`) configures `SQLiteConnectionConfig.setTransactionMode(TransactionMode.IMMEDIATE)` for read-write transactions (`readOnly == false`) and `TransactionMode.DEFERRED` for read-only transactions (`readOnly == true`) strictly while `autoCommit == true` before Hibernate opens the transaction, preventing SQLite `SQLITE_BUSY` lock-upgrade deadlocks without nested `BEGIN` statements.
3. **Isolated Transaction Boundaries & Race Recovery:** `submitSessionWithOutcome()` runs non-transactionally (`Propagation.NOT_SUPPORTED`) during input/telemetry validation and SHA-256 calculation, then executes Tx 1 (`PROPAGATION_REQUIRES_NEW`, `readOnly = false`) for session lookup + atomic persistence of `typing_sessions`, `key_telemetry` (skipped when `telemetryOverflow = true`), and `user_reward_ledger`. On concurrent `DataIntegrityViolationException`, Tx 1 rolls back cleanly and Tx 2 (`PROPAGATION_REQUIRES_NEW`, `readOnly = true`) performs a fresh read-only lookup to resolve `200 OK` (fingerprint match), `409 Conflict` (mismatch or `NULL`), or rethrows unrelated constraint errors (`500`).
4. **Client-Side Outbox (`CL-04 Option 2` Implemented):** Rust-managed AppData JSON outbox implemented in `desktop/src-tauri/src/backend/outbox.rs` (`%LOCALAPPDATA%\TypingTrainer\outbox`) with atomic write+`sync_all()`+rename, idempotent `sessionId` deduplication, corrupt record quarantine, token/path sanitization, and FIFO replay via `desktop/src/services/api/outboxService.ts`.
5. **Migration Sequencing Policy (Option B):** `FlywayConfig` runs with `outOfOrder = false` (default). Keep migrations strictly ordered **`V1 -> V2 -> V3 -> V4 -> V5`**. Applying V4 ahead of V3 on an earlier snapshot fails validation unless explicitly targeted (e.g., `V3ToV4MigrationAndIdempotencyIntegrationTest` targets `"4"` when verifying V3 -> V4 upgrade behavior).
6. **Rotating Backups (`GAP-11`):** `SettingsService.createBackup()` executes parameterized SQLite `VACUUM INTO` into `%LOCALAPPDATA%\TypingTrainer\backups\typing-trainer-backup-*.db` and prunes older snapshots to retain at most 5 backups.

---

## 7. Stage 2.5.3 Learning Mode Schema (`V3__create_learning_mode_schema.sql`)

Stage 2.5.3 Step 1 introduces learning-only persistence under Flyway migration `V3__create_learning_mode_schema.sql` (**PO-253-01**). All existing `V1` and `V2` tables (`typing_sessions`, `key_telemetry`, `user_profile`, `user_gamification`, `user_settings`, `user_reward_ledger`) remain unaltered. Canonical curriculum content (32 lessons across 4 modules) lives exclusively in the immutable classpath resource `classpath:curriculum/lessons-v1.json` and is not duplicated in SQLite.

### 7.1 Table: `learning_progress`

Stores per-user progress and best-recorded metrics for each lesson (`PRIMARY KEY (user_id, lesson_id)`):

| Column | SQLite Type | Constraints & Default | Purpose |
|---|---|---|---|
| `user_id` | `TEXT` | `NOT NULL`, `FOREIGN KEY (user_id) REFERENCES user_profile(id) ON DELETE CASCADE` | Learner profile identifier |
| `lesson_id` | `TEXT` | `NOT NULL` | Stable lesson ID from `lessons-v1.json` (e.g. `MOD1_LES01`) |
| `module_id` | `TEXT` | `NOT NULL` | Module ID from `lessons-v1.json` (e.g. `MODULE_1`) |
| `is_unlocked` | `BOOLEAN` | `NOT NULL DEFAULT 0` | Unlock state (`MOD1_LES01` initialized unlocked at runtime) |
| `is_completed` | `BOOLEAN` | `NOT NULL DEFAULT 0` | Completion flag (`stars_earned >= 1` for regular lessons; `>= 95%` accuracy & target WPM for capstones) |
| `best_stars` | `INTEGER` | `NOT NULL DEFAULT 0 CHECK (best_stars BETWEEN 0 AND 3)` | Highest deterministic star rating earned |
| `best_wpm` | `REAL` | `NOT NULL DEFAULT 0.0` | Best recorded Net WPM |
| `best_accuracy` | `REAL` | `NOT NULL DEFAULT 0.0` | Best recorded accuracy percentage |
| `total_attempts` | `INTEGER` | `NOT NULL DEFAULT 0` | Cumulative completed lesson attempts |
| `first_completed_at` | `TEXT` | Nullable ISO-8601 UTC | Timestamp of first passing completion |
| `last_practiced_at` | `TEXT` | Nullable ISO-8601 UTC | Timestamp of latest attempt |
| `updated_at` | `TEXT` | `NOT NULL` | Row update timestamp (ISO-8601 UTC) |

Indexes: `idx_learning_progress_user_module ON learning_progress(user_id, module_id)`.

### 7.2 Table: `lesson_attempts`

Append-only audit log of lesson completions, tied `1:1` to `typing_sessions` for idempotent replay and local-date diminishing returns:

| Column | SQLite Type | Constraints & Default | Purpose |
|---|---|---|---|
| `id` | `TEXT` | `PRIMARY KEY NOT NULL` | UUID attempt identifier |
| `user_id` | `TEXT` | `NOT NULL`, `FOREIGN KEY (user_id) REFERENCES user_profile(id) ON DELETE CASCADE` | Learner profile identifier |
| `session_id` | `TEXT` | `NOT NULL`, `FOREIGN KEY (session_id) REFERENCES typing_sessions(id) ON DELETE CASCADE` | Linked `typing_sessions.id` (`session_mode = 'LEARNING_MODE'`) |
| `lesson_id` | `TEXT` | `NOT NULL` | Stable lesson ID |
| `module_id` | `TEXT` | `NOT NULL` | Stable module ID |
| `local_practice_date` | `TEXT` | `NOT NULL` | Client `YYYY-MM-DD` derived via `X-Timezone` for daily diminishing returns |
| `stars_earned` | `INTEGER` | `NOT NULL CHECK (stars_earned BETWEEN 0 AND 3)` | Deterministic stars awarded on this attempt |
| `is_passed` | `BOOLEAN` | `NOT NULL DEFAULT 0` | Whether passing requirements were met |
| `capstone_passed` | `BOOLEAN` | `NOT NULL DEFAULT 0` | Whether capstone mastery threshold was met |
| `gross_wpm` / `net_wpm` / `accuracy` | `REAL` | `NOT NULL` | Session speed and accuracy metrics |
| `total_errors` / `raw_characters` / `correct_characters` | `INTEGER` | `NOT NULL` | Session character/mistake counts |
| `duration_seconds` | `REAL` | `NOT NULL` | Elapsed session duration in seconds |
| `xp_awarded` | `INTEGER` | `NOT NULL DEFAULT 0` | Total authoritative XP awarded for this attempt |
| `attempt_number_today` | `INTEGER` | `NOT NULL` | 1-based ordinal on `(user_id, lesson_id, local_practice_date)` (`1-3` = 100%, `4-5` = 50%, `6+` = 0%) |
| `created_at` | `TEXT` | `NOT NULL` | ISO-8601 UTC timestamp |

Indexes: `uq_lesson_attempts_session UNIQUE (session_id)`, `idx_lesson_attempts_daily (user_id, lesson_id, local_practice_date)`, `idx_lesson_attempts_user_lesson (user_id, lesson_id, created_at)`.

### 7.3 Migration Assumptions & Recovery Notes

- **Zero seed `INSERT`s in `V3`:** Because `user_profile` uses lazy creation at runtime and `PRAGMA foreign_keys = ON` is active, initial unlocked state for `MOD1_LES01` is initialized inside `LearningService.ensureProgressInitialized(...)` rather than in `V3` SQL.
- **Populated V2 -> V3 upgrade safety:** Verified against an isolated V2 SQLite database populated with legacy sessions, key telemetry, gamification totals, reward ledger rows, and settings; `V3` applies additively with zero modifications to existing rows.
- **Recovery:** If a local database fails before migration completion, SQLite transactional DDL rolls back partial statements cleanly; keep pre-upgrade backups in `%LOCALAPPDATA%/TypingTrainer` prior to desktop updates (note: legacy Roaming `%APPDATA%/TypingTrainer` files migrated by older builds remain untouched on disk as read-only backup when copied to LocalAppData).

---

## 8. Stage 2.5.3 REV-01 Session Audit & Fingerprint Schema (`V4__add_session_audit_and_fingerprint.sql`)

Flyway migration `V4__add_session_audit_and_fingerprint.sql` extends `typing_sessions` additively with six nullable columns and one index to enforce verifiable request payload idempotency without modifying historical V1–V3 rows or reward ledger entries:

| Column | Type | Constraints | Purpose |
|---|---|---|---|
| `corpus_type` | `TEXT` | `NULL` | Submitted corpus identifier (e.g., `STANDARD`, `COMMON`, `CODE`, `CUSTOM`) |
| `pause_count` | `INTEGER` | `NULL CHECK (pause_count IS NULL OR pause_count >= 0)` | Number of session pauses recorded |
| `cumulative_pause_seconds` | `REAL` | `NULL CHECK (cumulative_pause_seconds IS NULL OR cumulative_pause_seconds >= 0.0)` | Total elapsed pause duration in seconds |
| `telemetry_overflow` | `BOOLEAN` | `NULL CHECK (telemetry_overflow IS NULL OR telemetry_overflow IN (0, 1))` | Indicates `key_telemetry` row persistence was skipped on client overflow; incoming telemetry still hashed in fingerprint |
| `payload_fingerprint` | `TEXT` | `NULL CHECK (payload_fingerprint IS NULL OR length(payload_fingerprint) = 64)` | Lowercase 64-char hex SHA-256 digest of the canonical request payload (`v1`) |
| `payload_fingerprint_version` | `INTEGER` | `NULL CHECK (payload_fingerprint_version IS NULL OR payload_fingerprint_version >= 1)` | Schema version of canonical hash algorithm (`1`) |

Index: `idx_typing_sessions_fingerprint` on `typing_sessions(payload_fingerprint)`.

### 8.1 Legacy Row Fail-Closed Compatibility Policy

- **Zero fabricated backfill:** Existing V1–V3 `typing_sessions` rows retain `NULL` across all six V4 columns so historical audit metadata is never fabricated.
- **Replay handling (`409 RESOURCE_CONFLICT`):** Historical rows with `payload_fingerprint IS NULL` cannot prove payload identity against an incoming request; any subsequent `POST /api/v1/sessions` reusing that `sessionId` fails closed with `409 Conflict` rather than falsely claiming `200 OK` payload equivalence. Reading existing sessions via `GET /api/v1/sessions` and `GET /api/v1/sessions/{id}`, dashboard aggregates, and learning progress continues unaffected.
