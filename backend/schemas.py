"""
Pydantic schemas for request validation and response serialization.
"""

from datetime import datetime
from typing import Any, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


# ---------------------------------------------------------------------------
# Auth / RBAC
# ---------------------------------------------------------------------------
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=200)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds
    user: "UserResponse"


class UserResponse(BaseModel):
    user_id: int
    email: EmailStr
    full_name: Optional[str] = None
    role: Literal["admin", "user"]
    is_active: bool = True

    class Config:
        from_attributes = True


class UserCreate(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    password: str = Field(..., min_length=6, max_length=200)
    role: Literal["admin", "user"] = "user"


# ---------------------------------------------------------------------------
# Phase 1 — Feedback
# ---------------------------------------------------------------------------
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


# ---------------------------------------------------------------------------
# Phase 2 — ETL
# ---------------------------------------------------------------------------
class UploadResponse(BaseModel):
    stored_filename: str
    original_filename: str
    size_bytes: int
    message: str


class RunETLRequest(BaseModel):
    stored_filename: str
    original_filename: Optional[str] = None


class ProgramRating(BaseModel):
    program_name: str
    average_rating: float
    review_count: int


class MonthlyTrendPoint(BaseModel):
    month: str
    count: int


class HighLowProgram(BaseModel):
    program_name: Optional[str] = None
    average_rating: Optional[float] = None


class SentimentSummary(BaseModel):
    positive: int = 0
    neutral: int = 0
    negative: int = 0


class AnalyticsPayload(BaseModel):
    run_id: Optional[int] = None
    total_feedback: int = 0
    average_rating: float = 0.0
    highest_rated: HighLowProgram = HighLowProgram()
    lowest_rated: HighLowProgram = HighLowProgram()
    sentiment: SentimentSummary = SentimentSummary()
    program_ratings: List[ProgramRating] = []
    monthly_trend: List[MonthlyTrendPoint] = []


class ETLRunInfo(BaseModel):
    run_id: int
    source_filename: Optional[str] = None
    started_at: Optional[datetime] = None
    finished_at: Optional[datetime] = None
    status: str
    rows_total: int = 0
    rows_cleaned: int = 0
    rows_rejected: int = 0
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


class ETLRunDetail(ETLRunInfo):
    analytics: Optional[AnalyticsPayload] = None


class ETLRunResult(BaseModel):
    run_id: int
    status: str
    source_filename: Optional[str] = None
    started_at: Optional[str] = None
    finished_at: Optional[str] = None
    rows_total: int = 0
    rows_cleaned: int = 0
    rows_rejected: int = 0
    error_message: Optional[str] = None
    analytics: Optional[AnalyticsPayload] = None


class RejectedFeedbackResponse(BaseModel):
    reject_id: int
    run_id: int
    participant_name: Optional[str] = None
    program_name: Optional[str] = None
    rating: Optional[str] = None
    comments: Optional[str] = None
    submitted_date: Optional[str] = None
    rejection_reason: str
    rejected_at: datetime

    class Config:
        from_attributes = True
