# Feedback Management System — API Documentation

Base URL: `http://localhost:8000`

Interactive (auto-generated) docs:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- OpenAPI JSON: `http://localhost:8000/openapi.json`

All endpoints return JSON. All requests with a body must use `Content-Type: application/json`.

---

## Health

### `GET /`
Health check.

**Response 200**
```json
{
  "service": "Feedback Management System API",
  "status": "running",
  "docs": "/docs"
}
```

---

## Feedback CRUD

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
Aggregate counts used by the Dashboard page.

**Response 200**
```json
{
  "total_feedback": 12,
  "average_rating": 4.25,
  "rating_distribution": { "1": 0, "2": 1, "3": 2, "4": 4, "5": 5 }
}
```

---

## Error Format

All errors follow FastAPI's standard format:

```json
{ "detail": "Human-readable message" }
```

`422 Unprocessable Entity` errors include a detailed list of which fields failed validation.
