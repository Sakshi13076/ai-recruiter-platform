from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from app.services.matcher import calculate_match

router = APIRouter(prefix="/match-job", tags=["Match Engine"])

class MatchRequest(BaseModel):
    candidate_id: Optional[str] = ""
    job_id: Optional[str] = ""
    candidate_skills: List[str] = []
    required_skills: List[str] = []
    candidate_experience_years: Optional[float] = 0.0
    required_experience_years: Optional[float] = 0.0
    resume_text: Optional[str] = ""
    candidate_education: List[Dict[str, Any]] = []
    job_education_req: Optional[str] = ""
    candidate_projects: List[Dict[str, Any]] = []
    candidate_experience_list: List[Dict[str, Any]] = []
    candidate_summary: Optional[str] = ""
    job_title: Optional[str] = ""
    job_description: Optional[str] = ""

@router.post("")
def match_candidate_to_job(payload: MatchRequest):
    try:
        result = calculate_match(
            candidate_skills=payload.candidate_skills,
            required_skills=payload.required_skills,
            candidate_experience_years=payload.candidate_experience_years or 0.0,
            required_experience_years=payload.required_experience_years or 0.0,
            resume_text=payload.resume_text or "",
            candidate_education=payload.candidate_education or [],
            job_education_req=payload.job_education_req or "",
            candidate_projects=payload.candidate_projects or [],
            candidate_experience_list=payload.candidate_experience_list or [],
            candidate_summary=payload.candidate_summary or "",
            job_title=payload.job_title or "",
            job_description=payload.job_description or "",
            candidate_id=payload.candidate_id or "",
            job_id=payload.job_id or ""
        )
        return {"status": "success", "data": result}
    except Exception as e:
        print(f"[Matching Engine Error] {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

