"""
Database configuration for the Feedback Management System.

Uses SQLAlchemy with SQLite by default (Phase 1 preference).
To switch to PostgreSQL, change DATABASE_URL accordingly, e.g.:
    DATABASE_URL = "postgresql+psycopg2://user:password@localhost:5432/fms_db"
"""

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# SQLite database file (created in the backend/ folder on first run)
DATABASE_URL = "sqlite:///./feedback.db"

# connect_args is required only for SQLite to allow multi-threaded usage with FastAPI
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {},
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """FastAPI dependency that yields a database session and closes it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
