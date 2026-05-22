"""
Database configuration for the Feedback Management System.

Uses SQLAlchemy with SQLite by default. Override with the DATABASE_URL
environment variable (also picked up from a .env file via python-dotenv).

Examples:
    DATABASE_URL=sqlite:///./feedback.db
    DATABASE_URL=postgresql+psycopg2://user:password@localhost:5432/fms_db
"""

import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Default to SQLite file in the backend/ folder
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./feedback.db")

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
