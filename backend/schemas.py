"""
Pydantic schemas for request validation and response serialization.
"""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, field_validator


class FeedbackBase(BaseModel):
    participant_name: str = Field(..., min_length=1, max_length=150)
    program_name: str = Field(..., min_length=1, max_length=200)
    rating: int = Field(..., ge=1, le=5, description="Rating from 1 (Poor) to 5 (Excellent)")
    comments: Optional[str] = Field(None, max_length=2000)

    @field_validator("participant_name", "program_name")
    @classmethod
    def strip_whitespace(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Field cannot be empty or whitespace only")
        return v


class FeedbackCreate(FeedbackBase):
    """Schema used when creating new feedback (POST)."""


class FeedbackUpdate(BaseModel):
    """Schema used when updating feedback (PUT). All fields are optional."""

    participant_name: Optional[str] = Field(None, min_length=1, max_length=150)
    program_name: Optional[str] = Field(None, min_length=1, max_length=200)
    rating: Optional[int] = Field(None, ge=1, le=5)
    comments: Optional[str] = Field(None, max_length=2000)


class FeedbackResponse(FeedbackBase):
    """Schema returned by the API."""

    feedback_id: int
    submitted_at: datetime

    class Config:
        from_attributes = True


class FeedbackStats(BaseModel):
    total_feedback: int
    average_rating: float
    rating_distribution: dict  # {1: count, 2: count, ...}
