"""
ETL — Transform stage.

Cleaning, normalisation and validation. Splits the input dataframe into:
    - cleaned_df:  rows that passed all checks
    - rejected_df: rows that failed (with a `rejection_reason` column)
"""

import warnings
from datetime import datetime
from typing import Tuple

import numpy as np
import pandas as pd

from .config import (
    NEGATIVE_KEYWORDS,
    POSITIVE_KEYWORDS,
    RATING_MAX,
    RATING_MIN,
    REQUIRED_COLUMNS,
)


# ---------------------------------------------------------------------------
# Text helpers
# ---------------------------------------------------------------------------
def _normalize_text(value):
    """Trim, collapse internal whitespace, return None for blanks/NaN."""
    if value is None:
        return None
    if isinstance(value, float) and np.isnan(value):
        return None
    s = str(value).strip()
    if not s or s.lower() in {"nan", "none", "null"}:
        return None
    return " ".join(s.split())


def _title_case(value):
    norm = _normalize_text(value)
    if norm is None:
        return None
    return norm.title()


def _clean_comment(value):
    norm = _normalize_text(value)
    if norm is None:
        return ""
    # Capitalise first letter, leave rest alone (don't mangle product names)
    return norm[0].upper() + norm[1:] if len(norm) > 1 else norm.upper()


# ---------------------------------------------------------------------------
# Rating
# ---------------------------------------------------------------------------
def _coerce_rating(value):
    """
    Try to coerce `value` into an integer rating within [RATING_MIN, RATING_MAX].

    Returns (rating_or_None, was_corrected_bool, reason_or_None).
    Out-of-range values are clipped to the nearest bound and flagged as corrected.
    Values that can't be parsed at all are rejected.
    """
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return None, False, "missing rating"
    s = str(value).strip()
    if not s or s.lower() in {"nan", "none", "null"}:
        return None, False, "missing rating"
    try:
        # accept "4", "4.0", "  5 ", etc.
        r = int(float(s))
    except (TypeError, ValueError):
        return None, False, f"non-numeric rating '{s}'"

    if RATING_MIN <= r <= RATING_MAX:
        return r, False, None

    # Out of range — clip if reasonably close, otherwise reject
    if r < RATING_MIN:
        return RATING_MIN, True, None
    if r <= RATING_MAX + 5:  # clamp small overshoots
        return RATING_MAX, True, None
    return None, False, f"rating {r} out of range"


# ---------------------------------------------------------------------------
# Date
# ---------------------------------------------------------------------------
_DATE_FORMATS = (
    "%Y-%m-%d %H:%M:%S",
    "%Y-%m-%dT%H:%M:%S",
    "%Y-%m-%d %H:%M",
    "%Y-%m-%d",
    "%d/%m/%Y %H:%M",
    "%d/%m/%Y",
    "%d-%m-%Y %H:%M",
    "%d-%m-%Y",
    "%m/%d/%Y %H:%M",
    "%m/%d/%Y",
    "%m-%d-%Y %H:%M",
    "%m-%d-%Y",
)


def _coerce_date(value):
    """
    Parse a wide variety of date formats. Returns (datetime_or_None, reason_or_None).
    """
    if value is None:
        return None, "missing submitted_date"
    if isinstance(value, datetime):
        return value, None
    if isinstance(value, pd.Timestamp):
        return value.to_pydatetime(), None
    try:
        if pd.isna(value):
            return None, "missing submitted_date"
    except (TypeError, ValueError):
        pass

    s = str(value).strip()
    if not s or s.lower() in {"nan", "none", "null"}:
        return None, "missing submitted_date"

    for fmt in _DATE_FORMATS:
        try:
            return datetime.strptime(s, fmt), None
        except ValueError:
            continue

    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        parsed = pd.to_datetime(s, errors="coerce", dayfirst=True)
        if pd.isna(parsed):
            parsed = pd.to_datetime(s, errors="coerce", dayfirst=False)
    if pd.isna(parsed):
        return None, f"invalid date '{s}'"
    return parsed.to_pydatetime(), None


# ---------------------------------------------------------------------------
# Sentiment (basic keyword-based)
# ---------------------------------------------------------------------------
def classify_sentiment(comment, rating=None):
    """
    Lightweight sentiment classifier:
      1. count positive vs negative keywords
      2. fall back to rating if the comment is empty / neutral
    """
    text = (comment or "").lower()
    if not text:
        if rating is None:
            return "neutral"
        if rating >= 4:
            return "positive"
        if rating <= 2:
            return "negative"
        return "neutral"

    tokens = set(text.replace(".", " ").replace(",", " ").split())
    pos = len(tokens & POSITIVE_KEYWORDS)
    neg = len(tokens & NEGATIVE_KEYWORDS)
    if pos > neg:
        return "positive"
    if neg > pos:
        return "negative"
    # tie: fall back to rating
    if rating is not None:
        if rating >= 4:
            return "positive"
        if rating <= 2:
            return "negative"
    return "neutral"


# ---------------------------------------------------------------------------
# Main transform
# ---------------------------------------------------------------------------
def transform(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """
    Apply all cleaning + validation rules. Returns (cleaned_df, rejected_df).
    """
    cleaned_cols = [
        "participant_name", "program_name", "rating",
        "comments", "sentiment", "submitted_date",
    ]
    rejected_cols = REQUIRED_COLUMNS + ["rejection_reason"]

    if df.empty:
        return pd.DataFrame(columns=cleaned_cols), pd.DataFrame(columns=rejected_cols)

    work = df.copy()

    # 1. Drop exact duplicates (across all original columns)
    work = work.drop_duplicates(subset=REQUIRED_COLUMNS, keep="first")

    # 2. Normalise text fields
    work["participant_name"] = work["participant_name"].map(_title_case)
    work["program_name"] = work["program_name"].map(_title_case)
    work["comments"] = work["comments"].map(_clean_comment)

    cleaned_rows = []
    rejected_rows = []

    for _, row in work.iterrows():
        reasons = []
        pname = row.get("participant_name")
        prog = row.get("program_name")

        if not pname:
            reasons.append("missing participant_name")
        if not prog:
            reasons.append("missing program_name")

        rating, _corrected, rating_reason = _coerce_rating(row.get("rating"))
        if rating_reason:
            reasons.append(rating_reason)

        sdate, date_reason = _coerce_date(row.get("submitted_date"))
        if date_reason:
            reasons.append(date_reason)

        if reasons:
            rejected_rows.append({
                "participant_name": row.get("participant_name"),
                "program_name": row.get("program_name"),
                "rating": row.get("rating"),
                "comments": row.get("comments"),
                "submitted_date": row.get("submitted_date"),
                "rejection_reason": "; ".join(reasons),
            })
            continue

        cleaned_rows.append({
            "participant_name": pname,
            "program_name": prog,
            "rating": int(rating),
            "comments": row.get("comments") or "",
            "sentiment": classify_sentiment(row.get("comments"), int(rating)),
            "submitted_date": sdate,
        })

    cleaned_df = pd.DataFrame(cleaned_rows, columns=cleaned_cols)
    rejected_df = pd.DataFrame(rejected_rows, columns=rejected_cols)
    return cleaned_df, rejected_df
