-- V3__create_learning_mode_schema.sql
-- Stage 2.5.3 Step 1: Learning Mode Backend Foundation (PO-253-01: Learning-Only V3)
-- Preserves V1 and V2 schemas without recreating or altering typing_sessions, key_telemetry,
-- user_profile, user_gamification, user_settings, or user_reward_ledger.

-- 1. Learner Per-Lesson Progression State (Canonical lesson definitions reside in lessons-v1.json)
CREATE TABLE IF NOT EXISTS learning_progress (
    user_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    module_id TEXT NOT NULL,
    is_unlocked BOOLEAN NOT NULL DEFAULT 0,
    is_completed BOOLEAN NOT NULL DEFAULT 0,
    best_stars INTEGER NOT NULL DEFAULT 0 CHECK (best_stars BETWEEN 0 AND 3),
    best_wpm REAL NOT NULL DEFAULT 0.0,
    best_accuracy REAL NOT NULL DEFAULT 0.0,
    total_attempts INTEGER NOT NULL DEFAULT 0,
    first_completed_at TEXT,
    last_practiced_at TEXT,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, lesson_id),
    FOREIGN KEY (user_id) REFERENCES user_profile(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_learning_progress_user_module
    ON learning_progress(user_id, module_id);

-- 2. Immutable Lesson Attempt History & Daily Diminishing-Returns Counter
CREATE TABLE IF NOT EXISTS lesson_attempts (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    module_id TEXT NOT NULL,
    local_practice_date TEXT NOT NULL,
    stars_earned INTEGER NOT NULL CHECK (stars_earned BETWEEN 0 AND 3),
    is_passed BOOLEAN NOT NULL DEFAULT 0,
    capstone_passed BOOLEAN NOT NULL DEFAULT 0,
    gross_wpm REAL NOT NULL,
    net_wpm REAL NOT NULL,
    accuracy REAL NOT NULL,
    total_errors INTEGER NOT NULL,
    raw_characters INTEGER NOT NULL,
    correct_characters INTEGER NOT NULL,
    duration_seconds REAL NOT NULL,
    xp_awarded INTEGER NOT NULL DEFAULT 0,
    attempt_number_today INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES user_profile(id) ON DELETE CASCADE,
    FOREIGN KEY (session_id) REFERENCES typing_sessions(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_lesson_attempts_session
    ON lesson_attempts(session_id);

CREATE INDEX IF NOT EXISTS idx_lesson_attempts_daily
    ON lesson_attempts(user_id, lesson_id, local_practice_date);

CREATE INDEX IF NOT EXISTS idx_lesson_attempts_user_lesson
    ON lesson_attempts(user_id, lesson_id, created_at);
