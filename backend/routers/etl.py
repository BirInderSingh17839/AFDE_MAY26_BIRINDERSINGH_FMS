"""
ETL pipeline API routes (Phase 2).

Access control:
    - All routes require a valid JWT.
    - Admin-only:  POST /upload-feedback, POST /run-etl, GET /download-report,
                   GET /rejected-feedback
    - Any auth:    GET /etl-runs, GET /etl-runs/{id}, GET /analytics-summary
"""

import os
import shutil
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

import models
import schemas
from auth import get_current_user, require_admin
from database import get_db
from services.etl import run_etl_pipeline
from services.etl.analytics import build_payload_for_run, fetch_latest_summary
from services.etl.config import ALLOWED_EXTENSIONS, UPLOAD_DIR
from services.etl.reports import generate_csv_report, generate_excel_report

router = APIRouter(tags=["ETL Pipeline"])


# ---------------------------------------------------------------------------
# Upload (admin)
# ---------------------------------------------------------------------------
@router.post("/upload-feedback", response_model=schemas.UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_feedback(
    file: UploadFile = File(..., description="CSV or Excel file with feedback data"),
    _: models.User = Depends(require_admin),
):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
        )

    os.makedirs(UPLOAD_DIR, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{ext}"
    stored_path = os.path.join(UPLOAD_DIR, stored_name)

    try:
        with open(stored_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    finally:
        file.file.close()

    size = os.path.getsize(stored_path)
    return schemas.UploadResponse(
        stored_filename=stored_name,
        original_filename=file.filename or "",
        size_bytes=size,
        message="File uploaded successfully. Call POST /run-etl with this stored_filename to process it.",
    )


# ---------------------------------------------------------------------------
# Run ETL (admin)
# ---------------------------------------------------------------------------
@router.post("/run-etl", response_model=schemas.ETLRunResult)
async def run_etl(
    payload: Optional[schemas.RunETLRequest] = None,
    file: Optional[UploadFile] = File(None),
    stored_filename: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    target_filename = stored_filename
    original_filename = stored_filename

    if file is not None:
        ext = os.path.splitext(file.filename or "")[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}",
            )
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        target_filename = f"{uuid.uuid4().hex}{ext}"
        original_filename = file.filename or target_filename
        with open(os.path.join(UPLOAD_DIR, target_filename), "wb") as buf:
            shutil.copyfileobj(file.file, buf)
        file.file.close()
    elif payload is not None and payload.stored_filename:
        target_filename = payload.stored_filename
        original_filename = payload.original_filename or payload.stored_filename

    if not target_filename:
        raise HTTPException(status_code=400, detail="Provide either an uploaded file or stored_filename.")

    target_path = os.path.join(UPLOAD_DIR, target_filename)
    if not os.path.exists(target_path):
        raise HTTPException(status_code=404, detail=f"Uploaded file '{target_filename}' not found.")

    result = run_etl_pipeline(target_path, original_filename or target_filename, db)
    if result.get("status") == "failed":
        raise HTTPException(status_code=422, detail=result)
    return result


# ---------------------------------------------------------------------------
# Run history (any authenticated user)
# ---------------------------------------------------------------------------
@router.get("/etl-runs", response_model=List[schemas.ETLRunInfo])
def list_etl_runs(
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=200),
    _: models.User = Depends(get_current_user),
):
    return (
        db.query(models.ETLRun)
        .order_by(models.ETLRun.run_id.desc())
        .limit(limit)
        .all()
    )


@router.get("/etl-runs/{run_id}", response_model=schemas.ETLRunDetail)
def get_etl_run(
    run_id: int,
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    run = db.query(models.ETLRun).filter(models.ETLRun.run_id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail=f"ETL run {run_id} not found.")
    analytics = build_payload_for_run(db, run_id) if run.status == "success" else None
    return schemas.ETLRunDetail(
        run_id=run.run_id,
        source_filename=run.source_filename,
        started_at=run.started_at,
        finished_at=run.finished_at,
        status=run.status,
        rows_total=run.rows_total or 0,
        rows_cleaned=run.rows_cleaned or 0,
        rows_rejected=run.rows_rejected or 0,
        error_message=run.error_message,
        analytics=analytics,
    )


# ---------------------------------------------------------------------------
# Analytics (any authenticated user)
# ---------------------------------------------------------------------------
@router.get("/analytics-summary", response_model=schemas.AnalyticsPayload)
def analytics_summary(
    run_id: Optional[int] = Query(None, description="Specific ETL run; defaults to most recent successful run."),
    db: Session = Depends(get_db),
    _: models.User = Depends(get_current_user),
):
    if run_id is not None:
        return build_payload_for_run(db, run_id)
    return fetch_latest_summary(db)


# ---------------------------------------------------------------------------
# Download report (admin)
# ---------------------------------------------------------------------------
@router.get("/download-report")
def download_report(
    format: str = Query("xlsx", pattern="^(csv|xlsx)$", description="Report format"),
    run_id: Optional[int] = Query(None, description="Specific run; defaults to latest successful run."),
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    if format == "csv":
        path = generate_csv_report(db, run_id)
        media = "text/csv"
    else:
        path = generate_excel_report(db, run_id)
        media = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    if not path:
        raise HTTPException(status_code=404, detail="No successful ETL run available — run the pipeline first.")
    return FileResponse(path, media_type=media, filename=os.path.basename(path))


# ---------------------------------------------------------------------------
# Rejected rows (admin — contains source data)
# ---------------------------------------------------------------------------
@router.get("/rejected-feedback", response_model=List[schemas.RejectedFeedbackResponse])
def list_rejected(
    run_id: Optional[int] = Query(None),
    limit: int = Query(200, ge=1, le=1000),
    db: Session = Depends(get_db),
    _: models.User = Depends(require_admin),
):
    q = db.query(models.RejectedFeedback)
    if run_id is not None:
        q = q.filter(models.RejectedFeedback.run_id == run_id)
    return q.order_by(models.RejectedFeedback.reject_id.desc()).limit(limit).all()
