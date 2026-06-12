from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class Priority(str, Enum):
    high = "high"
    medium = "medium"
    low = "low"


class Status(str, Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    completed = "completed"


# ---------- Lessons ----------

class LessonBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    content: str = ""
    position: int = 0
    priority: Priority = Priority.medium
    status: Status = Status.not_started


class LessonCreate(LessonBase):
    pass


class LessonUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=200)
    content: str | None = None
    position: int | None = None
    priority: Priority | None = None
    status: Status | None = None


class LessonOut(LessonBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    course_id: int
    created_at: datetime
    updated_at: datetime


# ---------- Courses ----------

class CourseBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str = ""
    priority: Priority = Priority.medium


class CourseCreate(CourseBase):
    pass


class CourseUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = None
    priority: Priority | None = None


class CourseOut(CourseBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    created_at: datetime
    updated_at: datetime
    lesson_count: int = 0
    completed_count: int = 0


class CourseDetail(CourseOut):
    lessons: list[LessonOut] = []
