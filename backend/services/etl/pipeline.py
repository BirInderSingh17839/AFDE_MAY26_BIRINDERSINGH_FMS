"""
ETL — orchestrator.

Glues extract → transform → load → analytics together inside a single ETL run,
with proper audit logging in the etl_runs table.
"""

from datetime import datetime
from typing import Dict

from sqlalchemy.orm import Session

import models

from .analytics import build_payload_for_run, compute_summary
from .extract import ExtractionError, extract
from .load import load_analytics, load_cleaned, load_raw, load_rejected


class ETLError(Exception):
    """Generic ETL failure with a human-readable message."""


def run_etl_pipeline(file_path: str, original_filename: str, db: Session) -> Dict:
    """
    Execute the full ETL workflow on `file_path`.

    Returns a dict with run metadata, counts, and the freshly computed
    analytics payload (already shaped for the frontend).
    """
    # 1. Open an audit row for this run
    run = models.ETLRun(
        source_filename=original_filename,
        status="running",
        started_at=datetime.utcnow(),
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    try:
        # 2. Extract
        raw_df, total_rows = extract(file_path)
        load_raw(db, run.run_id, raw_df)

        # 3. Transform
        from .transform import transform  # local import to keep startup light
        cleaned_df, rejected_df = transform(raw_df)

        # 4. Load cleaned + rejected
        cleaned_count = load_cleaned(db, run.run_id, cleaned_df)
        rejected_count = load_rejected(db, run.run_id, rejected_df)

        # 5. Compute and persist analytics
        summary = compute_summary(cleaned_df)
        load_analytics(db, run.run_id, summary)

        # 6. Close the audit row
        run.rows_total = total_rows
        run.rows_cleaned = cleaned_count
        run.rows_rejected = rejected_count
        run.finished_at = datetime.utcnow()
        run.status = "success"
        db.commit()
        db.refresh(run)

        return {
            "run_id": run.run_id,
            "status": run.status,
            "source_filename": run.source_filename,
            "started_at": run.started_at.isoformat() if run.started_at else None,
            "finished_at": run.finished_at.isoformat() if run.finished_at else None,
            "rows_total": run.rows_total,
            "rows_cleaned": run.rows_cleaned,
            "rows_rejected": run.rows_rejected,
            "analytics": build_payload_for_run(db, run.run_id),
        }

    except ExtractionError as exc:
        return _fail(db, run, str(exc))
    except Exception as exc:  # pragma: no cover — catch-all for unexpected issues
        return _fail(db, run, f"unexpected error: {exc}")


def _fail(db: Session, run: "models.ETLRun", message: str) -> Dict:
    run.status = "failed"
    run.finished_at = datetime.utcnow()
    run.error_message = message
    db.commit()
    db.refresh(run)
    return {
        "run_id": run.run_id,
        "status": run.status,
        "source_filename": run.source_filename,
        "started_at": run.started_at.isoformat() if run.started_at else None,
        "finished_at": run.finished_at.isoformat() if run.finished_at else None,
        "rows_total": run.rows_total or 0,
        "rows_cleaned": run.rows_cleaned or 0,
        "rows_rejected": run.rows_rejected or 0,
        "error_message": run.error_message,
        "analytics": None,
    }
