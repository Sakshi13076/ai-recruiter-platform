import re
from typing import List, Dict, Any

def normalize_skill(skill: str) -> str:
    """Normalize skill string for accurate comparison."""
    skill = skill.lower().strip()
    skill = re.sub(r'[\.\-\_]', '', skill)
    # Common skill aliases
    aliases = {
        'js': 'javascript',
        'ts': 'typescript',
        'py': 'python',
        'reactjs': 'react',
        'react.js': 'react',
        'nodejs': 'node',
        'node.js': 'node',
        'expressjs': 'express',
        'express.js': 'express',
        'mongodb': 'mongo',
        'fastapi': 'fastapi',
        'postgres': 'postgresql',
        'aws': 'amazon web services',
    }
    return aliases.get(skill, skill)

def calculate_match(candidate_skills: List[str], required_skills: List[str], candidate_experience_years: float = 0.0, required_experience_years: float = 0.0, resume_text: str = "") -> Dict[str, Any]:
    """
    Computes a weighted AI candidate-job compatibility score.
    Returns score percentage (0-100), matched skills, missing skills, and recommendation.
    """
    if not required_skills:
        return {
            "score": 85,
            "matched_skills": candidate_skills,
            "missing_skills": [],
            "skill_match_percentage": 100.0,
            "experience_match": True,
            "summary": "Job has no strict required skills listed. Candidate matches default criteria."
        }

    # Normalize skill sets
    norm_candidate = {normalize_skill(s): s for s in candidate_skills if s.strip()}
    norm_required = {normalize_skill(s): s for s in required_skills if s.strip()}

    # Also search resume text for required skills if available
    if resume_text:
        text_lower = resume_text.lower()
        for req_norm, orig_req in norm_required.items():
            if req_norm not in norm_candidate and (req_norm in text_lower or orig_req.lower() in text_lower):
                norm_candidate[req_norm] = orig_req

    matched_keys = set(norm_candidate.keys()).intersection(set(norm_required.keys()))
    missing_keys = set(norm_required.keys()) - set(norm_candidate.keys())

    matched_skills = [norm_required[k] for k in matched_keys]
    missing_skills = [norm_required[k] for k in missing_keys]

    skill_ratio = len(matched_keys) / len(norm_required.keys()) if norm_required else 1.0
    skill_score = skill_ratio * 70.0  # 70% weight for skills match

    # Experience match calculation (30% weight)
    if required_experience_years > 0:
        exp_ratio = min(candidate_experience_years / required_experience_years, 1.25)
        exp_score = min(exp_ratio * 30.0, 30.0)
    else:
        exp_score = 30.0

    total_score = round(skill_score + exp_score, 1)

    # Cap score between 0 and 100
    total_score = max(5.0, min(total_score, 100.0))

    # Generate recommendation summary
    if total_score >= 80:
        recommendation = "Strong Match: Highly recommended for interview screening."
    elif total_score >= 60:
        recommendation = "Good Match: Possesses core required skills with minor gaps."
    elif total_score >= 40:
        recommendation = "Moderate Match: Partial skill alignment; requires further review."
    else:
        recommendation = "Low Match: Missing several key required qualifications."

    return {
        "score": total_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "skill_match_percentage": round(skill_ratio * 100, 1),
        "experience_match": candidate_experience_years >= required_experience_years if required_experience_years > 0 else True,
        "summary": recommendation
    }
