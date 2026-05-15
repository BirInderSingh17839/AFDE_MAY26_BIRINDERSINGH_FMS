"""
CRUD operations for the Feedback Management System.
Keeping DB logic separate from the route handlers for clean architecture.
"""

from typing import List, Optional

from sqlalchemy import func, or_
from sqlalchemy.orm import Session

import models
import schemas


def get_feedback(db: Session, feedback_id: int) -> Optional[models.Feedback]:
    return db.query(models.Feedback).filter(models.Feedback.feedback_id == feedback_id).first()


def get_all_feedback(
    db: Session,
    skip: int = 0,
    limit: int = 100,
) -> List[models.Feedback]:
    return (
        db.query(models.Feedback)
        .order_by(models.Feedback.submitted_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_feedback(db: Session, payload: schemas.FeedbackCreate) -> models.Feedback:
    feedback = models.Feedback(**payload.model_dump())
    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback


def update_feedback(
    db: Session, feedback_id: int, payload: schemas.FeedbackUpdate
) -> Optional[models.Feedback]:
    feedback = get_feedback(db, feedback_id)
    if not feedback:
        return None
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(feedback, field, value)
    db.commit()
    db.refresh(feedback)
    return feedback


def delete_feedback(db: Session, feedback_id: int) -> bool:
    feedback = get_feedback(db, feedback_id)
    if not feedback:
        return False
    db.delete(feedback)
    db.commit()
    return True


def search_feedback(
    db: Session,
    keyword: Optional[str] = None,
    rating: Optional[int] = None,
    program_name: Optional[str] = None,
) -> List[models.Feedback]:
    query = db.query(models.Feedback)

    if keyword:
        like = f"%{keyword}%"
        query = query.filter(
            or_(
                models.Feedback.participant_name.ilike(like),
                models.Feedback.program_name.ilike(like),
                models.Feedback.comments.ilike(like),
            )
        )
    if rating is not None:
        query = query.filter(models.Feedback.rating == rating)
    if program_name:
        query = query.filter(models.Feedback.program_name.ilike(f"%{program_name}%"))

    return query.order_by(models.Feedback.submitted_at.desc()).all()


def get_stats(db: Session) -> schemas.FeedbackStats:
    total = db.query(func.count(models.Feedback.feedback_id)).scalar() or 0
    avg = db.query(func.avg(models.Feedback.rating)).scalar() or 0.0

    distribution = {i: 0 for i in range(1, 6)}
    rows = (
        db.query(models.Feedback.rating, func.count(models.Feedback.feedback_id))
        .group_by(models.Feedback.rating)
        .all()
    )
    for rating, count in rows:
        distribution[rating] = count

    return schemas.FeedbackStats(
        total_feedback=total,
        average_rating=round(float(avg), 2),
        rating_distribution=distribution,
    )
