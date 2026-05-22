"""
ETL — Load stage.

Persists raw, cleaned and rejected dataframes into the analytics tables,
and writes the per-run analytics summary rows.
"""

from typing import Dict

import pandas as pd
from sqlalchemy.orm import Session

import models


def load_raw(db: Session, run_id: int, raw_df: pd.DataFrame) -> int:
    """Persist every uploaded row, verbatim, into raw_feedback."""
    if raw_df.empty:
        return 0
    objects = [
        models.RawFeedback(
            run_id=run_id,
            participant_name=_as_text(row.get("participant_name")),
            program_name=_as_text(row.get("program_name")),
            rating=_as_text(row.get("rating")),
            comments=_as_text(row.get("comments")),
            submitted_date=_as_text(row.get("submitted_date")),
        )
        for _, row in raw_df.iterrows()
    ]
    db.bulk_save_objects(objects)
    db.commit()
    return len(objects)


def load_cleaned(db: Session, run_id: int, cleaned_df: pd.DataFrame) -> int:
    """Persist the cleaned rows into cleaned_feedback."""
    if cleaned_df.empty:
        return 0
    objects = [
        models.CleanedFeedback(
            run_id=run_id,
            participant_name=row["participant_name"],
            program_name=row["program_name"],
            rating=int(row["rating"]),
            comments=row.get("comments") or "",
            sentiment=row.get("sentiment"),
            submitted_date=row["submitted_date"],
        )
        for _, row in cleaned_df.iterrows()
    ]
    db.bulk_save_objects(objects)
    db.commit()
    return len(objects)


def load_rejected(db: Session, run_id: int, rejected_df: pd.DataFrame) -> int:
    """Persist the rejected rows into rejected_feedback."""
    if rejected_df.empty:
        return 0
    objects = [
        models.RejectedFeedback(
            run_id=run_id,
            participant_name=_as_text(row.get("participant_name")),
            program_name=_as_text(row.get("program_name")),
            rating=_as_text(row.get("rating")),
            comments=_as_text(row.get("comments")),
            submitted_date=_as_text(row.get("submitted_date")),
            rejection_reason=row["rejection_reason"],
        )
        for _, row in rejected_df.iterrows()
    ]
    db.bulk_save_objects(objects)
    db.commit()
    return len(objects)


def load_analytics(db: Session, run_id: int, summary: Dict[str, dict]) -> int:
    """
    Persist the analytics summary.

    `summary` is a dict of metric_key -> {label, value_num, value_text}.
    """
    if not summary:
        return 0
    objects = []
    for key, payload in summary.items():
        objects.append(models.AnalyticsSummary(
            run_id=run_id,
            metric_key=key,
            metric_label=payload.get("label"),
            metric_value_num=payload.get("value_num"),
            metric_value_text=payload.get("value_text"),
        ))
    db.bulk_save_objects(objects)
    db.commit()
    return len(objects)


def _as_text(value):
    if value is None:
        return None
    try:
        if pd.isna(value):
            return None
    except (TypeError, ValueError):
        pass
    s = str(value).strip()
    return s or None
