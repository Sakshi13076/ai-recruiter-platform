import re
from typing import Dict, List, Any

# Comprehensive skill list covering UI/UX Design, Frontend, Backend, Databases, Cloud/DevOps, and Data/AI
KNOWN_SKILLS = [
    # Languages
    "JavaScript", "TypeScript", "Python", "Java", "C++", "C#", "C", "Go", "Rust", "PHP", "Ruby",
    "Swift", "Kotlin", "Dart", "R",
    # Frontend & UI/UX Design
    "HTML", "HTML5", "CSS", "CSS3", "React", "React.js", "React Native", "Next.js", "Vue.js",
    "Angular", "Svelte", "Tailwind CSS", "Bootstrap", "Sass", "SCSS", "Material UI", "Chakra UI",
    "Redux", "jQuery", "Webflow", "Framer",
    "Figma", "Adobe XD", "Sketch", "Adobe Photoshop", "Adobe Illustrator", "InVision", "Zeplin", "Canva",
    "UI Design", "UX Design", "UI/UX Design", "User Interface Design", "User Experience Design",
    "Wireframing", "Prototyping", "Design Systems", "Typography", "Color Theory", "Visual Design",
    "Responsive Design", "User Research", "Usability Testing", "Interaction Design", "Accessibility",
    # Backend & APIs
    "Node.js", "Express.js", "FastAPI", "Django", "Flask", "Spring Boot", "ASP.NET",
    "GraphQL", "REST API", "Microservices",
    # Databases & ORMs
    "SQL", "PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Firebase", "Supabase",
    "SQLAlchemy", "Prisma", "Mongoose", "DynamoDB",
    # Cloud, DevOps & Tools
    "Docker", "Kubernetes", "AWS", "Azure", "GCP", "Git", "GitHub", "GitLab", "CI/CD",
    "Linux", "Vercel", "Render", "Netlify", "Jira", "Postman", "Webpack", "Vite",
    # Data & AI/ML
    "Machine Learning", "Deep Learning", "PyTorch", "TensorFlow", "Scikit-learn", "XGBoost",
    "Pandas", "NumPy", "Apache Spark", "ETL", "Data Warehousing", "Streamlit",
    "Natural Language Processing", "Computer Vision",
]

SECTION_HEADERS = {
    "summary": r"(?:professional\s+summary|career\s+summary|summary|objective|profile|about\s+me)",
    "education": r"(?:education(?:\s+&\s+credentials)?|academic\s+background|academics|qualifications)",
    "skills": r"(?:technical\s+skills|core\s+competencies|key\s+skills|skills\s+&\s+tools|skills)",
    "experience": r"(?:work\s+experience|professional\s+experience|employment\s+history|internships?|experience)",
    "projects": r"(?:key\s+projects|academic\s+projects|personal\s+projects|selected\s+projects|projects)",
    "certifications": r"(?:certifications?|licenses?|courses?|awards?|coding\s+profiles|additional\s+information|achievements)",
}


def skill_present_in_text(skill: str, text_lower: str) -> bool:
    """Boundary-aware match that avoids false positives like 'c' in 'react' or 'java' in 'javascript'."""
    if not skill or not text_lower:
        return False
    s = skill.lower().strip()
    pattern = r'(?<![a-zA-Z0-9\+\#])' + re.escape(s) + r'(?![a-zA-Z0-9\+\#])'
    return bool(re.search(pattern, text_lower))


def extract_resume_sections(text: str) -> Dict[str, str]:
    """Split resume text into logical sections based on common section headings."""
    if not text:
        return {}

    lines = [line.strip() for line in text.replace('\r\n', '\n').split('\n')]
    sections: Dict[str, List[str]] = {"header": []}
    current_section = "header"

    header_regexes = {
        sec: re.compile(r'^[\-\*\s]*' + pat + r'[\s:\-]*$', re.IGNORECASE)
        for sec, pat in SECTION_HEADERS.items()
    }

    for line in lines:
        if not line:
            continue
        matched_sec = None
        # Also allow uppercase headings without exact line isolation only if short (< 40 chars)
        if len(line) <= 45:
            for sec, regex in header_regexes.items():
                if regex.match(line):
                    matched_sec = sec
                    break
        if matched_sec:
            current_section = matched_sec
            sections.setdefault(current_section, [])
        else:
            sections.setdefault(current_section, []).append(line)

    return {k: "\n".join(v).strip() for k, v in sections.items() if v}


def extract_skills_from_text(text: str) -> List[str]:
    """Extract skills from full resume text using taxonomy + explicit Skills section parsing."""
    if not text:
        return []

    text_lower = text.lower()
    found: List[str] = []
    seen_lower = set()

    for skill in KNOWN_SKILLS:
        if skill_present_in_text(skill, text_lower):
            key = skill.lower()
            if key not in seen_lower:
                seen_lower.add(key)
                found.append(skill)

    # Also parse explicit SKILLS section lines for any custom/domain skills not in KNOWN_SKILLS
    sections = extract_resume_sections(text)
    skills_block = sections.get("skills", "")
    if skills_block:
        # Remove category prefixes like "Languages:", "Web Development:", "Design Tools:"
        cleaned = re.sub(
            r'\b(languages|web\s*development|frontend|backend|databases|tools\s*&\s*platforms|tools|platforms|frameworks|cloud|design\s*tools|design|other\s*skills)\s*:\s*',
            ', ',
            skills_block,
            flags=re.IGNORECASE,
        )
        for part in re.split(r'[,;\n|•]+', cleaned):
            item = part.strip(" .:-•\t")
            if item and 1 <= len(item) <= 45 and not re.match(r'^\d+$', item):
                # Avoid full sentences in skills section
                if len(item.split()) <= 4:
                    key = item.lower()
                    if key not in seen_lower:
                        seen_lower.add(key)
                        found.append(item)

    return found


def extract_education_from_text(text: str) -> List[Dict[str, str]]:
    """Extract education records from resume text."""
    if not text:
        return []
    sections = extract_resume_sections(text)
    edu_text = sections.get("education", "")
    if not edu_text:
        return []

    degree_pattern = re.compile(
        r'\b(Ph\.?D\.?|Doctorate|M\.?Tech|M\.?E\.?|M\.?S\.?|M\.?Des|MBA|MCA|Master(?:\'s)?|B\.?Tech|B\.?E\.?|B\.?S\.?|B\.?Sc|B\.?Des|B\.?F\.?A\.?|BCA|Bachelor(?:\'s)?|Diploma|Associate(?:\'s)?)\b',
        re.IGNORECASE,
    )

    entries: List[Dict[str, str]] = []
    lines = [l.strip() for l in edu_text.split('\n') if l.strip()]
    school_candidate = ""
    for line in lines:
        if degree_pattern.search(line):
            entries.append({
                "school": school_candidate,
                "degree": line,
                "fieldOfStudy": line,
            })
            school_candidate = ""
        elif any(k in line.lower() for k in ["university", "institute", "college", "school", "academy"]):
            school_candidate = line

    if not entries and lines:
        entries.append({
            "school": lines[0],
            "degree": " ".join(lines[:2]),
            "fieldOfStudy": " ".join(lines[:2]),
        })
    return entries


def extract_experience_from_text(text: str) -> List[Dict[str, Any]]:
    """Extract experience entries and durations from resume EXPERIENCE section."""
    if not text:
        return []
    sections = extract_resume_sections(text)
    exp_text = sections.get("experience", "")
    if not exp_text:
        return []

    lines = [l.strip() for l in exp_text.split('\n') if l.strip()]
    if not lines:
        return []

    entries: List[Dict[str, Any]] = []
    current: Dict[str, Any] = {}
    role_or_date_pat = re.compile(
        r'(?:\||—|–|\b(?:intern|engineer|developer|designer|architect|manager|analyst|lead|consultant|specialist|associate)\b|\b(?:19|20)\d{2}\b|\bduration\b|\bmonths?\b|\byears?\b)',
        re.IGNORECASE,
    )

    for line in lines:
        # Heuristic: short line with role/pipe/date starts a new experience entry
        is_header = len(line) <= 120 and role_or_date_pat.search(line) and not line.endswith('.')
        if is_header:
            if current:
                entries.append(current)
            current = {
                "title": line,
                "company": "",
                "startDate": "",
                "endDate": "",
                "description": "",
            }
            # Extract duration hint if present
            dur_match = re.search(r'(\d+(?:\.\d+)?)\s*(months?|years?|yrs?)', line, re.IGNORECASE)
            if dur_match:
                current["durationText"] = dur_match.group(0)
            range_match = re.search(r'((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+)?(20\d{2}|19\d{2})\s*[-–—to]+\s*((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+)?(20\d{2}|19\d{2}|present|current)', line, re.IGNORECASE)
            if range_match:
                current["startDate"] = (range_match.group(1) or "") + range_match.group(2)
                current["endDate"] = (range_match.group(3) or "") + range_match.group(4)
        else:
            if not current:
                current = {"title": line[:80], "company": "", "startDate": "", "endDate": "", "description": line}
            else:
                current["description"] = (current.get("description", "") + " " + line).strip()

    if current:
        entries.append(current)
    return entries


def extract_projects_from_text(text: str) -> List[Dict[str, Any]]:
    """Extract projects from resume PROJECTS section."""
    if not text:
        return []
    sections = extract_resume_sections(text)
    proj_text = sections.get("projects", "")
    if not proj_text:
        return []

    lines = [l.strip() for l in proj_text.split('\n') if l.strip()]
    if not lines:
        return []

    projects: List[Dict[str, Any]] = []
    current: Dict[str, Any] = {}

    action_verbs = (
        "built", "developed", "designed", "implemented", "created", "integrated",
        "generated", "stored", "visualized", "led", "architected", "deployed",
        "engineered", "improved", "reduced", "automated", "analyzed", "conducted",
        "crafted", "collaborated", "managed", "optimized", "tested", "researched",
    )

    for line in lines:
        if re.match(r'^(live demo|github|demo|link)(\s*\|\s*(live demo|github|demo|link))*$', line, re.IGNORECASE):
            continue

        lower = line.lower()
        starts_with_action = any(lower.startswith(v + " ") for v in action_verbs)
        is_bullet = line.startswith(("•", "-", "*"))
        looks_like_sentence = line.endswith(".") and len(line.split()) > 8
        # Check if line is mostly a comma-separated tech stack (3+ commas or known skills)
        is_tech_line = (line.count(",") >= 2) and len(line.split()) <= 25 and not looks_like_sentence

        if not is_bullet and not starts_with_action and not looks_like_sentence and not is_tech_line and len(line) <= 85:
            # Likely a new project title
            if current and (current.get("title") or current.get("description")):
                projects.append(current)
            current = {
                "title": line,
                "description": "",
                "technologies": extract_skills_from_text(line),
            }
        else:
            if not current:
                current = {"title": "Project", "description": "", "technologies": []}
            if is_tech_line and not current.get("technologies"):
                techs = [t.strip() for t in re.split(r'[,;|]+', line) if t.strip()]
                current["technologies"] = techs
            current["description"] = (current.get("description", "") + " " + line.lstrip("•-* ")).strip()
            # Also extract any skills mentioned in the description
            for sk in extract_skills_from_text(line):
                if sk not in current["technologies"]:
                    current["technologies"].append(sk)

    if current and (current.get("title") or current.get("description")):
        projects.append(current)
    return projects


def parse_resume_text(text: str) -> Dict[str, Any]:
    """Parses raw text from resume to extract skills, contact info, experience, education, and projects."""
    if not text or not text.strip():
        return {
            "extracted_skills": [],
            "extracted_experience": [],
            "extracted_education": [],
            "extracted_projects": [],
            "email": None,
            "phone": None,
            "summary": "",
        }

    extracted_skills = extract_skills_from_text(text)
    extracted_experience = extract_experience_from_text(text)
    extracted_education = extract_education_from_text(text)
    extracted_projects = extract_projects_from_text(text)

    sections = extract_resume_sections(text)
    summary = sections.get("summary") or text[:350].strip()

    emails = re.findall(r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}', text)
    phones = re.findall(r'(?:\+?\d{1,3}[\s-]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}', text)

    return {
        "extracted_skills": extracted_skills,
        "extracted_experience": extracted_experience,
        "extracted_education": extracted_education,
        "extracted_projects": extracted_projects,
        "email": emails[0] if emails else None,
        "phone": phones[0] if phones else None,
        "summary": summary[:500] if summary else "",
    }
