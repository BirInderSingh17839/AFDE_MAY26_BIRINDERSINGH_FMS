"""
SQLAlchemy ORM models for the Feedback Management System.

Phase 1 tables:
    - feedback                  Original feedback submitted via the API/UI

Phase 2 tables (ETL pipeline):
    - raw_feedback              Untouched rows as they were uploaded
    - cleaned_feedback          Validated + transformed rows
    - rejected_feedback         Rows that failed validation, with a reason
    - analytics_summary         Pre-computed analytics from each ETL run
    - etl_runs                  One row per ETL run (job audit trail)
"""

from datetime import datetime

from sqlalchemy import Column, DateTime, Float, Integer, String, Text

from database import Base


# ---------------------------------------------------------------------------
# Auth / RBAC
# ---------------------------------------------------------------------------
class User(Base):
    """A user that can log in. Role is either 'admin' or 'user'."""

    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    email = Column(String(255), nullable=False, unique=True, index=True)
    full_name = Column(String(150), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="user", index=True)
    is_active = Column(Integer, nullable=False, default=1)  # 1 = active, 0 = disabled
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# ---------------------------------------------------------------------------
# Phase 1
# ---------------------------------------------------------------------------
class Feedback(Base):
    """Feedback record submitted by a participant (Phase 1)."""

    __tablename__ = "feedback"

    feedback_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    participant_name = Column(String(150), nullable=False, index=True)
    program_name = Column(String(200), nullable=False, index=True)
    rating = Column(Integer, nullable=False)  # 1-5
    comments = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=datetime.utcnow, nullable=False)


# ---------------------------------------------------------------------------
# Phase 2 — ETL Pipeline
# ---------------------------------------------------------------------------
class ETLRun(Base):
    """One row per ETL job execution — audit trail."""

    __tablename__ = "etl_runs"

    run_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    source_filename = Column(String(255), nullable=True)
    started_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    finished_at = Column(DateTime, nullable=True)
    status = Column(String(20), default="running", nullable=False)  # running|success|failed
    rows_total = Column(Integer, default=0)
    rows_cleaned = Column(Integer, default=0)
    rows_rejected = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)


class RawFeedback(Base):
    """Raw rows as uploaded — preserved verbatim for traceability."""

    __tablename__ = "raw_feedback"

    raw_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    run_id = Column(Integer, index=True, nullable=False)
    participant_name = Column(Text, nullable=True)
    program_name = Column(Text, nullable=True)
    rating = Column(Text, nullable=True)          # stored as text — raw, untyped
    comments = Column(Text, nullable=True)
    submitted_date = Column(Text, nullable=True)  # stored as text — raw, untyped
    ingested_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class CleanedFeedback(Base):
    """Validated + transformed rows ready for analytics."""

    __tablename__ = "cleaned_feedback"

    clean_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    run_id = Column(Integer, index=True, nullable=False)
    participant_name = Column(String(150), nullable=False, index=True)
    program_name = Column(String(200), nullable=False, index=True)
    rating = Column(Integer, nullable=False)
    comments = Column(Text, nullable=True)
    sentiment = Column(String(20), nullable=True, index=True)  # positive|neutral|negative
    submitted_date = Column(DateTime, nullable=False, index=True)
    loaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class RejectedFeedback(Base):
    """Rows that failed validation, kept with a human-readable reason."""

    __tablename__ = "rejected_feedback"

    reject_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    run_id = Column(Integer, index=True, nullable=False)
    participant_name = Column(Text, nullable=True)
    program_name = Column(Text, nullable=True)
    rating = Column(Text, nullable=True)
    comments = Column(Text, nullable=True)
    submitted_date = Column(Text, nullable=True)
    rejection_reason = Column(String(255), nullable=False)
    rejected_at = Column(DateTime, default=datetime.utcnow, nullable=False)


class AnalyticsSummary(Base):
    """One row per (run, metric_key) — flexible analytics storage."""

    __tablename__ = "analytics_summary"

    summary_id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    run_id = Column(Integer, index=True, nullable=False)
    metric_key = Column(String(100), nullable=False, index=True)
    metric_label = Column(String(200), nullable=True)
    metric_value_num = Column(Float, nullable=True)
    metric_value_text = Column(Text, nullable=True)
    computed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
