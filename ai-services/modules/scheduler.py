# Schedule Generator Module
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timedelta
import math

router = APIRouter()

# ─── Pydantic Models ──────────────────────────────────────────

class SubjectInput(BaseModel):
    id: Optional[int] = None
    name: str
    difficulty: str = "medium"  # easy, medium, hard
    exam_date: str  # YYYY-MM-DD
    hours_per_day: Optional[float] = 2.0
    topics: Optional[List[str]] = []

class ScheduleRequest(BaseModel):
    subjects: List[SubjectInput]
    hours_per_day: float = Field(default=4.0, ge=1, le=16)

class TaskItem(BaseModel):
    subject: str
    topic: str
    type: str  # study, revision, mock_test, buffer
    duration_hours: float

class DayPlan(BaseModel):
    date: str
    day_label: str
    tasks: List[TaskItem]
    total_hours: float

class ScheduleResponse(BaseModel):
    schedule: List[DayPlan]
    total_days: int
    message: str

# ─── Difficulty Multipliers ───────────────────────────────────

DIFFICULTY_MULTIPLIER = {"easy": 0.8, "medium": 1.0, "hard": 1.4}
DIFFICULTY_TOPICS = {"easy": 3, "medium": 5, "hard": 8}

# ─── Schedule Generation Logic ────────────────────────────────

def generate_topics_for_subject(subject: SubjectInput) -> List[str]:
    """Generate or use provided topics for scheduling."""
    if subject.topics and len(subject.topics) > 0:
        return subject.topics
    
    # Auto-generate topic names
    num_topics = DIFFICULTY_TOPICS.get(subject.difficulty, 5)
    return [f"{subject.name} - Topic {i+1}" for i in range(num_topics)]

@router.post("/generate-schedule", response_model=ScheduleResponse)
async def generate_schedule(request: ScheduleRequest):
    """Generate a day-wise study schedule for all subjects."""
    try:
        today = datetime.now().date()
        schedule = []
        
        # Process each subject
        all_study_items = []
        all_revision_items = []
        all_mock_items = []
        
        for subject in request.subjects:
            exam_date = datetime.strptime(subject.exam_date, "%Y-%m-%d").date()
            days_left = (exam_date - today).days
            
            if days_left <= 0:
                continue
            
            multiplier = DIFFICULTY_MULTIPLIER.get(subject.difficulty, 1.0)
            topics = generate_topics_for_subject(subject)
            
            # Allocate: 70% study, 20% revision, 10% mock test
            study_days = max(1, math.floor(days_left * 0.70))
            revision_days = max(1, math.floor(days_left * 0.20))
            mock_days = max(1, days_left - study_days - revision_days - 1)  # 1 buffer
            
            hours_for_subject = min(subject.hours_per_day or 2.0, request.hours_per_day)
            hours_per_topic = (hours_for_subject * study_days * multiplier) / max(len(topics), 1)
            hours_per_topic = round(min(hours_per_topic, hours_for_subject), 1)
            
            for topic in topics:
                all_study_items.append({
                    "subject": subject.name,
                    "exam_date": subject.exam_date,
                    "topic": topic,
                    "type": "study",
                    "duration_hours": max(0.5, hours_per_topic)
                })
            
            # Revision slots
            for i in range(revision_days):
                all_revision_items.append({
                    "subject": subject.name,
                    "exam_date": subject.exam_date,
                    "topic": f"Revision {i+1}: {subject.name} Key Concepts",
                    "type": "revision",
                    "duration_hours": round(hours_for_subject * 0.5, 1)
                })
            
            # Mock tests
            for i in range(mock_days):
                all_mock_items.append({
                    "subject": subject.name,
                    "exam_date": subject.exam_date,
                    "topic": f"Mock Test {i+1}: {subject.name}",
                    "type": "mock_test",
                    "duration_hours": round(hours_for_subject * 0.75, 1)
                })
        
        # Sort by exam proximity
        all_study_items.sort(key=lambda x: x["exam_date"])
        all_revision_items.sort(key=lambda x: x["exam_date"])
        all_mock_items.sort(key=lambda x: x["exam_date"])
        
        # Merge all tasks into a sequential schedule
        all_tasks = all_study_items + all_revision_items + all_mock_items
        
        # Distribute tasks across days
        current_date = today
        day_tasks = []
        current_hours = 0.0
        
        for task in all_tasks:
            task_exam = datetime.strptime(task["exam_date"], "%Y-%m-%d").date()
            
            if current_hours + task["duration_hours"] > request.hours_per_day and day_tasks:
                # Save current day
                schedule.append(DayPlan(
                    date=current_date.strftime("%Y-%m-%d"),
                    day_label=f"Day {len(schedule)+1} - {current_date.strftime('%A, %b %d')}",
                    tasks=[TaskItem(**t) for t in day_tasks],
                    total_hours=round(current_hours, 1)
                ))
                current_date += timedelta(days=1)
                day_tasks = []
                current_hours = 0.0
            
            day_tasks.append(task)
            current_hours += task["duration_hours"]
        
        # Save last day
        if day_tasks:
            schedule.append(DayPlan(
                date=current_date.strftime("%Y-%m-%d"),
                day_label=f"Day {len(schedule)+1} - {current_date.strftime('%A, %b %d')}",
                tasks=[TaskItem(**t) for t in day_tasks],
                total_hours=round(current_hours, 1)
            ))
        
        # Add buffer days (every 7th day)
        final_schedule = []
        for i, day in enumerate(schedule):
            final_schedule.append(day)
            if (i + 1) % 7 == 0:
                buffer_date = datetime.strptime(day.date, "%Y-%m-%d").date() + timedelta(days=1)
                final_schedule.append(DayPlan(
                    date=buffer_date.strftime("%Y-%m-%d"),
                    day_label=f"Buffer Day - {buffer_date.strftime('%A, %b %d')}",
                    tasks=[TaskItem(subject="All", topic="Review & Rest / Catch-up", type="buffer", duration_hours=2.0)],
                    total_hours=2.0
                ))
        
        return ScheduleResponse(
            schedule=final_schedule,
            total_days=len(final_schedule),
            message=f"Generated {len(final_schedule)}-day study plan for {len(request.subjects)} subject(s)."
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Schedule generation failed: {str(e)}")
