"""
ETL — Extract stage.

Read CSV / Excel into a pandas DataFrame and validate column presence.
"""

import os
from typing import Tuple

import pandas as pd

from .config import REQUIRED_COLUMNS, ALLOWED_EXTENSIONS


class ExtractionError(Exception):
    """Raised when a file cannot be read or required columns are missing."""


def _read_dataframe(file_path: str) -> pd.DataFrame:
    """Dispatch on file extension and read the file with pandas."""
    ext = os.path.splitext(file_path)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ExtractionError(
            f"Unsupported file type '{ext}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}"
        )

    try:
        if ext == ".csv":
            # dtype=str so we preserve raw text for the raw_feedback table
            return pd.read_csv(file_path, dtype=str, keep_default_na=False, na_values=[""])
        return pd.read_excel(file_path, dtype=str)
    except Exception as exc:  # pragma: no cover — surfaced to caller
        raise ExtractionError(f"Failed to read file: {exc}") from exc


def _validate_columns(df: pd.DataFrame) -> None:
    cols = {c.strip().lower() for c in df.columns}
    missing = [c for c in REQUIRED_COLUMNS if c not in cols]
    if missing:
        raise ExtractionError(
            f"Missing required column(s): {', '.join(missing)}. "
            f"Expected columns: {', '.join(REQUIRED_COLUMNS)}"
        )


def extract(file_path: str) -> Tuple[pd.DataFrame, int]:
    """
    Read a CSV / Excel feedback file.

    Returns (dataframe, total_rows). Columns are normalized to lowercase
    and stripped, so downstream code can rely on the canonical names.
    """
    df = _read_dataframe(file_path)

    # Normalise column names (case + whitespace)
    df.columns = [str(c).strip().lower() for c in df.columns]
    _validate_columns(df)

    # Keep only required columns, in canonical order
    df = df[REQUIRED_COLUMNS].copy()
    return df, len(df)
