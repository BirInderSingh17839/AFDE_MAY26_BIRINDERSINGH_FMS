"""
Feedback API routes.

Access control:
    - All routes require a valid JWT.
    - Read endpoints (GET) accept any authenticated user (admin or user).
    - Mutating endpoints (POST/PUT/DELETE) require the 'admin' role.

Endpoints:
    GET    /feedback           Retrieve all feedback                    (admin + user)
    GET    /feedback/{id}      Retrieve feedback by ID                  (admin + user)
    POST   /feedback           Submit feedback                          (admin)
    PUT    /feedback/{id}      Update feedback                          (admin)
    DELETE /feedback/{id}      Delete feedback                          (admin)
    GET    /search             Search feedback (keyword/rating/program) (admin + user)
    GET    /stats              Dashboard stats                          (admin + user)
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

import crud
import models
import schemas
from auth import get_current_user, require_admin
from database import get_db

router = APIRouter(tags=["Feedback"])


@router.get("/feedback", response_model=List[schemas.FeedbackResponse])
def list_feedback(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    """Retrieve all feedback records (most recent first). Any authenticated user."""
    return crud.get_all_feedback(db, skip=skip, limit=limit)


@router.get("/feedback/{feedback_id}", response_model=schemas.FeedbackResponse)
def get_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    """Retrieve a single feedback record by ID. Any authenticated user."""
    feedback = crud.get_feedback(db, feedback_id)
    if not feedback:
        raise HTTPException(status_code=404, detail=f"Feedback {feedback_id} not found")
    return feedback


@router.post("/feedback", response_model=schemas.FeedbackResponse, status_code=status.HTTP_201_CREATED)
def submit_feedback(
    payload: schemas.FeedbackCreate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    """Submit a new feedback entry. Admin only."""
    return crud.create_feedback(db, payload)


@router.put("/feedback/{feedback_id}", response_model=schemas.FeedbackResponse)
def update_feedback(
    feedback_id: int,
    payload: schemas.FeedbackUpdate,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    """Update an existing feedback entry. Admin only."""
    feedback = crud.update_feedback(db, feedback_id, payload)
    if not feedback:
        raise HTTPException(status_code=404, detail=f"Feedback {feedback_id} not found")
    return feedback


@router.delete("/feedback/{feedback_id}", status_code=status.HTTP_200_OK)
def delete_feedback(
    feedback_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    """Delete a feedback entry. Admin only."""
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
    _: models.User = Depends(get_current_user),
):
    """Search & filter feedback by keyword, rating, or program name. Any authenticated user."""
    return crud.search_feedback(db, keyword=keyword, rating=rating, program_name=program_name)


@router.get("/stats", response_model=schemas.FeedbackStats)
def get_stats(
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    """Aggregate stats used by the Dashboard page. Any authenticated user."""
    return crud.get_stats(db)
