"""
Feedback Management System — FastAPI entry point.

Run with:
    uvicorn main:app --reload --port 8000

Interactive API docs:
    http://localhost:8000/docs
"""

import os

from dotenv import load_dotenv  # type: ignore
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Load .env (if present) before reading any env-dependent config
load_dotenv()

from auth import seed_default_users  # noqa: E402
from database import Base, engine  # noqa: E402
from routers import auth as auth_router  # noqa: E402
from routers import etl as etl_router  # noqa: E402
from routers import feedback as feedback_router  # noqa: E402

# Create tables on first run (Phase 1 + Phase 2 + RBAC users)
Base.metadata.create_all(bind=engine)

# Seed admin@gmail.com and user@gmail.com if they do not exist
seed_default_users()

app = FastAPI(
    title="Feedback Management System API",
    description=(
        "Phase 1 + Phase 2 capstone — centralized feedback collection, search, "
        "management, an ETL pipeline for bulk ingestion/transformation/analytics, "
        "and JWT-based role-based access control (admin vs user)."
    ),
    version="2.1.0",
)

# CORS — allow the React dev server (and any frontend) to call this API
_allow_origins = os.getenv("FMS_ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=_allow_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "Feedback Management System API",
        "status": "running",
        "version": app.version,
        "docs": "/docs",
        "auth": {
            "login": "POST /auth/login",
            "me":    "GET /auth/me",
            "logout": "POST /auth/logout",
        },
        "phase2": {
            "upload": "POST /upload-feedback (admin)",
            "run_etl": "POST /run-etl (admin)",
            "analytics": "GET /analytics-summary (auth)",
            "download_report": "GET /download-report (admin)",
        },
    }


# Register routers
app.include_router(auth_router.router)
app.include_router(feedback_router.router)
app.include_router(etl_router.router)
