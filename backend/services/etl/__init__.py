"""
ETL pipeline package.

Public entry point:
    run_etl_pipeline(file_path, original_filename, db) -> dict
"""

from .pipeline import run_etl_pipeline

__all__ = ["run_etl_pipeline"]
