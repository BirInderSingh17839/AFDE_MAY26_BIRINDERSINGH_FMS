-- ============================================================================
-- Feedback Management System - SQLite Schema
-- Phase 1 + Phase 2 (ETL Pipeline)
-- ============================================================================
-- Note: SQLAlchemy auto-creates these tables when the FastAPI app starts.
-- This script is provided for reference and for manual DB setup.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Auth / RBAC
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS users;

CREATE TABLE users (
    user_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    email           TEXT    NOT NULL UNIQUE,
    full_name       TEXT,
    hashed_password TEXT    NOT NULL,
    role            TEXT    NOT NULL DEFAULT 'user',
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_role ON users(role);

-- ---------------------------------------------------------------------------
-- Phase 1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS feedback;

CREATE TABLE feedback (
    feedback_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_name TEXT    NOT NULL,
    program_name     TEXT    NOT NULL,
    rating           INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments         TEXT,
    submitted_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_feedback_program   ON feedback(program_name);
CREATE INDEX idx_feedback_rating    ON feedback(rating);
CREATE INDEX idx_feedback_submitted ON feedback(submitted_at);

INSERT INTO feedback (participant_name, program_name, rating, comments) VALUES
('Rahul Sharma',  'Full Stack Development Workshop', 5, 'Excellent hands-on sessions. The instructor was great!'),
('Ananya Iyer',   'Python FastAPI Bootcamp',        4, 'Very good content, would have liked more time on auth.'),
('Karthik Menon', 'React Fundamentals',             3, 'Good intro but pace was a bit slow.'),
('Priya Nair',    'Database Design Course',         5, 'Loved the case studies and the schema design exercises.'),
('Vikram Singh',  'Full Stack Development Workshop',4, 'Well structured. Project work was the highlight.');

-- ---------------------------------------------------------------------------
-- Phase 2 — ETL Pipeline
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS etl_runs;
DROP TABLE IF EXISTS raw_feedback;
DROP TABLE IF EXISTS cleaned_feedback;
DROP TABLE IF EXISTS rejected_feedback;
DROP TABLE IF EXISTS analytics_summary;

CREATE TABLE etl_runs (
    run_id          INTEGER PRIMARY KEY AUTOINCREMENT,
    source_filename TEXT,
    started_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at     DATETIME,
    status          TEXT NOT NULL DEFAULT 'running',
    rows_total      INTEGER DEFAULT 0,
    rows_cleaned    INTEGER DEFAULT 0,
    rows_rejected   INTEGER DEFAULT 0,
    error_message   TEXT
);

CREATE TABLE raw_feedback (
    raw_id           INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id           INTEGER NOT NULL,
    participant_name TEXT,
    program_name     TEXT,
    rating           TEXT,
    comments         TEXT,
    submitted_date   TEXT,
    ingested_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_raw_feedback_run ON raw_feedback(run_id);

CREATE TABLE cleaned_feedback (
    clean_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id           INTEGER NOT NULL,
    participant_name TEXT    NOT NULL,
    program_name     TEXT    NOT NULL,
    rating           INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments         TEXT,
    sentiment        TEXT,
    submitted_date   DATETIME NOT NULL,
    loaded_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_cleaned_run       ON cleaned_feedback(run_id);
CREATE INDEX idx_cleaned_program   ON cleaned_feedback(program_name);
CREATE INDEX idx_cleaned_submitted ON cleaned_feedback(submitted_date);
CREATE INDEX idx_cleaned_sentiment ON cleaned_feedback(sentiment);

CREATE TABLE rejected_feedback (
    reject_id         INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id            INTEGER NOT NULL,
    participant_name  TEXT,
    program_name      TEXT,
    rating            TEXT,
    comments          TEXT,
    submitted_date    TEXT,
    rejection_reason  TEXT NOT NULL,
    rejected_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rejected_run ON rejected_feedback(run_id);

CREATE TABLE analytics_summary (
    summary_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    run_id            INTEGER NOT NULL,
    metric_key        TEXT NOT NULL,
    metric_label      TEXT,
    metric_value_num  REAL,
    metric_value_text TEXT,
    computed_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_analytics_run ON analytics_summary(run_id);
CREATE INDEX idx_analytics_key ON analytics_summary(metric_key);
