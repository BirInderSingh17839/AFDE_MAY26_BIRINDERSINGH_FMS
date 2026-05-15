# Feedback Management System

A centralized, full-stack Feedback Management System built as part of the **Phase 1 Capstone Project**.
The application allows participants to submit feedback for trainings, events, or products, and lets administrators view, search, filter, update, and delete feedback records.

---

## 1. Project Information

- **Project Title:** Feedback Management System (FMS)
- **Project Code:** FMS
- **Phase:** Phase 1
- **Project Type:** Full-Stack Web Application

### Project Overview
Organizations currently collect feedback through Google Forms, Excel sheets, and emails, resulting in scattered data, limited search, and no centralized management. This application provides a single, structured platform for feedback collection and management.

### Features Implemented
- Submit Feedback (Participant Name, Program/Event, Rating 1–5, Comments)
- View all feedback records (most recent first)
- View detailed feedback entry
- Update existing feedback (administrator action)
- Delete feedback
- Search & filter by keyword, rating, and program/event name
- Dashboard with total count, average rating, and rating distribution
- Responsive UI (desktop and mobile)
- REST API with auto-generated OpenAPI docs

### Out of Scope (Phase 1)
Authentication, AI/ML, sentiment analysis, semantic search, dashboards beyond basic stats, and cloud deployment.

---

## 2. Technology Stack

| Layer            | Technology               |
| ---------------- | ------------------------ |
| Frontend         | React 18 (Hooks, React Router) |
| Frontend HTTP    | Axios                    |
| Backend          | Python 3.10+, FastAPI    |
| ORM              | SQLAlchemy 2.x           |
| Validation       | Pydantic v2              |
| Database         | SQLite (default) / PostgreSQL |
| API Testing      | Postman / curl           |
| Version Control  | Git / GitHub             |

---

## 3. Project Structure

```
FeedbackManagementSystem/
├── backend/
│   ├── main.py              # FastAPI app entry, CORS, router registration
│   ├── database.py          # SQLAlchemy engine, session, Base
│   ├── models.py            # Feedback ORM model
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── crud.py              # DB operations (CRUD + search + stats)
│   ├── routers/
│   │   └── feedback.py      # All feedback API routes
│   ├── services/            # Reserved for future business logic
│   └── requirements.txt
│
├── frontend/
│   ├── package.json
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── App.js           # Root component, routes, layout
│       ├── App.css
│       ├── index.js
│       ├── index.css
│       ├── api.js           # Axios instance
│       ├── components/
│       │   ├── FeedbackForm.jsx
│       │   ├── FeedbackTable.jsx
│       │   └── RatingStars.jsx
│       ├── pages/
│       │   ├── Dashboard.jsx
│       │   ├── SubmitFeedback.jsx
│       │   ├── FeedbackList.jsx
│       │   ├── FeedbackDetails.jsx
│       │   ├── EditFeedback.jsx
│       │   └── SearchFeedback.jsx
│       └── services/
│           └── feedbackService.js
│
├── database/
│   ├── schema_sqlite.sql    # Reference DDL + sample data (SQLite)
│   └── schema_postgres.sql  # Reference DDL + sample data (PostgreSQL)
│
├── docs/
│   └── API.md               # API endpoint documentation
│
├── screenshots/             # UI & API testing screenshots
├── README.md
├── requirements.txt         # Root requirements (mirrors backend)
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

# run the API server
uvicorn main:app --reload --port 8000
```

The API is now available at:
- Base URL: `http://localhost:8000`
- Interactive docs (Swagger UI): `http://localhost:8000/docs`
- Alternative docs (ReDoc): `http://localhost:8000/redoc`

The SQLite database file `feedback.db` is created automatically inside `backend/` on first run.

### 4.3 Frontend Setup

```bash
cd frontend
npm install
npm start
```

The React app runs at `http://localhost:3000` and is pre-configured to call the FastAPI backend at `http://localhost:8000`.

To point at a different API URL, set the environment variable before starting:
```bash
# Windows
set REACT_APP_API_URL=http://localhost:8000 && npm start
# macOS/Linux
REACT_APP_API_URL=http://localhost:8000 npm start
```

### 4.4 Database Setup

**SQLite (default — zero setup):** the DB file is created automatically on first backend run. If you want to pre-seed sample data, run:
```bash
sqlite3 backend/feedback.db < database/schema_sqlite.sql
```

**PostgreSQL (optional):**
```bash
createdb fms_db
psql -d fms_db -f database/schema_postgres.sql
```
Then update `backend/database.py`:
```python
DATABASE_URL = "postgresql+psycopg2://<user>:<password>@localhost:5432/fms_db"
```
And uncomment `psycopg2-binary` in `backend/requirements.txt`.

---

## 5. API Endpoints

| Method | Endpoint              | Description                                |
| ------ | --------------------- | ------------------------------------------ |
| GET    | `/feedback`           | Retrieve all feedback (most recent first)  |
| GET    | `/feedback/{id}`      | Retrieve a single feedback by ID           |
| POST   | `/feedback`           | Submit new feedback                        |
| PUT    | `/feedback/{id}`      | Update an existing feedback                |
| DELETE | `/feedback/{id}`      | Delete a feedback record                   |
| GET    | `/search`             | Search/filter by keyword, rating, program  |
| GET    | `/stats`              | Dashboard stats (total / avg / distribution) |
| GET    | `/`                   | Health check                               |

### Example: Submit Feedback (POST `/feedback`)

Request:
```json
{
  "participant_name": "Rahul Sharma",
  "program_name": "Full Stack Workshop",
  "rating": 5,
  "comments": "Loved the hands-on labs"
}
```

Response (`201 Created`):
```json
{
  "feedback_id": 1,
  "participant_name": "Rahul Sharma",
  "program_name": "Full Stack Workshop",
  "rating": 5,
  "comments": "Loved the hands-on labs",
  "submitted_at": "2026-05-16T08:42:11"
}
```

### Example: Search (GET `/search?keyword=workshop&rating=5`)

Returns an array of feedback records matching the filters.

Full API details: see `docs/API.md`.

---

## 6. Rating Scale

| Rating | Meaning   |
| ------ | --------- |
| 1      | Poor      |
| 2      | Fair      |
| 3      | Good      |
| 4      | Very Good |
| 5      | Excellent |

---

## 7. Database Schema (Feedback Table)

| Column            | Data Type   | Notes                            |
| ----------------- | ----------- | -------------------------------- |
| feedback_id       | INTEGER PK  | Auto-increment                   |
| participant_name  | VARCHAR(150)| NOT NULL                         |
| program_name      | VARCHAR(200)| NOT NULL                         |
| rating            | INTEGER     | NOT NULL, CHECK 1 ≤ rating ≤ 5   |
| comments          | TEXT        | Optional                         |
| submitted_at      | DATETIME    | NOT NULL, defaults to now()      |

---

## 8. Testing the APIs

### With Swagger UI
Open `http://localhost:8000/docs` and use the "Try it out" buttons.

### With curl
```bash
# Submit
curl -X POST http://localhost:8000/feedback \
  -H "Content-Type: application/json" \
  -d '{"participant_name":"Test User","program_name":"Demo Workshop","rating":5,"comments":"Great"}'

# List
curl http://localhost:8000/feedback

# Search
curl "http://localhost:8000/search?keyword=workshop&rating=5"
```

### With Postman
Import the endpoints from `http://localhost:8000/openapi.json` (Postman → Import → Link).

---

## 9. Screenshots
Screenshots of the UI (Dashboard, Submit, Listing, Details, Search) and API testing in Postman/Swagger live in the `screenshots/` folder.

---

## 10. Future Enhancements (Phase 2+)
- JWT-based authentication & role-based access (Admin vs Participant)
- Analytics dashboard with charts and trends
- Sentiment analysis on the comments field
- AI-powered semantic search and GenAI summarization
- Cloud deployment (AWS / Azure / GCP) with CI/CD

---

## 11. Author
Built for the **AFDE Jan26** capstone batch.
