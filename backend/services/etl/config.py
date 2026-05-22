"""
ETL configuration — kept tiny and overridable via environment variables.
"""

import os

# Required input columns
REQUIRED_COLUMNS = [
    "participant_name",
    "program_name",
    "rating",
    "comments",
    "submitted_date",
]

# Valid rating bounds (inclusive)
RATING_MIN = int(os.getenv("ETL_RATING_MIN", "1"))
RATING_MAX = int(os.getenv("ETL_RATING_MAX", "5"))

# Where uploaded files are temporarily staged (created on demand)
UPLOAD_DIR = os.getenv(
    "ETL_UPLOAD_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "uploads"),
)

# Reports output directory
REPORTS_DIR = os.getenv(
    "ETL_REPORTS_DIR",
    os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "reports"),
)

# Allowed upload extensions
ALLOWED_EXTENSIONS = {".csv", ".xlsx", ".xls"}

# Sentiment keyword lists (basic keyword-based analysis)
POSITIVE_KEYWORDS = {
    "excellent", "amazing", "great", "wonderful", "loved", "love", "good",
    "fantastic", "awesome", "brilliant", "outstanding", "best", "enjoyed",
    "helpful", "informative", "useful", "clear", "well", "engaging",
    "recommend", "exceeded", "perfect",
}
NEGATIVE_KEYWORDS = {
    "poor", "bad", "terrible", "awful", "worst", "disappointed", "disappointing",
    "boring", "weak", "unclear", "confusing", "slow", "wasted", "useless",
    "not", "never", "lacking", "rushed",
}
