# Feedback Management System — API Documentation

Base URL: `http://localhost:8000`

Interactive (auto-generated) docs:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

All endpoints return JSON. Feedback CRUD requests with a body must use `Content-Type: application/json`. ETL upload endpoints use `multipart/form-data`.

## Authentication

All endpoints (except `GET /` and `POST /auth/login`) require:

```
Authorization: Bearer <access_token>
```

Endpoints additionally enforce role-based access. The role matrix is documented in the [README](../README.md#role-matrix). A `403 Forbidden` is returned when a `user` tries to call an admin-only endpoint; a `401 Unauthorized` is returned for missing/expired tokens.

### Seeded test users

| Role  | Email             | Password    |
| ----- | ----------------- | ----------- |
| Admin | admin@gmail.com   | 85Singh85@  |
| User  | user@gmail.com    | 85Singh85@  |

---

## Auth

### `POST /auth/login`

**Request**
```json
{ "email": "admin@gmail.com", "password": "85Singh85@" }
```

**Response 200**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 43200,
  "user": {
    "user_id": 1,
    "email": "admin@gmail.com",
    "full_name": "FMS Administrator",
    "role": "admin",
    "is_active": true
  }
}
```

**Response 401** — `{"detail": "Invalid email or password."}`

---

### `GET /auth/me`
Returns the current authenticated user. Useful for restoring session state after a page reload.

**Response 200** — `UserResponse`.

---

### `POST /auth/logout`
Stateless — the frontend simply drops the token. Provided as a symbolic endpoint and for audit hooks.

**Response 204** (no content).

---

---

## Health

### `GET /`
Health check.

**Response 200**
```json
{
  "service": "Feedback Management System API",
  "status": "running",
  "version": "2.0.0",
  "docs": "/docs",
  "phase2": {
    "upload":            "POST /upload-feedback",
    "run_etl":           "POST /run-etl",
    "analytics":         "GET /analytics-summary",
    "download_report":   "GET /download-report?format=xlsx|csv"
  }
}
```

---

## Phase 1 — Feedback CRUD

### `GET /feedback`
Retrieve all feedback records, most recent first.

**Query parameters**

| Name  | Type | Default | Description           |
| ----- | ---- | ------- | --------------------- |
| skip  | int  | 0       | Number of rows to skip |
| limit | int  | 100     | Max rows (1–500)       |

**Response 200** — array of feedback objects.

---

### `GET /feedback/{id}`
Retrieve a single feedback record.

**Response 200** — feedback object.
**Response 404** — `{"detail": "Feedback {id} not found"}`

---

### `POST /feedback`
Submit a new feedback entry.

**Request body**
```json
{
  "participant_name": "Rahul Sharma",
  "program_name": "Full Stack Workshop",
  "rating": 5,
  "comments": "Loved the hands-on labs"
}
```

**Validation**
- `participant_name`: required, 1–150 chars
- `program_name`: required, 1–200 chars
- `rating`: required integer 1–5
- `comments`: optional, up to 2000 chars

**Response 201** — created feedback object including `feedback_id` and `submitted_at`.
**Response 422** — validation error.

---

### `PUT /feedback/{id}`
Update an existing feedback (administrator action). All fields are optional — only send the ones you want to change.

**Request body (example)**
```json
{ "rating": 4, "comments": "Updated comments" }
```

**Response 200** — updated feedback object.
**Response 404** — feedback not found.

---

### `DELETE /feedback/{id}`
Delete a feedback record.

**Response 200**
```json
{ "message": "Feedback 7 deleted successfully" }
```

**Response 404** — feedback not found.

---

## Search

### `GET /search`
Search & filter feedback.

**Query parameters**

| Name         | Type   | Description                                              |
| ------------ | ------ | -------------------------------------------------------- |
| keyword      | string | Case-insensitive match in participant, program, comments |
| rating       | int    | Exact match, 1–5                                          |
| program_name | string | Case-insensitive partial match on program name           |

All parameters are optional and combinable.

**Example**
```
GET /search?keyword=workshop&rating=5
```

**Response 200** — array of feedback objects (most recent first).

---

## Stats (Dashboard)

### `GET /stats`
Aggregate counts used by the Phase 1 Dashboard page.

**Response 200**
```json
{
  "total_feedback": 12,
  "average_rating": 4.25,
  "rating_distribution": { "1": 0, "2": 1, "3": 2, "4": 4, "5": 5 }
}
```

---

## Phase 2 — ETL Pipeline

The ETL pipeline ingests CSV/Excel feedback datasets, validates and cleans the data, persists raw / cleaned / rejected rows, and computes analytics.

Required dataset columns (case-insensitive headers, in any order):

| Column           | Required | Notes                                                  |
| ---------------- | -------- | ------------------------------------------------------ |
| participant_name | yes      | trimmed, title-cased                                   |
| program_name     | yes      | trimmed, title-cased                                   |
| rating           | yes      | int 1–5; values outside the range are clipped (≤+5 from max) or rejected |
| comments         | yes      | optional content, normalized                           |
| submitted_date   | yes      | accepts many formats (ISO, dd/mm/yyyy, mm-dd-yyyy, …)  |

---

### `POST /upload-feedback`
Stage a CSV/XLSX file on the server (does not process it yet).

**Request** — `multipart/form-data` with field `file`.

**Response 201**
```json
{
  "stored_filename": "8c5d6f1c1c8c4f9a8a4ea0e9c0c1e7f4.xlsx",
  "original_filename": "sample_feedback.xlsx",
  "size_bytes": 18874,
  "message": "File uploaded successfully. Call POST /run-etl with this stored_filename to process it."
}
```

**Response 400** — unsupported file type.

---

### `POST /run-etl`
Run the ETL pipeline. Either upload a file inline (multipart), or reference a file you already uploaded via `/upload-feedback`.

**Option A — multipart upload (single round-trip)**
`multipart/form-data` with field `file`.

**Option B — JSON body referencing an already-uploaded file**
```json
{
  "stored_filename": "8c5d6f1c1c8c4f9a8a4ea0e9c0c1e7f4.xlsx",
  "original_filename": "sample_feedback.xlsx"
}
```

**Response 200**
```json
{
  "run_id": 3,
  "status": "success",
  "source_filename": "sample_feedback.xlsx",
  "started_at": "2026-05-20T10:00:01.123",
  "finished_at": "2026-05-20T10:00:02.987",
  "rows_total": 127,
  "rows_cleaned": 122,
  "rows_rejected": 3,
  "analytics": { ... see /analytics-summary ... }
}
```

**Response 422** — extraction or transformation failed; the body contains the same shape as above with `status: "failed"` and an `error_message`.

---

### `GET /etl-runs`
List recent ETL job runs (audit log).

**Query parameters**

| Name  | Type | Default | Description       |
| ----- | ---- | ------- | ----------------- |
| limit | int  | 20      | Max rows (1–200)  |

**Response 200** — array of run summaries.

---

### `GET /etl-runs/{run_id}`
Detailed information for one run, including analytics if the run succeeded.

**Response 404** — run not found.

---

### `GET /analytics-summary`
Analytics for the most recent successful ETL run (or a specific run via `run_id`).

**Query parameters**

| Name   | Type | Description                                       |
| ------ | ---- | ------------------------------------------------- |
| run_id | int  | Optional — defaults to the latest successful run. |

**Response 200**
```json
{
  "run_id": 3,
  "total_feedback": 122,
  "average_rating": 3.83,
  "highest_rated": { "program_name": "Python FastAPI Bootcamp", "average_rating": 4.46 },
  "lowest_rated":  { "program_name": "DevOps Essentials",       "average_rating": 3.25 },
  "sentiment": { "positive": 82, "neutral": 18, "negative": 22 },
  "program_ratings": [
    { "program_name": "Python FastAPI Bootcamp", "average_rating": 4.46, "review_count": 13 }
  ],
  "monthly_trend": [
    { "month": "2026-01", "count": 33 },
    { "month": "2026-02", "count": 15 }
  ]
}
```

---

### `GET /download-report`
Download the analytics report as a file.

**Query parameters**

| Name   | Type   | Default | Description                                     |
| ------ | ------ | ------- | ----------------------------------------------- |
| format | string | xlsx    | One of `xlsx` or `csv`                          |
| run_id | int    | —       | Optional; defaults to the latest successful run |

The Excel workbook contains the following sheets:
- **Summary** — KPI table
- **Programs** — per-program ratings
- **Monthly** — monthly trend
- **Cleaned** — full cleaned dataset
- **Rejected** — rejected rows with reasons

**Response 200** — file download.
**Response 404** — no successful ETL run available.

---

### `GET /rejected-feedback`
List the rejected rows (optionally filtered by run).

**Query parameters**

| Name   | Type | Default | Description                |
| ------ | ---- | ------- | -------------------------- |
| run_id | int  | —       | Filter by run              |
| limit  | int  | 200     | Max rows (1–1000)          |

**Response 200** — array of rejected-row objects, each including `rejection_reason`.

---

## Error Format

All errors follow FastAPI's standard format:

```json
{ "detail": "Human-readable message" }
```

`422 Unprocessable Entity` errors include a detailed list of which fields failed validation, or — for `/run-etl` — the failed run's audit payload.
