-- V5__add_feature_persistence_tables.sql
-- Additive schema extensions for Achievements, Exercises/Drills, Developer Snippets, and Typing Games.
-- Preserves V1-V4 tables, user_settings, user_profile, typing_sessions, key_telemetry, and learning_progress intact.

CREATE TABLE IF NOT EXISTS user_achievements (
    achievement_id TEXT PRIMARY KEY NOT NULL,
    unlocked_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custom_exercises (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    level TEXT NOT NULL,
    content TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    tags_json TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_custom_exercises_category ON custom_exercises(category);

CREATE TABLE IF NOT EXISTS developer_snippets (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    language TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_developer_snippets_language ON developer_snippets(language);

CREATE TABLE IF NOT EXISTS game_high_scores (
    id TEXT PRIMARY KEY NOT NULL,
    game_id TEXT NOT NULL,
    score INTEGER NOT NULL CHECK (score >= 0),
    wpm REAL NOT NULL CHECK (wpm >= 0.0),
    accuracy REAL NOT NULL CHECK (accuracy >= 0.0 AND accuracy <= 100.0),
    achieved_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_game_high_scores_game_score
    ON game_high_scores(game_id, score DESC);
