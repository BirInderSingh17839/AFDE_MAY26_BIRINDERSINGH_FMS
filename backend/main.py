"""
Feedback Management System — FastAPI entry point.

Run with:
    uvicorn main:app --reload --port 8000

Interactive API docs:
    http://localhost:8000/docs
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from database import Base, engine
from routers import feedback as feedback_router

# Create tables on first run (Phase 1; for production use Alembic migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Feedback Management System API",
    description="Phase 1 capstone — centralized feedback collection, search and management.",
    version="1.0.0",
)

# CORS — allow the React dev server (and any frontend) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "Feedback Management System API",
        "status": "running",
        "docs": "/docs",
    }


# Register routers
app.include_router(feedback_router.router)
