from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import case, or_
from sqlalchemy.orm import Session, selectinload

from .. import models, schemas
from ..database import get_db

router = APIRouter(prefix="/api/courses", tags=["courses"])

PRIORITY_ORDER = case(
    (models.Course.priority == "high", 0),
    (models.Course.priority == "medium", 1),
    else_=2,
)

SORTS = {
    "title": models.Course.title,
    "priority": PRIORITY_ORDER,
    "created": models.Course.created_at.desc(),
    "updated": models.Course.updated_at.desc(),
}


def get_course_or_404(course_id: int, db: Session) -> models.Course:
    course = db.get(models.Course, course_id)
    if course is None:
        raise HTTPException(status_code=404, detail="Course not found")
    return course


def with_counts(course: models.Course) -> schemas.CourseOut:
    out = schemas.CourseOut.model_validate(course)
    out.lesson_count = len(course.lessons)
    out.completed_count = sum(1 for l in course.lessons if l.status == "completed")
    return out


@router.get("", response_model=list[schemas.CourseOut])
def list_courses(
    search: str | None = None,
    priority: schemas.Priority | None = None,
    sort: str = "updated",
    db: Session = Depends(get_db),
):
    query = db.query(models.Course).options(selectinload(models.Course.lessons))
    if search:
        like = f"%{search}%"
        query = query.filter(
            or_(models.Course.title.ilike(like), models.Course.description.ilike(like))
        )
    if priority:
        query = query.filter(models.Course.priority == priority.value)
    query = query.order_by(SORTS.get(sort, SORTS["updated"]))
    return [with_counts(c) for c in query.all()]


@router.post("", response_model=schemas.CourseOut, status_code=201)
def create_course(payload: schemas.CourseCreate, db: Session = Depends(get_db)):
    course = models.Course(**payload.model_dump())
    db.add(course)
    db.commit()
    db.refresh(course)
    return with_counts(course)


@router.get("/{course_id}", response_model=schemas.CourseDetail)
def get_course(course_id: int, db: Session = Depends(get_db)):
    course = get_course_or_404(course_id, db)
    out = schemas.CourseDetail.model_validate(course)
    out.lesson_count = len(course.lessons)
    out.completed_count = sum(1 for l in course.lessons if l.status == "completed")
    return out


@router.put("/{course_id}", response_model=schemas.CourseOut)
def update_course(
    course_id: int, payload: schemas.CourseUpdate, db: Session = Depends(get_db)
):
    course = get_course_or_404(course_id, db)
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(course, key, value)
    db.commit()
    db.refresh(course)
    return with_counts(course)


@router.delete("/{course_id}", status_code=204)
def delete_course(course_id: int, db: Session = Depends(get_db)):
    course = get_course_or_404(course_id, db)
    db.delete(course)
    db.commit()
