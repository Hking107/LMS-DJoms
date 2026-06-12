# Product Requirements Document (PRD)

## LMS — Learning Management System App ("LMS-DJoms")

| | |
|---|---|
| **Document version** | 1.0 |
| **Date** | June 12, 2026 |
| **Status** | Draft |
| **Author** | Product Management |

---

## 1. Project Purpose

The LMS App is a lightweight, web-based Learning Management System that allows users to create, organize, and track learning content (courses, modules, and lessons) in one place.

- **Problem statement:** Learners and instructors often manage course material across scattered tools (documents, spreadsheets, notes apps), with no single source of truth, no prioritization, and no easy way to find content.
- **Goal:** Provide a simple, fast, and responsive application where users can:
  - Create and manage courses and lessons with persistent storage.
  - Prioritize learning items using priority labels.
  - Quickly find content via search and filters.
- **Target audience:**
  - Individual learners organizing self-study material.
  - Instructors/tutors managing small course catalogs.
  - Small teams or training groups that need a no-frills internal LMS.
- **Success criteria:**
  - A user can create a course and add lessons in under 2 minutes.
  - All data survives page reloads and server restarts (database persistence).
  - Search returns relevant results in under 500 ms for typical catalogs.

---

## 2. User Stories

### Learner

- As a learner, I want to **follow courses and lessons** so that I can organize my study material in one place.
- As a learner, I want to **mark lessons as completed** so that I can track my progress through a course.
- As a learner, I want to **see priority label (High / Medium / Low) to each course or lesson** so that I know what to study first.
- As a learner, I want to **search my courses and lessons by keyword** so that I can quickly find specific content.
- As a learner, I want to **filter content by priority or completion status** so that I can focus on what matters now.

### Instructor / Content Manager
- As an instructor, I want to **
- As an instructor, I want to **creat, edit and delete courses and lessons** so that the catalog stays accurate and up to date.
- As an instructor, I want to **organize lessons within a course in a defined order** so that learners follow the intended sequence.
- As an instructor, I want my **content saved automatically to a database** so that nothing is lost between sessions.

### All Users

- As a user, I want the app to **work well on my phone, tablet, and desktop** so that I can learn anywhere.
- As a user, I want the interface to **load quickly and respond instantly** so that managing content never feels slow.

---

## 3. Key Features

### 3.1 Course & Lesson Management (CRUD)

- Create, read, update, and delete **courses** (title, description, priority, created/updated timestamps).
- Create, read, update, and delete **lessons** within a course (title, content/notes, order, status, priority).
- Mark lessons as **completed / in progress / not started**.
- Per-course progress indicator (e.g., "4 of 10 lessons completed").

### 3.2 Data Persistence (Database)

- All courses, lessons, and metadata are stored in a **relational database** (SQLite for development, PostgreSQL-ready for production).
- Data persists across page reloads, browser sessions, and server restarts.
- Backend exposes a **REST API** for all data operations; no data is stored only in the browser.
- Basic data integrity rules:
  - A lesson must belong to an existing course (foreign key).
  - Deleting a course deletes its lessons (cascade), with a confirmation prompt in the UI.

### 3.3 Priority Labels

- Each course and lesson can be assigned one priority: **High**, **Medium**, or **Low** (default: Medium).
- Priorities are displayed as **color-coded badges** (e.g., red = High, amber = Medium, green = Low).
- Priority can be changed at any time from the list view or the edit form.
- Lists can be **sorted by priority**.

### 3.4 Search & Filter

- **Search:** Free-text search across course titles, descriptions, and lesson titles/content.
  - Case-insensitive, partial-match search.
  - Results update as the user types (debounced live search).
- **Filters:** Combinable filters for:
  - Priority (High / Medium / Low).
  - Completion status (Completed / In progress / Not started).
  - Course (when browsing lessons).
- **Sort options:** By title (A–Z), priority, creation date, or last updated.
- Clear visual indication of active filters and a one-click "clear all filters" action.

---

## 4. Non-Functional Requirements

### 4.1 Responsive Design

- Fully usable on screens from **320 px (mobile) to 1920 px+ (desktop)**.
- Mobile-first layout: lists collapse into cards, navigation adapts to small screens.
- Touch-friendly targets (minimum 44×44 px) on mobile devices.
- No horizontal scrolling at any supported breakpoint.

### 4.2 Performance

- API responses for standard CRUD operations in **under 200 ms** (server-side, typical dataset).
- Search/filter results rendered in **under 500 ms** end to end.
- Initial page load in **under 2 seconds** on a standard broadband connection.
- Frontend kept lightweight: no heavy frameworks, minimal dependencies, assets minified.

### 4.3 Usability & Accessibility

- Clean, modern UI with consistent spacing, typography, and color usage.
- Semantic HTML and keyboard navigability for core flows.
- Sufficient color contrast (WCAG AA) — priority badges also distinguishable by text, not color alone.
- Clear empty states, loading states, and error messages.

### 4.4 Reliability & Data Integrity

- No data loss on server restart (database-backed persistence).
- Destructive actions (delete course/lesson) require user confirmation.
- API input validation with meaningful error responses (HTTP status codes + messages).

### 4.5 Maintainability

- Clear separation between backend (API) and frontend (static client).
- Documented API (auto-generated OpenAPI/Swagger docs via FastAPI).
- Consistent code style and a README with setup instructions.

---

## 5. Tech Stack

### Backend

- **Python 3.11+** with **FastAPI** — REST API framework with automatic OpenAPI documentation.
- **Uvicorn** — ASGI server.
- **SQLAlchemy** (ORM) with **SQLite** for development; PostgreSQL-compatible for production.
- **Pydantic** — request/response validation and serialization.

### Frontend

- **HTML5** — semantic markup.
- **CSS3** (vanilla) — responsive layout using Flexbox/Grid and media queries; no CSS framework.
- **JavaScript (Vanilla, ES6+)** — DOM manipulation and `fetch` API calls to the backend; no frontend framework.

### Tooling & Infrastructure

- **Git** — version control.
- **pip / requirements.txt** — Python dependency management.
- **pytest** — backend API tests (optional, recommended).
- Local development: FastAPI serves the API; static frontend served by FastAPI's static files or any simple static server.

---

## 6. Data Model (High-Level)

### Course

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Primary key, auto-increment |
| `title` | string | Required, max 200 chars |
| `description` | text | Optional |
| `priority` | enum | `high` / `medium` / `low`, default `medium` |
| `created_at` | datetime | Auto-set |
| `updated_at` | datetime | Auto-updated |

### Lesson

| Field | Type | Notes |
|---|---|---|
| `id` | integer | Primary key, auto-increment |
| `course_id` | integer | Foreign key → Course, cascade delete |
| `title` | string | Required, max 200 chars |
| `content` | text | Optional notes/material |
| `order` | integer | Position within the course |
| `priority` | enum | `high` / `medium` / `low`, default `medium` |
| `status` | enum | `not_started` / `in_progress` / `completed` |
| `created_at` | datetime | Auto-set |
| `updated_at` | datetime | Auto-updated |

---

## 7. API Endpoints (High-Level)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/courses` | List courses (supports `search`, `priority`, `sort` query params) |
| `POST` | `/api/courses` | Create a course |
| `GET` | `/api/courses/{id}` | Get a single course with its lessons |
| `PUT` | `/api/courses/{id}` | Update a course |
| `DELETE` | `/api/courses/{id}` | Delete a course (and its lessons) |
| `GET` | `/api/courses/{id}/lessons` | List lessons (supports `search`, `priority`, `status` filters) |
| `POST` | `/api/courses/{id}/lessons` | Create a lesson in a course |
| `PUT` | `/api/lessons/{id}` | Update a lesson |
| `DELETE` | `/api/lessons/{id}` | Delete a lesson |

---

## 8. Scope

### In Scope (MVP)

- Course and lesson CRUD with database persistence.
- Priority labels with sorting.
- Search and combinable filters.
- Lesson completion tracking and per-course progress.
- Responsive, accessible UI.

### Out of Scope (Future Considerations)

- User accounts, authentication, and roles.
- File/video uploads and rich media lessons.
- Quizzes, grading, and certificates.
- Notifications and reminders.
- Multi-tenant or collaborative features.

---

## 9. Milestones (Suggested)

1. **M1 — Backend foundation:** FastAPI project, database models, CRUD endpoints, OpenAPI docs.
2. **M2 — Frontend core:** Course/lesson list and detail views, create/edit/delete flows.
3. **M3 — Priority & discovery:** Priority badges, sorting, search, and filters.
4. **M4 — Polish:** Responsive refinements, accessibility pass, performance tuning, README.
