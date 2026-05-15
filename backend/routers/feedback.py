"""
Feedback API routes.

Endpoints (as specified in the project brief):
    GET    /feedback           Retrieve all feedback
    GET    /feedback/{id}      Retrieve feedback by ID
    POST   /feedback           Submit feedback
    PUT    /feedback/{id}      Update feedback
    DELETE /feedback/{id}      Delete feedback
    GET    /search             Search feedback (keyword/rating/program)

Plus a small helper:
    GET    /stats              Dashboard stats (total, avg rating, distribution)
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

import crud
import schemas
from database import get_db

router = APIRouter(tags=["Feedback"])


@router.get("/feedback", response_model=List[schemas.FeedbackResponse])
def list_feedback(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Retrieve all feedback records (most recent first)."""
    return crud.get_all_feedback(db, skip=skip, limit=limit)


@router.get("/feedback/{feedback_id}", response_model=schemas.FeedbackResponse)
def get_feedback(feedback_id: int, db: Session = Depends(get_db)):
    """Retrieve a single feedback record by ID."""
    feedback = crud.get_feedback(db, feedback_id)
    if not feedback:
        raise HTTPException(status_code=404, detail=f"Feedback {feedback_id} not found")
    return feedback


@router.post("/feedback", response_model=schemas.FeedbackResponse, status_code=status.HTTP_201_CREATED)
def submit_feedback(payload: schemas.FeedbackCreate, db: Session = Depends(get_db)):
    """Submit a new feedback entry."""
    return crud.create_feedback(db, payload)


@router.put("/feedback/{feedback_id}", response_model=schemas.FeedbackResponse)
def update_feedback(
    feedback_id: int,
    payload: schemas.FeedbackUpdate,
    db: Session = Depends(get_db),
):
    """Update an existing feedback entry (administrator action)."""
    feedback = crud.update_feedback(db, feedback_id, payload)
    if not feedback:
        raise HTTPException(status_code=404, detail=f"Feedback {feedback_id} not found")
    return feedback


@router.delete("/feedback/{feedback_id}", status_code=status.HTTP_200_OK)
def delete_feedback(feedback_id: int, db: Session = Depends(get_db)):
    """Delete a feedback entry."""
    deleted = crud.delete_feedback(db, feedback_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Feedback {feedback_id} not found")
    return {"message": f"Feedback {feedback_id} deleted successfully"}


@router.get("/search", response_model=List[schemas.FeedbackResponse])
def search_feedback(
    keyword: Optional[str] = Query(None, description="Search in name, program, comments"),
    rating: Optional[int] = Query(None, ge=1, le=5),
    program_name: Optional[str] = Query(None, description="Filter by training/event/product name"),
    db: Session = Depends(get_db),
):
    """Search & filter feedback by keyword, rating, or program name."""
    return crud.search_feedback(db, keyword=keyword, rating=rating, program_name=program_name)


@router.get("/stats", response_model=schemas.FeedbackStats)
def get_stats(db: Session = Depends(get_db)):
    """Aggregate stats used by the Dashboard page."""
    return crud.get_stats(db)
