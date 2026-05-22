-- ============================================================================
-- Feedback Management System - PostgreSQL Schema
-- Phase 1 + Phase 2 (ETL Pipeline)
-- ============================================================================
-- Usage:
--   createdb fms_db
--   psql -d fms_db -f schema_postgres.sql
--
-- Then update backend/database.py:
--   DATABASE_URL = "postgresql+psycopg2://user:password@localhost:5432/fms_db"
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Auth / RBAC
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
    user_id         SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    full_name       VARCHAR(150),
    hashed_password VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'user',
    is_active       INTEGER      NOT NULL DEFAULT 1,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_users_role ON users(role);

-- ---------------------------------------------------------------------------
-- Phase 1
-- ---------------------------------------------------------------------------
DROP TABLE IF EXISTS feedback CASCADE;

CREATE TABLE feedback (
    feedback_id      SERIAL PRIMARY KEY,
    participant_name VARCHAR(150) NOT NULL,
    program_name     VARCHAR(200) NOT NULL,
    rating           INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments         TEXT,
    submitted_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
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
DROP TABLE IF EXISTS etl_runs           CASCADE;
DROP TABLE IF EXISTS raw_feedback       CASCADE;
DROP TABLE IF EXISTS cleaned_feedback   CASCADE;
DROP TABLE IF EXISTS rejected_feedback  CASCADE;
DROP TABLE IF EXISTS analytics_summary  CASCADE;

CREATE TABLE etl_runs (
    run_id          SERIAL PRIMARY KEY,
    source_filename VARCHAR(255),
    started_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at     TIMESTAMP,
    status          VARCHAR(20) NOT NULL DEFAULT 'running',
    rows_total      INTEGER DEFAULT 0,
    rows_cleaned    INTEGER DEFAULT 0,
    rows_rejected   INTEGER DEFAULT 0,
    error_message   TEXT
);

CREATE TABLE raw_feedback (
    raw_id           SERIAL PRIMARY KEY,
    run_id           INTEGER NOT NULL,
    participant_name TEXT,
    program_name     TEXT,
    rating           TEXT,
    comments         TEXT,
    submitted_date   TEXT,
    ingested_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_raw_feedback_run ON raw_feedback(run_id);

CREATE TABLE cleaned_feedback (
    clean_id         SERIAL PRIMARY KEY,
    run_id           INTEGER NOT NULL,
    participant_name VARCHAR(150) NOT NULL,
    program_name     VARCHAR(200) NOT NULL,
    rating           INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments         TEXT,
    sentiment        VARCHAR(20),
    submitted_date   TIMESTAMP NOT NULL,
    loaded_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_cleaned_run       ON cleaned_feedback(run_id);
CREATE INDEX idx_cleaned_program   ON cleaned_feedback(program_name);
CREATE INDEX idx_cleaned_submitted ON cleaned_feedback(submitted_date);
CREATE INDEX idx_cleaned_sentiment ON cleaned_feedback(sentiment);

CREATE TABLE rejected_feedback (
    reject_id         SERIAL PRIMARY KEY,
    run_id            INTEGER NOT NULL,
    participant_name  TEXT,
    program_name      TEXT,
    rating            TEXT,
    comments          TEXT,
    submitted_date    TEXT,
    rejection_reason  VARCHAR(255) NOT NULL,
    rejected_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_rejected_run ON rejected_feedback(run_id);

CREATE TABLE analytics_summary (
    summary_id        SERIAL PRIMARY KEY,
    run_id            INTEGER NOT NULL,
    metric_key        VARCHAR(100) NOT NULL,
    metric_label      VARCHAR(200),
    metric_value_num  DOUBLE PRECISION,
    metric_value_text TEXT,
    computed_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_analytics_run ON analytics_summary(run_id);
CREATE INDEX idx_analytics_key ON analytics_summary(metric_key);
