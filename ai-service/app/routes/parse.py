from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.services.parser import parse_resume_text

router = APIRouter(prefix="/parse-resume", tags=["Resume Parser"])

class ParseRequest(BaseModel):
    text: str

@router.post("")
def parse_resume(payload: ParseRequest):
    try:
        parsed_data = parse_resume_text(payload.text)
        return {"status": "success", "data": parsed_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
