# LMS DJoms — Learning Management System

A lightweight web-based LMS for organizing courses and lessons, with priority labels, search/filter, progress tracking, and database persistence. See [PRD.md](PRD.md) for full product requirements.

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, SQLite
- **Frontend:** HTML5, CSS3, vanilla JavaScript (no frameworks)

## Getting Started

### 1. Set up the environment

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 2. Run the app

```bash
uvicorn backend.main:app --reload
```

The app is served at [http://localhost:8000](http://localhost:8000).
Interactive API docs (Swagger) are at [http://localhost:8000/docs](http://localhost:8000/docs).

The SQLite database (`lms.db`) is created automatically in the project root on first run.

## Project Structure

```
backend/
  main.py          # FastAPI app, serves API + static frontend
  database.py      # SQLAlchemy engine and session
  models.py        # Course and Lesson ORM models
  schemas.py       # Pydantic request/response schemas
  routers/
    courses.py     # Course CRUD endpoints
    lessons.py     # Lesson CRUD endpoints
frontend/
  index.html       # Single-page app shell
  css/styles.css   # Responsive styles
  js/api.js        # REST API client
  js/app.js        # App logic, hash routing, rendering
```

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/courses` | List courses (`search`, `priority`, `sort`) |
| `POST` | `/api/courses` | Create a course |
| `GET` | `/api/courses/{id}` | Course detail with lessons |
| `PUT` | `/api/courses/{id}` | Update a course |
| `DELETE` | `/api/courses/{id}` | Delete a course and its lessons |
| `GET` | `/api/courses/{id}/lessons` | List lessons (`search`, `priority`, `status`, `sort`) |
| `POST` | `/api/courses/{id}/lessons` | Add a lesson to a course |
| `PUT` | `/api/lessons/{id}` | Update a lesson |
| `DELETE` | `/api/lessons/{id}` | Delete a lesson |
