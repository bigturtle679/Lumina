# Backlog Recovery Module
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import math

router = APIRouter()

class TaskData(BaseModel):
    id: Optional[int] = None
    topic: str
    subject_name: Optional[str] = "Unknown"
    deadline: str
    status: str
    task_type: Optional[str] = "study"
    exam_date: Optional[str] = None

class BacklogRequest(BaseModel):
    missed_tasks: List[Dict[str, Any]]
    pending_tasks: List[Dict[str, Any]]
    hours_per_day: float = 4.0

class RecoveredDay(BaseModel):
    date: str
    tasks: List[Dict[str, Any]]
    total_hours: float
    is_recovery_day: bool

class BacklogResponse(BaseModel):
    recovered_schedule: List[RecoveredDay]
    missed_count: int
    redistributed_count: int
    message: str
    suggestions: List[str]

@router.post("/backlog-recovery", response_model=BacklogResponse)
async def backlog_recovery(request: BacklogRequest):
    """Detect missed tasks and redistribute remaining workload."""
    try:
        today = datetime.now().date()
        missed = request.missed_tasks
        pending = request.pending_tasks
        hours_per_day = request.hours_per_day

        if not missed and not pending:
            return BacklogResponse(
                recovered_schedule=[],
                missed_count=0,
                redistributed_count=0,
                message="No backlog detected. You're on track!",
                suggestions=["Keep up the great work!", "Maintain your current study pace."]
            )

        # Combine missed + pending into recovery queue
        all_tasks_to_schedule = []
        
        for task in missed:
            all_tasks_to_schedule.append({
                "topic": task.get("topic", "Review Topic"),
                "subject_name": task.get("subject_name", "Unknown"),
                "type": "study",
                "is_recovery": True,
                "priority": 2,  # High priority for missed
                "duration_hours": 1.5,
                "exam_date": task.get("exam_date", "")
            })
        
        for task in pending:
            all_tasks_to_schedule.append({
                "topic": task.get("topic", "Topic"),
                "subject_name": task.get("subject_name", "Unknown"),
                "type": task.get("task_type", "study"),
                "is_recovery": False,
                "priority": 1,
                "duration_hours": 1.0,
                "exam_date": task.get("exam_date", "")
            })
        
        # Sort by exam date proximity, then priority
        all_tasks_to_schedule.sort(key=lambda x: (x.get("exam_date", "9999-12-31"), -x["priority"]))
        
        # Build recovery schedule
        recovered_schedule = []
        current_date = today
        day_tasks = []
        current_hours = 0.0
        max_hours_recovery = min(hours_per_day * 1.25, 10.0)  # Allow 25% extra for recovery
        
        for task in all_tasks_to_schedule:
            if current_hours + task["duration_hours"] > max_hours_recovery and day_tasks:
                recovered_schedule.append(RecoveredDay(
                    date=current_date.strftime("%Y-%m-%d"),
                    tasks=day_tasks,
                    total_hours=round(current_hours, 1),
                    is_recovery_day=any(t.get("is_recovery") for t in day_tasks)
                ))
                current_date += timedelta(days=1)
                day_tasks = []
                current_hours = 0.0
            
            day_tasks.append(task)
            current_hours += task["duration_hours"]
        
        if day_tasks:
            recovered_schedule.append(RecoveredDay(
                date=current_date.strftime("%Y-%m-%d"),
                tasks=day_tasks,
                total_hours=round(current_hours, 1),
                is_recovery_day=any(t.get("is_recovery") for t in day_tasks)
            ))
        
        # Generate smart suggestions
        missed_count = len(missed)
        suggestions = []
        if missed_count > 5:
            suggestions.append("Consider reducing daily topics to avoid future backlogs.")
        if hours_per_day < 3:
            suggestions.append("Try to increase your daily study hours by at least 1 hour.")
        suggestions.append(f"Focus on high-priority missed tasks first. You have {missed_count} to catch up.")
        suggestions.append("Use the buffer days to consolidate recovery progress.")
        if missed_count == 0:
            suggestions.append("No missed tasks! Your pending tasks have been rescheduled.")
        
        return BacklogResponse(
            recovered_schedule=recovered_schedule,
            missed_count=missed_count,
            redistributed_count=len(all_tasks_to_schedule),
            message=f"Recovery plan created: {len(recovered_schedule)} days to clear {len(all_tasks_to_schedule)} tasks.",
            suggestions=suggestions
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Backlog recovery failed: {str(e)}")
