"""
Report generation for ETL analytics — CSV and Excel.

The Excel report is a multi-sheet workbook containing:
    - Summary       Top-line KPIs
    - Programs      Average rating per program
    - Monthly       Monthly trend
    - Cleaned       Full cleaned dataset for the run
    - Rejected      Rejected rows + reasons
"""

import io
import os
from typing import Optional

import pandas as pd
from sqlalchemy.orm import Session

import models

from .analytics import build_payload_for_run
from .config import REPORTS_DIR


def _resolve_run_id(db: Session, run_id: Optional[int]) -> Optional[int]:
    if run_id is not None:
        return run_id
    last = (
        db.query(models.ETLRun)
        .filter(models.ETLRun.status == "success")
        .order_by(models.ETLRun.run_id.desc())
        .first()
    )
    return last.run_id if last else None


def _ensure_dir() -> str:
    os.makedirs(REPORTS_DIR, exist_ok=True)
    return REPORTS_DIR


def _load_cleaned_df(db: Session, run_id: int) -> pd.DataFrame:
    rows = db.query(models.CleanedFeedback).filter(models.CleanedFeedback.run_id == run_id).all()
    return pd.DataFrame([{
        "participant_name": r.participant_name,
        "program_name":     r.program_name,
        "rating":           r.rating,
        "comments":         r.comments,
        "sentiment":        r.sentiment,
        "submitted_date":   r.submitted_date,
    } for r in rows])


def _load_rejected_df(db: Session, run_id: int) -> pd.DataFrame:
    rows = db.query(models.RejectedFeedback).filter(models.RejectedFeedback.run_id == run_id).all()
    return pd.DataFrame([{
        "participant_name": r.participant_name,
        "program_name":     r.program_name,
        "rating":           r.rating,
        "comments":         r.comments,
        "submitted_date":   r.submitted_date,
        "rejection_reason": r.rejection_reason,
    } for r in rows])


def _summary_frames(db: Session, run_id: int):
    payload = build_payload_for_run(db, run_id)

    kpi_df = pd.DataFrame([
        ("Total Feedback",                  payload["total_feedback"]),
        ("Average Rating",                  payload["average_rating"]),
        ("Highest Rated Program",           payload["highest_rated"].get("program_name")),
        ("Highest Rated Program — Avg",     payload["highest_rated"].get("average_rating")),
        ("Lowest Rated Program",            payload["lowest_rated"].get("program_name")),
        ("Lowest Rated Program — Avg",      payload["lowest_rated"].get("average_rating")),
        ("Positive Reviews",                payload["sentiment"]["positive"]),
        ("Neutral Reviews",                 payload["sentiment"]["neutral"]),
        ("Negative Reviews",                payload["sentiment"]["negative"]),
    ], columns=["metric", "value"])

    programs_df = pd.DataFrame(payload["program_ratings"])
    monthly_df  = pd.DataFrame(payload["monthly_trend"])
    return kpi_df, programs_df, monthly_df


def generate_csv_report(db: Session, run_id: Optional[int] = None) -> Optional[str]:
    """Return absolute path to the generated CSV, or None if no data."""
    run_id = _resolve_run_id(db, run_id)
    if run_id is None:
        return None

    kpi_df, programs_df, monthly_df = _summary_frames(db, run_id)
    _ensure_dir()
    path = os.path.join(REPORTS_DIR, f"analytics_report_run_{run_id}.csv")

    buf = io.StringIO()
    buf.write("# Feedback ETL Analytics Report\n")
    buf.write(f"# Run ID: {run_id}\n\n")
    buf.write("## Summary\n")
    kpi_df.to_csv(buf, index=False)
    buf.write("\n## Average Rating per Program\n")
    if not programs_df.empty:
        programs_df.to_csv(buf, index=False)
    buf.write("\n## Monthly Feedback Trend\n")
    if not monthly_df.empty:
        monthly_df.to_csv(buf, index=False)

    with open(path, "w", encoding="utf-8") as fh:
        fh.write(buf.getvalue())
    return path


def generate_excel_report(db: Session, run_id: Optional[int] = None) -> Optional[str]:
    """Return absolute path to the generated XLSX, or None if no data."""
    run_id = _resolve_run_id(db, run_id)
    if run_id is None:
        return None

    kpi_df, programs_df, monthly_df = _summary_frames(db, run_id)
    cleaned_df = _load_cleaned_df(db, run_id)
    rejected_df = _load_rejected_df(db, run_id)

    _ensure_dir()
    path = os.path.join(REPORTS_DIR, f"analytics_report_run_{run_id}.xlsx")

    with pd.ExcelWriter(path, engine="openpyxl") as writer:
        kpi_df.to_excel(writer, sheet_name="Summary", index=False)
        (programs_df if not programs_df.empty else pd.DataFrame(columns=["program_name", "average_rating", "review_count"])).to_excel(
            writer, sheet_name="Programs", index=False,
        )
        (monthly_df if not monthly_df.empty else pd.DataFrame(columns=["month", "count"])).to_excel(
            writer, sheet_name="Monthly", index=False,
        )
        (cleaned_df if not cleaned_df.empty else pd.DataFrame(columns=["participant_name", "program_name", "rating", "comments", "sentiment", "submitted_date"])).to_excel(
            writer, sheet_name="Cleaned", index=False,
        )
        (rejected_df if not rejected_df.empty else pd.DataFrame(columns=["participant_name", "program_name", "rating", "comments", "submitted_date", "rejection_reason"])).to_excel(
            writer, sheet_name="Rejected", index=False,
        )
    return path
