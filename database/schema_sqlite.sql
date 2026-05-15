-- ============================================================================
-- Feedback Management System - SQLite Schema
-- Phase 1 Capstone
-- ============================================================================
-- Note: SQLAlchemy auto-creates this table when the FastAPI app starts.
-- This script is provided for reference and for manual DB setup.
-- ============================================================================

DROP TABLE IF EXISTS feedback;

CREATE TABLE feedback (
    feedback_id      INTEGER PRIMARY KEY AUTOINCREMENT,
    participant_name TEXT    NOT NULL,
    program_name     TEXT    NOT NULL,
    rating           INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments         TEXT,
    submitted_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_feedback_program  ON feedback(program_name);
CREATE INDEX idx_feedback_rating   ON feedback(rating);
CREATE INDEX idx_feedback_submitted ON feedback(submitted_at);

-- ---------------------------------------------------------------------------
-- Sample data (optional)
-- ---------------------------------------------------------------------------
INSERT INTO feedback (participant_name, program_name, rating, comments) VALUES
('Rahul Sharma',  'Full Stack Development Workshop', 5, 'Excellent hands-on sessions. The instructor was great!'),
('Ananya Iyer',   'Python FastAPI Bootcamp',        4, 'Very good content, would have liked more time on auth.'),
('Karthik Menon', 'React Fundamentals',             3, 'Good intro but pace was a bit slow.'),
('Priya Nair',    'Database Design Course',         5, 'Loved the case studies and the schema design exercises.'),
('Vikram Singh',  'Full Stack Development Workshop',4, 'Well structured. Project work was the highlight.');
