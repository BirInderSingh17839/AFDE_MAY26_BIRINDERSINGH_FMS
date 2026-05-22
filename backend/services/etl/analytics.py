"""
ETL — Analytics stage.

Computes summary metrics from the cleaned dataframe:
    - total feedback count
    - average rating per program
    - highest / lowest rated programs
    - monthly feedback trends
    - sentiment summary
"""

from typing import Dict, List

import pandas as pd
from sqlalchemy.orm import Session

import models


def compute_summary(cleaned_df: pd.DataFrame) -> Dict[str, dict]:
    """
    Build a dict suitable for analytics_summary table inserts.

    Each key maps to {label, value_num, value_text}.
    """
    if cleaned_df.empty:
        return {
            "total_feedback":   {"label": "Total Feedback",   "value_num": 0,   "value_text": None},
            "average_rating":   {"label": "Average Rating",   "value_num": 0.0, "value_text": None},
            "highest_rated":    {"label": "Highest Rated",    "value_num": None, "value_text": None},
            "lowest_rated":     {"label": "Lowest Rated",     "value_num": None, "value_text": None},
            "positive_count":   {"label": "Positive Reviews", "value_num": 0,   "value_text": None},
            "neutral_count":    {"label": "Neutral Reviews",  "value_num": 0,   "value_text": None},
            "negative_count":   {"label": "Negative Reviews", "value_num": 0,   "value_text": None},
        }

    out: Dict[str, dict] = {}

    total = len(cleaned_df)
    avg = float(cleaned_df["rating"].mean())
    out["total_feedback"] = {"label": "Total Feedback", "value_num": total, "value_text": None}
    out["average_rating"] = {"label": "Average Rating", "value_num": round(avg, 2), "value_text": None}

    # Avg rating per program
    prog_avg = (
        cleaned_df.groupby("program_name")["rating"]
        .agg(["mean", "count"])
        .reset_index()
        .sort_values("mean", ascending=False)
    )
    for _, r in prog_avg.iterrows():
        key = f"avg_rating::{r['program_name']}"
        out[key] = {
            "label": f"Avg rating — {r['program_name']}",
            "value_num": round(float(r["mean"]), 2),
            "value_text": f"{int(r['count'])} reviews",
        }

    # Highest / lowest rated (require at least 2 reviews to avoid one-shot bias)
    eligible = prog_avg[prog_avg["count"] >= 2]
    if not eligible.empty:
        top = eligible.iloc[0]
        bot = eligible.iloc[-1]
        out["highest_rated"] = {
            "label": "Highest Rated Program",
            "value_num": round(float(top["mean"]), 2),
            "value_text": str(top["program_name"]),
        }
        out["lowest_rated"] = {
            "label": "Lowest Rated Program",
            "value_num": round(float(bot["mean"]), 2),
            "value_text": str(bot["program_name"]),
        }
    else:  # fall back if only single-review programs exist
        top = prog_avg.iloc[0]
        bot = prog_avg.iloc[-1]
        out["highest_rated"] = {
            "label": "Highest Rated Program",
            "value_num": round(float(top["mean"]), 2),
            "value_text": str(top["program_name"]),
        }
        out["lowest_rated"] = {
            "label": "Lowest Rated Program",
            "value_num": round(float(bot["mean"]), 2),
            "value_text": str(bot["program_name"]),
        }

    # Monthly trend
    monthly = (
        cleaned_df.assign(month=pd.to_datetime(cleaned_df["submitted_date"]).dt.strftime("%Y-%m"))
        .groupby("month")
        .size()
    )
    for month, count in monthly.items():
        out[f"monthly::{month}"] = {
            "label": f"Feedback in {month}",
            "value_num": int(count),
            "value_text": month,
        }

    # Sentiment counts
    sentiment_counts = cleaned_df["sentiment"].value_counts().to_dict()
    out["positive_count"] = {"label": "Positive Reviews", "value_num": int(sentiment_counts.get("positive", 0)), "value_text": None}
    out["neutral_count"]  = {"label": "Neutral Reviews",  "value_num": int(sentiment_counts.get("neutral", 0)),  "value_text": None}
    out["negative_count"] = {"label": "Negative Reviews", "value_num": int(sentiment_counts.get("negative", 0)), "value_text": None}

    return out


# ---------------------------------------------------------------------------
# Read-side helpers for the analytics API
# ---------------------------------------------------------------------------
def fetch_latest_summary(db: Session) -> dict:
    """
    Return the analytics for the most recent successful ETL run, structured for
    the frontend dashboard.
    """
    last_run = (
        db.query(models.ETLRun)
        .filter(models.ETLRun.status == "success")
        .order_by(models.ETLRun.run_id.desc())
        .first()
    )
    if not last_run:
        return _empty_payload()

    return build_payload_for_run(db, last_run.run_id)


def build_payload_for_run(db: Session, run_id: int) -> dict:
    rows = (
        db.query(models.AnalyticsSummary)
        .filter(models.AnalyticsSummary.run_id == run_id)
        .all()
    )
    metrics = {r.metric_key: r for r in rows}

    program_ratings: List[dict] = []
    monthly_trend: List[dict] = []

    for key, row in metrics.items():
        if key.startswith("avg_rating::"):
            program_ratings.append({
                "program_name": key.split("::", 1)[1],
                "average_rating": row.metric_value_num,
                "review_count": int((row.metric_value_text or "0 reviews").split()[0]) if row.metric_value_text else 0,
            })
        elif key.startswith("monthly::"):
            monthly_trend.append({
                "month": key.split("::", 1)[1],
                "count": int(row.metric_value_num or 0),
            })

    program_ratings.sort(key=lambda r: r["average_rating"], reverse=True)
    monthly_trend.sort(key=lambda r: r["month"])

    return {
        "run_id": run_id,
        "total_feedback": int(metrics.get("total_feedback").metric_value_num) if "total_feedback" in metrics else 0,
        "average_rating": float(metrics.get("average_rating").metric_value_num) if "average_rating" in metrics else 0.0,
        "highest_rated": {
            "program_name": metrics.get("highest_rated").metric_value_text if "highest_rated" in metrics else None,
            "average_rating": metrics.get("highest_rated").metric_value_num if "highest_rated" in metrics else None,
        },
        "lowest_rated": {
            "program_name": metrics.get("lowest_rated").metric_value_text if "lowest_rated" in metrics else None,
            "average_rating": metrics.get("lowest_rated").metric_value_num if "lowest_rated" in metrics else None,
        },
        "sentiment": {
            "positive": int(metrics.get("positive_count").metric_value_num) if "positive_count" in metrics else 0,
            "neutral":  int(metrics.get("neutral_count").metric_value_num)  if "neutral_count"  in metrics else 0,
            "negative": int(metrics.get("negative_count").metric_value_num) if "negative_count" in metrics else 0,
        },
        "program_ratings": program_ratings,
        "monthly_trend": monthly_trend,
    }


def _empty_payload() -> dict:
    return {
        "run_id": None,
        "total_feedback": 0,
        "average_rating": 0.0,
        "highest_rated": {"program_name": None, "average_rating": None},
        "lowest_rated": {"program_name": None, "average_rating": None},
        "sentiment": {"positive": 0, "neutral": 0, "negative": 0},
        "program_ratings": [],
        "monthly_trend": [],
    }
