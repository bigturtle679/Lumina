# Preparedness Score Module - Pure Python ML scoring (no numpy/scikit-learn needed)
# Uses a weighted linear model approach — 100% stdlib, works on Python 3.14+
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from typing import List
import math
import random

router = APIRouter()

# ─── Pydantic Models ──────────────────────────────────────────

class PreparednessRequest(BaseModel):
    study_hours: float = Field(ge=0, description="Total study hours logged")
    completion_pct: float = Field(ge=0, le=100, description="Task completion percentage")
    revision_count: int = Field(ge=0, description="Number of completed revision tasks")
    test_scores: float = Field(ge=0, description="Simulated test score (0-100)")

class PreparednessResponse(BaseModel):
    readiness_score: float
    readiness_label: str
    confidence: float
    recommendations: List[str]
    breakdown: dict

# ─── Weights (inspired by linear regression feature importances) ──────────────

WEIGHTS = {
    "study_hours":    0.30,
    "completion_pct": 0.35,
    "revision_count": 0.20,
    "test_scores":    0.15,
}

# ─── Normalisation helpers (pure Python) ─────────────────────

def clamp(value: float, lo: float = 0.0, hi: float = 100.0) -> float:
    return max(lo, min(hi, value))

def normalize_hours(hours: float) -> float:
    """Normalize total study hours to 0–100 (50 h → 100)."""
    return clamp(hours / 50.0 * 100.0)

def normalize_revision(count: int) -> float:
    """Normalize revision count to 0–100 (10 sessions → 100)."""
    return clamp(count / 10.0 * 100.0)

# ─── Core computation ─────────────────────────────────────────

def compute_readiness(req: PreparednessRequest) -> dict:
    norm_hours      = normalize_hours(req.study_hours)
    norm_revision   = normalize_revision(req.revision_count)
    norm_completion = clamp(req.completion_pct)
    norm_tests      = clamp(req.test_scores)

    raw_score = (
        WEIGHTS["study_hours"]    * norm_hours      +
        WEIGHTS["completion_pct"] * norm_completion +
        WEIGHTS["revision_count"] * norm_revision   +
        WEIGHTS["test_scores"]    * norm_tests
    )

    # Small Gaussian-like jitter to simulate model variance (no numpy needed)
    # Using Box-Muller transform for a ~N(0,1) sample
    u1, u2 = max(random.random(), 1e-10), random.random()
    noise = math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2) * 1.5
    final_score = clamp(raw_score + noise)

    return {
        "final_score":   round(final_score, 1),
        "norm_hours":    round(norm_hours, 1),
        "norm_revision": round(norm_revision, 1),
        "norm_completion": round(norm_completion, 1),
        "norm_tests":    round(norm_tests, 1),
    }

# ─── Label & recommendations ─────────────────────────────────

def get_label(score: float) -> str:
    if score >= 85: return "Excellent"
    if score >= 70: return "Good"
    if score >= 55: return "Fair"
    if score >= 40: return "Needs Improvement"
    return "Critical"

def get_recommendations(score: float, req: PreparednessRequest) -> List[str]:
    recs: List[str] = []

    if req.study_hours < 10:
        recs.append("Increase daily study hours — aim for at least 3–4 hours per day.")
    if req.completion_pct < 50:
        recs.append("You've completed less than half your tasks. Focus on clearing pending items.")
    if req.revision_count < 3:
        recs.append("Schedule at least 2–3 revision sessions per subject before the exam.")
    if req.test_scores < 50:
        recs.append("Take more mock tests to build confidence and identify weak areas.")

    if score >= 85:
        recs.append("You are exam-ready! Maintain your pace and revise key concepts.")
    elif score >= 70:
        recs.append("Good progress! Focus on weak topics for a final push.")
    elif score >= 55:
        recs.append("You're on track but have room to improve. Increase revision frequency.")
    else:
        recs.append("Significant preparation gap detected — create an intensive study plan immediately.")

    if not recs:
        recs.append("Keep up the excellent work and stay consistent!")

    return recs

# ─── FastAPI endpoint ─────────────────────────────────────────

@router.post("/preparedness-score", response_model=PreparednessResponse)
async def get_preparedness_score(request: PreparednessRequest):
    """Compute student preparedness using a pure-Python weighted model."""
    try:
        result = compute_readiness(request)
        score  = result["final_score"]
        label  = get_label(score)
        recs   = get_recommendations(score, request)

        # Confidence grows as score rises (simple heuristic)
        confidence = round(clamp(60.0 + score * 0.35, 0, 95), 1)

        return PreparednessResponse(
            readiness_score=score,
            readiness_label=label,
            confidence=confidence,
            recommendations=recs,
            breakdown={
                "study_hours_score": result["norm_hours"],
                "completion_score":  result["norm_completion"],
                "revision_score":    result["norm_revision"],
                "test_score":        result["norm_tests"],
            }
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Preparedness computation failed: {exc}")
