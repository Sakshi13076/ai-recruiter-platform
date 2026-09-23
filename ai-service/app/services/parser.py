import re
from typing import Dict, List, Any

KNOWN_SKILLS = [
    "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "Go", "Rust", "PHP", "Ruby",
    "React", "React Native", "Vue.js", "Angular", "Next.js", "Node.js", "Express", "FastAPI",
    "Django", "Flask", "Spring Boot", "GraphQL", "REST API", "SQL", "PostgreSQL", "MySQL",
    "MongoDB", "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "CI/CD",
    "Tailwind CSS", "HTML", "CSS", "Microservices", "Machine Learning", "PyTorch", "TensorFlow"
]

def parse_resume_text(text: str) -> Dict[str, Any]:
    """Parses raw text from resume to extract skills, contact info, and experience heuristics."""
    extracted_skills = []
    text_lower = text.lower()

    for skill in KNOWN_SKILLS:
        pattern = r'\b' + re.escape(skill.lower()) + r'\b'
        if re.search(pattern, text_lower):
            extracted_skills.append(skill)

    # Simple email pattern extraction
    emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
    phones = re.findall(r'\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)

    return {
        "extracted_skills": extracted_skills,
        "email": emails[0] if emails else None,
        "phone": phones[0] if phones else None,
        "summary": text[:300].strip() if text else "Parsed resume text."
    }
