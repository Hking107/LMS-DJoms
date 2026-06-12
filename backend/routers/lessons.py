from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import case, or_
from sqlalchemy.orm import Session

from .. import models, schemas
from ..database import get_db
from .courses import get_course_or_404

router = APIRouter(prefix="/api", tags=["lessons"])

PRIORITY_ORDER = case(
    (models.Lesson.priority == "high", 0),
    (models.Lesson.priority == "medium", 1),
    else_=2,
)


def get_lesson_or_404(lesson_id: int, db: Session) -> models.Lesson:
    lesson = db.get(models.Lesson, lesson_id)
    if lesson is None:
        raise HTTPException(status_code=404, detail="Lesson not found")
    return lesson


@router.get("/courses/{course_id}/lessons", response_model=list[schemas.LessonOut])
def list_lessons(
    course_id: int,
    search: str | None = None,
    priority: schemas.Priority | None = None,
    status: schemas.Status | None = None,
    sort: str = "position",
    db: Session = Depends(get_db),
):
    get_course_or_404(course_id, db)
    query = db.query(models.Lesson).filter(models.Lesson.course_id == course_id)
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(models.Lesson.title.ilike(like), models.Lesson.content.ilike(like))
        )
    if priority:
        query = query.filter(models.Lesson.priority == priority.value)
    if status:
        query = query.filter(models.Lesson.status == status.value)
    sorts = {
        "position": models.Lesson.position,
        "title": models.Lesson.title,
        "priority": PRIORITY_ORDER,
        "created": models.Lesson.created_at.desc(),
        "updated": models.Lesson.updated_at.desc(),
    }
    query = query.order_by(sorts.get(sort, models.Lesson.position))
    return query.all()


@router.post(
    "/courses/{course_id}/lessons",
    response_model=schemas.LessonOut,
    status_code=201,
)
def create_lesson(
    course_id: int, payload: schemas.LessonCreate, db: Session = Depends(get_db)
):
    get_course_or_404(course_id, db)
    data = payload.model_dump()
    if data.get("position") == 0:
        max_pos = (
            db.query(models.Lesson.position)
            .filter(models.Lesson.course_id == course_id)
            .order_by(models.Lesson.position.desc())
            .first()
        )
        data["position"] = (max_pos[0] + 1) if max_pos else 1
    lesson = models.Lesson(course_id=course_id, **data)
    db.add(lesson)
    db.commit()
    db.refresh(lesson)
    return lesson


@router.put("/lessons/{lesson_id}", response_model=schemas.LessonOut)
def update_lesson(
    lesson_id: int, payload: schemas.LessonUpdate, db: Session = Depends(get_db)
):
    lesson = get_lesson_or_404(lesson_id, db)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(lesson, key, value)
    db.commit()
    db.refresh(lesson)
    return lesson


@router.delete("/lessons/{lesson_id}", status_code=204)
def delete_lesson(lesson_id: int, db: Session = Depends(get_db)):
    lesson = get_lesson_or_404(lesson_id, db)
    db.delete(lesson)
    db.commit()
