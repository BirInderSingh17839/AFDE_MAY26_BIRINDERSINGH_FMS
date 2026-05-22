# Feedback Management System

A centralized, full-stack Feedback Management System with an **ETL pipeline for bulk ingestion, transformation and analytics**, **JWT-based Role-Based Access Control** (admin vs user), and a **rebuilt v3 design system** inspired by Linear, Vercel and Stripe.
Built as the **Phase 1 + Phase 2 + RBAC + v3 UI Capstone Project**.

Administrators can submit, browse, search, edit, delete records and run the ETL pipeline. Regular users have read-only access — they can view feedback, search/filter, and see the analytics dashboard, but cannot mutate data or download reports. Phase 2 adds **bulk import** from CSV/Excel datasets through a Pandas-based ETL pipeline, **analytics dashboards** and **downloadable reports**.

## Test Credentials

| Role  | Email             | Password    |
| ----- | ----------------- | ----------- |
| Admin | admin@gmail.com   | 85Singh85@  |
| User  | user@gmail.com    | 85Singh85@  |

Both users are seeded automatically on the first backend startup.

---

## 1. Project Information

- **Project Title:** Feedback Management System (FMS)
- **Project Code:** FMS
- **Phases:** Phase 1 (Web app) + Phase 2 (ETL Pipeline)
- **Project Type:** Full-Stack Web Application with ETL

### Phase 1 features
- Submit feedback (Participant Name, Program/Event, Rating 1–5, Comments)
- View all feedback (most recent first)
- View / edit / delete individual records
- Search & filter by keyword, rating, and program/event
- Dashboard with totals, average rating, and rating distribution
- Responsive React UI
- REST API with auto-generated OpenAPI docs

### Phase 2 features
- Bulk **upload** feedback datasets (CSV or Excel)
- **ETL pipeline** (Extract → Transform → Load):
  - Validate required columns
  - Deduplicate records
  - Normalize text fields (trim, title-case names/programs)
  - Validate ratings (clip out-of-range values, reject unparseable)
  - Parse `submitted_date` from many formats
- Persist **raw / cleaned / rejected** rows into dedicated tables
- **Analytics**: avg rating per program, highest/lowest rated, monthly trend, basic keyword-based sentiment
- **Downloadable reports** in **CSV** and **multi-sheet Excel** formats
- Audit trail of every ETL run with row counts and error messages
- Analytics dashboard with bar/line/pie charts

### v3 UI features (NEW)
- Complete redesign — no reused layouts, colors, tables, dashboards or navigation
- Token-based design system in `App.css` with **dark/light theme** support and a runtime toggle
- Glassmorphism login page with animated gradient orbs; **no credentials shown on the UI**
- Modern **collapsible sidebar** with role-aware sections and a user-menu in the top bar
- Animated route transitions and micro-interactions via **framer-motion**
- New **review grid** for browsing feedback (avatars, sentiment pills, infinite-feel pagination)
- Drag-and-drop ETL upload with progress
- Dedicated **ETL Analytics** page with full run history, success-vs-failure charts, run-frequency trend, throughput chart, log drawer with rejected-row preview and per-run report downloads
- Session-timeout handling — auto-logout when the JWT `exp` claim lapses, returning the user to the login screen with a friendly notice
- **Forgot password** page
- Toast notifications animated with framer-motion
- Skeleton loaders on every list/chart card
- Mobile-first responsive shell (sidebar slides in over a backdrop)

### RBAC features
- **JWT-based authentication** with bcrypt password hashing
- Two roles: **admin** (full access) and **user** (read-only)
- Modern login page with role-aware redirect
  - Admin → Admin Dashboard
  - User → Review Viewer (`/feedback`)
- **Protected routes** on both frontend and backend — direct URL access is blocked
- Persistent login session via `localStorage` (auto-logout on 401)
- Sidebar / UI components dynamically hide admin-only actions for users
- API endpoints enforce roles via FastAPI dependencies (`require_admin`, `get_current_user`)
- Swagger UI "Authorize" button works with the seeded test credentials

### Role matrix

| Capability                       | Admin | User |
| -------------------------------- | :---: | :---: |
| Login / view own profile         |  ✓   |  ✓   |
| View feedback list & details     |  ✓   |  ✓   |
| Search & filter feedback         |  ✓   |  ✓   |
| View analytics dashboard         |  ✓   |  ✓   |
| Submit new feedback              |  ✓   |  —   |
| Edit feedback                    |  ✓   |  —   |
| Delete feedback                  |  ✓   |  —   |
| Upload CSV/Excel dataset         |  ✓   |  —   |
| Run ETL pipeline                 |  ✓   |  —   |
| Download analytics reports       |  ✓   |  —   |
| View ETL run history / rejected  |  ✓   |  —   |
| Phase-1 admin dashboard          |  ✓   |  —   |

---

## 2. Technology Stack

| Layer            | Technology                              |
| ---------------- | --------------------------------------- |
| Frontend         | React 18 (Hooks, React Router), Recharts, **framer-motion**, lucide-react |
| Frontend HTTP    | Axios                                   |
| Backend          | Python 3.10+, FastAPI                   |
| ORM              | SQLAlchemy 2.x                          |
| Validation       | Pydantic v2                             |
| Data processing  | **Pandas**, openpyxl                    |
| Database         | SQLite (default) / PostgreSQL           |
| Configuration    | python-dotenv (.env)                    |
| API Testing      | Postman / curl / Swagger UI             |
| Version Control  | Git / GitHub                            |

---

## 3. Project Structure

```
FeedbackManagementSystem/
├── backend/
│   ├── main.py                      # FastAPI entry, CORS, router registration
│   ├── database.py                  # SQLAlchemy engine (DATABASE_URL from env)
│   ├── models.py                    # Phase 1 + Phase 2 ORM models
│   ├── schemas.py                   # Pydantic request/response schemas
│   ├── crud.py                      # Feedback CRUD operations
│   ├── routers/
│   │   ├── feedback.py              # Phase 1 feedback routes
│   │   └── etl.py                   # Phase 2 ETL routes (NEW)
│   ├── services/
│   │   └── etl/                     # ETL pipeline package (NEW)
│   │       ├── __init__.py
│   │       ├── config.py            # Constants & env-backed config
│   │       ├── extract.py           # CSV/Excel readers + column validation
│   │       ├── transform.py         # Cleaning, validation, sentiment
│   │       ├── load.py              # Persist raw/cleaned/rejected rows
│   │       ├── analytics.py         # Summary metric computation
│   │       ├── reports.py           # CSV / Excel report generation
│   │       └── pipeline.py          # Orchestrator
│   ├── .env.example                 # Sample environment configuration
│   └── requirements.txt
│
├── frontend/
│   ├── package.json
│   ├── public/
│   └── src/
│       ├── App.js                   # Routes + layout
│       ├── components/Sidebar.jsx   # ETL menu items added
│       ├── pages/
│       │   ├── Dashboard.jsx        # Phase 1 dashboard
│       │   ├── SubmitFeedback.jsx
│       │   ├── FeedbackList.jsx
│       │   ├── FeedbackDetails.jsx
│       │   ├── EditFeedback.jsx
│       │   ├── SearchFeedback.jsx
│       │   ├── ETLUpload.jsx        # NEW – file upload + run ETL
│       │   ├── AnalyticsDashboard.jsx # NEW – charts + KPIs
│       │   └── ETLRuns.jsx          # NEW – run history + rejected rows
│       └── services/
│           ├── feedbackService.js
│           └── etlService.js        # NEW
│
├── database/
│   ├── schema_sqlite.sql            # DDL + sample data (Phase 1 + Phase 2)
│   └── schema_postgres.sql
│
├── sample_data/                     # NEW
│   ├── sample_feedback.csv          # ≥100 sample records (with intentional ETL noise)
│   └── sample_feedback.xlsx
│
├── docs/
│   └── API.md                       # Full endpoint reference
│
├── screenshots/
├── README.md
├── requirements.txt
└── .gitignore
```

---

## 4. Setup Instructions

### 4.1 Prerequisites
- Python 3.10 or higher
- Node.js 16+ and npm
- (Optional) PostgreSQL 14+ if not using SQLite

### 4.2 Backend Setup

```bash
cd backend

# create & activate virtual environment (recommended)
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

# install dependencies
pip install -r requirements.txt

# (optional) copy and adjust the environment file
copy .env.example .env       # Windows
cp .env.example .env         # macOS/Linux

# run the API server
uvicorn main:app --reload --port 8000
```

The API is now available at:
- Base URL: `http://localhost:8000`
- Interactive docs (Swagger UI): `http://localhost:8000/docs`
- Alternative docs (ReDoc): `http://localhost:8000/redoc`

The SQLite database file `feedback.db` is created automatically inside `backend/` on first run. All ETL tables (`raw_feedback`, `cleaned_feedback`, `rejected_feedback`, `analytics_summary`, `etl_runs`) are auto-created at startup.

### 4.3 Frontend Setup

```bash
cd frontend
npm install   # installs the new framer-motion dependency too
npm start
```

The React app runs at `http://localhost:3000` and is pre-configured to call the FastAPI backend at `http://localhost:8000`.
On first paint the app respects your OS dark/light preference; flip between them via the sun/moon button in the top bar.

To point at a different API URL:
```bash
# Windows
set REACT_APP_API_URL=http://localhost:8000 && npm start
# macOS/Linux
REACT_APP_API_URL=http://localhost:8000 npm start
```

### 4.4 Database Setup

**SQLite (default — zero setup):** the DB file is created automatically on first backend run. To pre-seed Phase 1 sample data and Phase 2 ETL tables manually:
```bash
sqlite3 backend/feedback.db < database/schema_sqlite.sql
```

**PostgreSQL (optional):**
```bash
createdb fms_db
psql -d fms_db -f database/schema_postgres.sql
```
Then either edit `backend/database.py` or set:
```
DATABASE_URL=postgresql+psycopg2://<user>:<password>@localhost:5432/fms_db
```
in `backend/.env`, and uncomment `psycopg2-binary` in `backend/requirements.txt`.

### 4.5 Environment Variables (Phase 2 + RBAC)

| Variable                | Default                | Description                                  |
| ----------------------- | ---------------------- | -------------------------------------------- |
| `DATABASE_URL`          | `sqlite:///./feedback.db` | SQLAlchemy URL                            |
| `FMS_ALLOWED_ORIGINS`   | `*`                    | Comma-separated CORS origins                 |
| `ETL_RATING_MIN`        | `1`                    | Minimum valid rating                         |
| `ETL_RATING_MAX`        | `5`                    | Maximum valid rating                         |
| `ETL_UPLOAD_DIR`        | `./uploads`            | Where uploaded files are staged              |
| `ETL_REPORTS_DIR`       | `./reports`            | Where generated reports are saved            |
| `JWT_SECRET_KEY`        | (placeholder)          | **Change in production.** Used to sign JWTs. |
| `JWT_ALGORITHM`         | `HS256`                | JWT signing algorithm                        |
| `JWT_EXPIRES_MINUTES`   | `720` (12 hours)       | Access-token lifetime                        |

---

## 5. API Endpoints (overview)

All endpoints except `/auth/login` and `/` require a `Authorization: Bearer <jwt>` header. Admin-only endpoints return 403 if called by a `user`.

| Phase | Method | Endpoint              | Roles allowed | Description                                    |
| ----- | ------ | --------------------- | ------------- | ---------------------------------------------- |
| Auth  | POST   | `/auth/login`         | (public)      | Email + password → JWT                         |
| Auth  | GET    | `/auth/me`            | admin, user   | Current authenticated user                     |
| Auth  | POST   | `/auth/logout`        | admin, user   | Stateless logout (client discards token)       |
| 1     | GET    | `/feedback`           | admin, user   | Retrieve all feedback                          |
| 1     | GET    | `/feedback/{id}`      | admin, user   | Retrieve a single feedback                     |
| 1     | POST   | `/feedback`           | **admin**     | Submit new feedback                            |
| 1     | PUT    | `/feedback/{id}`      | **admin**     | Update an existing feedback                    |
| 1     | DELETE | `/feedback/{id}`      | **admin**     | Delete a feedback record                       |
| 1     | GET    | `/search`             | admin, user   | Search/filter by keyword, rating, program      |
| 1     | GET    | `/stats`              | admin, user   | Dashboard stats (total / avg / distribution)   |
| 2     | POST   | `/upload-feedback`    | **admin**     | Stage a CSV/XLSX file                          |
| 2     | POST   | `/run-etl`            | **admin**     | Run the ETL pipeline                           |
| 2     | GET    | `/etl-runs`           | admin, user   | Audit log of ETL runs                          |
| 2     | GET    | `/etl-runs/{id}`      | admin, user   | Detail for a single run                        |
| 2     | GET    | `/analytics-summary`  | admin, user   | Latest analytics payload                       |
| 2     | GET    | `/download-report`    | **admin**     | Download report (`format=csv|xlsx`)            |
| 2     | GET    | `/rejected-feedback`  | **admin**     | List rejected rows for a run                   |
| —     | GET    | `/`                   | (public)      | Health check                                   |

Full request/response details: see [`docs/API.md`](docs/API.md).

### Logging in from curl

```bash
# 1. Get a token
TOKEN=$(curl -s -X POST http://localhost:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@gmail.com","password":"85Singh85@"}' \
  | python -c "import sys,json; print(json.load(sys.stdin)['access_token'])")

# 2. Call any protected endpoint
curl -H "Authorization: Bearer $TOKEN" http://localhost:8000/feedback
```

### Logging in from Swagger UI

Open `http://localhost:8000/docs`, click **Authorize**, enter `admin@gmail.com` / `85Singh85@`. Then "Try it out" buttons hit the API with your token.

---

## 6. Running the ETL Pipeline

### 6.1 From the Web UI
1. Start the backend (`uvicorn main:app --reload --port 8000`).
2. Start the frontend (`npm start`).
3. Open `http://localhost:3000`, click **ETL Pipeline → Upload Dataset**.
4. Pick `sample_data/sample_feedback.csv` (or `.xlsx`) and click **Upload & Run ETL**.
5. After the run completes, open **Analytics** for charts, or click the report download buttons.

### 6.2 From Swagger / Postman
```
POST http://localhost:8000/run-etl
multipart/form-data
  file: <attach sample_feedback.xlsx>
```
or in two steps:
```
POST /upload-feedback   (returns stored_filename)
POST /run-etl           with JSON body { "stored_filename": "...", "original_filename": "..." }
```

### 6.3 From curl
```bash
curl -F "file=@sample_data/sample_feedback.csv" http://localhost:8000/run-etl
curl "http://localhost:8000/analytics-summary"
curl -OJ "http://localhost:8000/download-report?format=xlsx"
```

---

## 7. ETL Transformation Rules

| Stage      | Rule                                                                      |
| ---------- | ------------------------------------------------------------------------- |
| Extract    | Validate columns: `participant_name`, `program_name`, `rating`, `comments`, `submitted_date`. Unsupported file types → 400. |
| Transform  | Drop exact duplicates.                                                    |
| Transform  | Trim whitespace, title-case names and programs.                           |
| Transform  | Normalize comments (collapse whitespace, capitalise first letter).        |
| Transform  | Ratings outside `[1,5]` clipped if within ±5; otherwise rejected.         |
| Transform  | Missing rating / missing name / missing program / unparseable date → rejected with reason. |
| Transform  | Sentiment derived from comment keywords + rating fallback.                |
| Load       | Raw rows → `raw_feedback`; clean rows → `cleaned_feedback`; rejected rows → `rejected_feedback`. |
| Analytics  | Summary metrics persisted to `analytics_summary`, keyed by ETL run.       |

---

## 8. Rating Scale

| Rating | Meaning   |
| ------ | --------- |
| 1      | Poor      |
| 2      | Fair      |
| 3      | Good      |
| 4      | Very Good |
| 5      | Excellent |

---

## 9. Database Schema (highlights)

Phase 1 — `feedback` (unchanged): `feedback_id, participant_name, program_name, rating, comments, submitted_at`.

Phase 2 — new tables:

| Table              | Purpose                                              |
| ------------------ | ---------------------------------------------------- |
| `etl_runs`         | One row per ETL execution (audit log)                |
| `raw_feedback`     | Untouched rows as uploaded                           |
| `cleaned_feedback` | Validated/cleaned rows (with `sentiment`)            |
| `rejected_feedback`| Rows that failed validation + `rejection_reason`     |
| `analytics_summary`| Per-run summary metrics keyed by `metric_key`        |

Full DDL: see `database/schema_sqlite.sql` / `database/schema_postgres.sql`.

---

## 10. Sample Dataset

`sample_data/sample_feedback.csv` and `.xlsx` contain **127 records** including:
- 120 realistic feedback entries across 10 programs
- 2 exact duplicates (de-duped by the ETL)
- 1 out-of-range rating (`9`) and 1 zero rating (both clipped)
- 1 missing rating (rejected)
- 1 missing name (rejected)
- 1 missing date (rejected)

Running the ETL on this file yields **122 cleaned, 3 rejected**, illustrating each transformation rule.

---

## 11. Testing the APIs

### With Swagger UI
Open `http://localhost:8000/docs` and use the "Try it out" buttons.

### With curl
```bash
# Phase 1 — submit & list
curl -X POST http://localhost:8000/feedback -H "Content-Type: application/json" \
  -d '{"participant_name":"Test User","program_name":"Demo Workshop","rating":5,"comments":"Great"}'
curl http://localhost:8000/feedback

# Phase 2 — run ETL on the sample dataset and fetch analytics
curl -F "file=@sample_data/sample_feedback.csv" http://localhost:8000/run-etl
curl http://localhost:8000/analytics-summary
curl -OJ "http://localhost:8000/download-report?format=xlsx"
```

### With Postman
Import `http://localhost:8000/openapi.json` (Postman → Import → Link).

---

## 12. Screenshots
Screenshots live in the `screenshots/` folder.

---

## 13. Future Enhancements
- JWT auth & role-based access (Admin vs Participant)
- Replace keyword sentiment with an ML/LLM-based model
- Background ETL workers (Celery / RQ) for large files
- Cloud deployment (AWS / Azure / GCP) with CI/CD

---

## 14. Author
Built for the **AFDE Jan26** capstone batch.
