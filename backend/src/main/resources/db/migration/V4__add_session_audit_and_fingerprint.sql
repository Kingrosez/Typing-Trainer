-- V4__add_session_audit_and_fingerprint.sql
-- Stage 2.5.3 Step 1 (REV-01): Session Payload Idempotency & Audit Metadata
-- Additive, backward-compatible extension to typing_sessions.
-- Preserves all V1-V3 tables, rows, reward ledger entries, and learning progress.
-- Historical pre-V4 rows keep payload_fingerprint = NULL (fail closed 409 on replay; zero fabricated backfill).

ALTER TABLE typing_sessions ADD COLUMN corpus_type TEXT NULL;
ALTER TABLE typing_sessions ADD COLUMN pause_count INTEGER NULL CHECK (pause_count IS NULL OR pause_count >= 0);
ALTER TABLE typing_sessions ADD COLUMN cumulative_pause_seconds REAL NULL CHECK (cumulative_pause_seconds IS NULL OR cumulative_pause_seconds >= 0.0);
ALTER TABLE typing_sessions ADD COLUMN telemetry_overflow BOOLEAN NULL CHECK (telemetry_overflow IS NULL OR telemetry_overflow IN (0, 1));
ALTER TABLE typing_sessions ADD COLUMN payload_fingerprint TEXT NULL CHECK (payload_fingerprint IS NULL OR length(payload_fingerprint) = 64);
ALTER TABLE typing_sessions ADD COLUMN payload_fingerprint_version INTEGER NULL CHECK (payload_fingerprint_version IS NULL OR payload_fingerprint_version >= 1);

CREATE INDEX IF NOT EXISTS idx_typing_sessions_fingerprint ON typing_sessions(payload_fingerprint);
