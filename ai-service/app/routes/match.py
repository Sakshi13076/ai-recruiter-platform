from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.services.matcher import calculate_match

router = APIRouter(prefix="/match-job", tags=["Match Engine"])

class MatchRequest(BaseModel):
    candidate_skills: List[str] = []
    required_skills: List[str] = []
    candidate_experience_years: Optional[float] = 0.0
    required_experience_years: Optional[float] = 0.0
    resume_text: Optional[str] = ""

@router.post("")
def match_candidate_to_job(payload: MatchRequest):
    try:
        result = calculate_match(
            candidate_skills=payload.candidate_skills,
            required_skills=payload.required_skills,
            candidate_experience_years=payload.candidate_experience_years or 0.0,
            required_experience_years=payload.required_experience_years or 0.0,
            resume_text=payload.resume_text or ""
        )
        return {"status": "success", "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
