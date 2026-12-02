import re
import math
from datetime import datetime
from collections import Counter
from typing import List, Dict, Any, Set
from app.services.parser import (
    extract_skills_from_text,
    extract_education_from_text,
    extract_experience_from_text,
    extract_projects_from_text,
    skill_present_in_text,
)

STOPWORDS = {
    'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
    'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
    'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'can', 'may', 'might',
    'that', 'this', 'these', 'those', 'it', 'its', 'they', 'their', 'them', 'we', 'our',
    'you', 'your', 'i', 'my', 'me', 'who', 'which', 'what', 'when', 'where', 'how', 'such',
    'using', 'used', 'use', 'work', 'working', 'experience', 'strong', 'knowledge', 'skills',
    'ability', 'looking', 'role', 'candidate', 'team', 'ideal', 'build', 'building', 'develop',
    'developing', 'create', 'creating', 'also', 'well', 'into', 'across', 'including', 'etc',
}

SYNONYM_MAP = {
    # Languages
    'js': 'javascript',
    'javascript': 'javascript',
    'ecmascript': 'javascript',
    'es6': 'javascript',
    'ts': 'typescript',
    'typescript': 'typescript',
    'py': 'python',
    'python': 'python',
    'python3': 'python',
    'c++': 'c++',
    'cpp': 'c++',
    'c#': 'c#',
    'csharp': 'c#',
    'golang': 'go',
    'go': 'go',
    # Frontend & UI/UX
    'html': 'html',
    'html5': 'html',
    'css': 'css',
    'css3': 'css',
    'react': 'react',
    'reactjs': 'react',
    'react.js': 'react',
    'react js': 'react',
    'react native': 'react native',
    'next': 'next.js',
    'nextjs': 'next.js',
    'next.js': 'next.js',
    'next js': 'next.js',
    'vue': 'vue.js',
    'vuejs': 'vue.js',
    'vue.js': 'vue.js',
    'vue js': 'vue.js',
    'angular': 'angular',
    'angularjs': 'angular',
    'angular.js': 'angular',
    'tailwind': 'tailwind css',
    'tailwindcss': 'tailwind css',
    'tailwind css': 'tailwind css',
    'scss': 'sass',
    'sass': 'sass',
    'mui': 'material ui',
    'material ui': 'material ui',
    'figma': 'figma',
    'xd': 'adobe xd',
    'adobe xd': 'adobe xd',
    'sketch': 'sketch',
    'photoshop': 'adobe photoshop',
    'adobe photoshop': 'adobe photoshop',
    'illustrator': 'adobe illustrator',
    'adobe illustrator': 'adobe illustrator',
    'ui design': 'ui design',
    'ui designs': 'ui design',
    'ui/ux': 'ui design',
    'ui ux': 'ui design',
    'ui/ux design': 'ui design',
    'ui ux design': 'ui design',
    'user interface': 'ui design',
    'user interface design': 'ui design',
    'visual design': 'ui design',
    'ux design': 'ux design',
    'user experience': 'ux design',
    'user experience design': 'ux design',
    'wireframe': 'wireframing',
    'wireframes': 'wireframing',
    'wireframing': 'wireframing',
    'prototype': 'prototyping',
    'prototypes': 'prototyping',
    'prototyping': 'prototyping',
    'design system': 'design systems',
    'design systems': 'design systems',
    'responsive design': 'responsive design',
    'responsive web design': 'responsive design',
    'responsive layouts': 'responsive design',
    'user research': 'user research',
    'usability testing': 'user research',
    'typography': 'typography',
    'color theory': 'color theory',
    # Backend & Databases
    'node': 'node.js',
    'nodejs': 'node.js',
    'node.js': 'node.js',
    'node js': 'node.js',
    'express': 'express.js',
    'expressjs': 'express.js',
    'express.js': 'express.js',
    'express js': 'express.js',
    'fastapi': 'fastapi',
    'postgres': 'postgresql',
    'postgresql': 'postgresql',
    'psql': 'postgresql',
    'mongo': 'mongodb',
    'mongodb': 'mongodb',
    'sql': 'sql',
    'mysql': 'mysql',
    'sqlite': 'sqlite',
    'nosql': 'nosql',
    'rest': 'rest api',
    'rest api': 'rest api',
    'rest apis': 'rest api',
    'restful api': 'rest api',
    'restful apis': 'rest api',
    'restful api development': 'rest api',
    'rest api development': 'rest api',
    'restful backend apis': 'rest api',
    'restful backend api': 'rest api',
    # Cloud, DevOps & Version Control
    'git': 'git',
    'github': 'github',
    'gitlab': 'gitlab',
    'aws': 'aws',
    'amazon web services': 'aws',
    'gcp': 'gcp',
    'google cloud': 'gcp',
    'google cloud platform': 'gcp',
    'k8s': 'kubernetes',
    'kubernetes': 'kubernetes',
    'docker': 'docker',
    'containerization': 'docker',
    'ci/cd': 'ci/cd',
    'cicd': 'ci/cd',
    'ci cd': 'ci/cd',
    # AI / ML & Data
    'ml': 'machine learning',
    'machine learning': 'machine learning',
    'ai': 'artificial intelligence',
    'artificial intelligence': 'artificial intelligence',
    'nlp': 'natural language processing',
    'natural language processing': 'natural language processing',
    'cv': 'computer vision',
    'computer vision': 'computer vision',
    'tf': 'tensorflow',
    'tensorflow': 'tensorflow',
    'pytorch': 'pytorch',
    'sklearn': 'scikit-learn',
    'scikit-learn': 'scikit-learn',
    'scikit learn': 'scikit-learn',
}

# Build reverse lookup: canonical -> set of all alias surface forms
CANONICAL_TO_ALIASES: Dict[str, Set[str]] = {}
for _alias, _canon in SYNONYM_MAP.items():
    CANONICAL_TO_ALIASES.setdefault(_canon, set()).add(_alias)
    CANONICAL_TO_ALIASES[_canon].add(_canon)


def normalize_skill(skill: str) -> str:
    """Normalize skill string for accurate comparison (case, whitespace, punctuation, aliases)."""
    if not skill:
        return ""
    raw = str(skill).lower().strip()
    if raw in SYNONYM_MAP:
        return SYNONYM_MAP[raw]

    # Preserve C++ / C# / CI/CD / UI/UX before punctuation normalization
    clean = re.sub(r'[\.\-_]+', ' ', raw)
    clean = re.sub(r'\s+', ' ', clean).strip()

    if clean in SYNONYM_MAP:
        return SYNONYM_MAP[clean]

    # Handle slash-separated forms like ui/ux
    slash_norm = re.sub(r'\s*/\s*', '/', raw)
    if slash_norm in SYNONYM_MAP:
        return SYNONYM_MAP[slash_norm]

    no_space = re.sub(r'\s+', '', clean)
    if no_space in SYNONYM_MAP:
        return SYNONYM_MAP[no_space]

    return clean


def decompose_skills(raw_skills: List[str]) -> List[str]:
    """Split comma/semicolon-separated strings and strip embedded category headers."""
    if not raw_skills:
        return []
    category_pat = re.compile(
        r'\b(languages|databases|tools\s*&\s*platforms|tools|platforms|web\s*development|frontend|backend|frameworks|cloud|design\s*tools|design|technical\s*skills|other\s*skills)\s*:\s*',
        flags=re.IGNORECASE,
    )
    decomposed: List[str] = []
    for raw in raw_skills:
        if not raw or not str(raw).strip():
            continue
        cleaned = category_pat.sub(',', str(raw))
        cleaned = cleaned.replace(':', ',')
        for part in re.split(r'[,;\n|•]+', cleaned):
            item = part.strip(" .:-•\t")
            if item:
                decomposed.append(item)
    return decomposed


def extract_tokens_and_ngrams(text: str) -> List[str]:
    """Extract normalized unigrams and bigrams (excluding stopwords) for cosine similarity."""
    if not text:
        return []
    words = re.findall(r'[a-zA-Z0-9\+\#\.]+', text.lower())
    filtered = [w.strip('.') for w in words if w.strip('.') and w.strip('.') not in STOPWORDS and len(w.strip('.')) > 1]
    tokens: List[str] = []
    for w in filtered:
        tokens.append(normalize_skill(w))
    for i in range(len(filtered) - 1):
        bigram = f"{filtered[i]} {filtered[i + 1]}"
        tokens.append(normalize_skill(bigram))
    return tokens


def generate_text_embedding(text: str) -> Dict[str, float]:
    """Generate L2-normalized term-frequency vector."""
    tokens = extract_tokens_and_ngrams(text)
    if not tokens:
        return {}
    counts = Counter(tokens)
    norm = math.sqrt(sum(v ** 2 for v in counts.values()))
    if norm == 0:
        return {}
    return {k: v / norm for k, v in counts.items()}


def calculate_cosine_similarity(vec1: Dict[str, float], vec2: Dict[str, float]) -> float:
    """Compute cosine similarity between two unit vectors."""
    if not vec1 or not vec2:
        return 0.0
    common_keys = set(vec1.keys()) & set(vec2.keys())
    if not common_keys:
        return 0.0
    similarity = sum(vec1[k] * vec2[k] for k in common_keys)
    return max(0.0, min(1.0, similarity))


def calculate_skills_match(
    candidate_skills: List[str],
    required_skills: List[str],
    resume_text: str = "",
    projects: List[Dict[str, Any]] = [],
    job_title: str = "",
    job_description: str = "",
) -> Dict[str, Any]:
    """Compute 40% Skills Match Score with strict set-based intersection & difference."""
    expanded_required = decompose_skills(required_skills)
    if not expanded_required and (job_description or job_title):
        expanded_required = extract_skills_from_text(f"{job_title}\n{job_description}")

    # Deduplicate required skills while preserving original order/label
    norm_req_map: Dict[str, str] = {}
    ordered_req_norms: List[str] = []
    for s in expanded_required:
        norm_k = normalize_skill(s)
        if norm_k and norm_k not in norm_req_map:
            norm_req_map[norm_k] = s
            ordered_req_norms.append(norm_k)

    # Collect candidate skills from explicit profile list, parsed projects, and resume text
    norm_cand_set: Set[str] = set()
    for s in decompose_skills(candidate_skills):
        nk = normalize_skill(s)
        if nk:
            norm_cand_set.add(nk)

    all_projects = list(projects or [])
    if not all_projects and resume_text:
        all_projects = extract_projects_from_text(resume_text)

    for proj in all_projects:
        for t in decompose_skills(proj.get('technologies', [])):
            nk = normalize_skill(t)
            if nk:
                norm_cand_set.add(nk)
        for extracted in extract_skills_from_text(f"{proj.get('title', '')} {proj.get('description', '')}"):
            norm_cand_set.add(normalize_skill(extracted))

    if resume_text:
        for extracted in extract_skills_from_text(resume_text):
            norm_cand_set.add(normalize_skill(extracted))

        # Check required skills and their aliases directly against resume text with boundary-safe matching
        text_lower = resume_text.lower()
        for req_norm, orig_req in norm_req_map.items():
            if req_norm in norm_cand_set:
                continue
            variants = set(CANONICAL_TO_ALIASES.get(req_norm, set()))
            variants.add(req_norm)
            variants.add(orig_req.lower().strip())
            if any(skill_present_in_text(v, text_lower) for v in variants if v):
                norm_cand_set.add(req_norm)

    if not ordered_req_norms:
        cand_display = decompose_skills(candidate_skills) or extract_skills_from_text(resume_text)
        return {
            "score": 100.0 if cand_display else 0.0,
            "matched_skills": cand_display,
            "missing_skills": [],
            "total_candidate_skills": len(norm_cand_set),
        }

    matched_norm = [k for k in ordered_req_norms if k in norm_cand_set]
    missing_norm = [k for k in ordered_req_norms if k not in norm_cand_set]

    matched_skills = [norm_req_map[k] for k in matched_norm]
    missing_skills = [norm_req_map[k] for k in missing_norm]

    score = (len(matched_norm) / len(ordered_req_norms)) * 100.0
    return {
        "score": round(score, 1),
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "total_candidate_skills": len(norm_cand_set),
    }


def _parse_single_exp_years(exp: Dict[str, Any]) -> float:
    """Estimate duration in years from an experience record."""
    text_blob = " ".join([
        str(exp.get("durationText", "")),
        str(exp.get("startDate", "")),
        str(exp.get("endDate", "")),
        str(exp.get("title", "")),
        str(exp.get("description", "")),
    ])

    # Explicit months/years mention e.g. "Duration: 1 Month", "2.5 years"
    dur_match = re.search(r'(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)', text_blob, re.IGNORECASE)
    if dur_match:
        val = float(dur_match.group(1))
        unit = dur_match.group(2).lower()
        return val / 12.0 if unit.startswith('mo') else val

    # Parse start/end years
    now = datetime.now()
    start_str = str(exp.get("startDate", "")).strip()
    end_str = str(exp.get("endDate", "")).strip()
    is_current = bool(exp.get("current")) or end_str.lower() in ("present", "current", "now", "ongoing")

    start_year_m = re.search(r'(19|20)\d{2}', start_str)
    end_year_m = re.search(r'(19|20)\d{2}', end_str)

    if start_year_m:
        sy = int(start_year_m.group(0))
        ey = now.year if is_current else (int(end_year_m.group(0)) if end_year_m else sy)
        diff = max(0.25, float(ey - sy))
        return min(30.0, diff)

    # Fallback by role seniority if no dates provided
    title_lower = str(exp.get("title", "")).lower()
    if "intern" in title_lower:
        return 0.25
    return 1.0


def calculate_experience_match(
    candidate_exp_years: float,
    required_exp_years: float,
    experience_list: List[Dict[str, Any]] = [],
    projects: List[Dict[str, Any]] = [],
    resume_text: str = "",
    job_title: str = "",
    job_description: str = "",
    required_skills: List[str] = [],
) -> Dict[str, Any]:
    """Compute 20% Experience Match Score based on relevant experience duration vs job requirement."""
    parsed_exp_list = list(experience_list or [])
    if not parsed_exp_list and resume_text:
        parsed_exp_list = extract_experience_from_text(resume_text)

    computed_years = sum(_parse_single_exp_years(e) for e in parsed_exp_list) if parsed_exp_list else 0.0
    raw_years = max(computed_years, float(candidate_exp_years or 0.0))

    # Also check explicit "X+ years of experience" in resume summary/text if still 0
    if raw_years == 0.0 and resume_text:
        yr_m = re.search(r'(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience', resume_text, re.IGNORECASE)
        if yr_m:
            raw_years = float(yr_m.group(1))

    # Compute relevance of experience to the target job
    job_target = f"{job_title} {job_description} {' '.join(decompose_skills(required_skills))}"
    exp_text = " ".join([
        f"{e.get('title', '')} {e.get('company', '')} {e.get('description', '')}"
        for e in parsed_exp_list
    ]).strip()

    if exp_text:
        exp_sim = calculate_cosine_similarity(generate_text_embedding(exp_text), generate_text_embedding(job_target))
        relevance_factor = 0.45 + min(0.55, exp_sim * 1.4)
    else:
        exp_sim = 0.0
        relevance_factor = 0.0

    relevant_years = raw_years * relevance_factor if exp_text else raw_years * 0.7

    all_projects = list(projects or [])
    if not all_projects and resume_text:
        all_projects = extract_projects_from_text(resume_text)

    if required_exp_years <= 0:
        # Entry-level job (0 yrs req): reward relevant experience & projects, avoid flat 100% for empty profiles
        if raw_years > 0:
            score = min(100.0, 75.0 + min(25.0, relevant_years * 15.0 + relevance_factor * 10.0))
        elif all_projects:
            proj_text = " ".join([f"{p.get('title','')} {p.get('description','')}" for p in all_projects])
            psim = calculate_cosine_similarity(generate_text_embedding(proj_text), generate_text_embedding(job_target))
            score = min(85.0, 50.0 + len(all_projects) * 5.0 + psim * 30.0)
        elif resume_text.strip():
            score = 40.0
        else:
            score = 0.0
        return {"score": round(score, 1), "years": round(raw_years, 2), "relevant_years": round(relevant_years, 2)}

    # Job requires > 0 years
    if raw_years > 0:
        ratio = min(1.0, relevant_years / required_exp_years)
        score = min(100.0, max(5.0, ratio * 90.0 + relevance_factor * 10.0))
    elif all_projects:
        # Candidate has 0 work experience, give partial credit only proportional to relevant project work
        proj_text = " ".join([f"{p.get('title','')} {p.get('description','')}" for p in all_projects])
        psim = calculate_cosine_similarity(generate_text_embedding(proj_text), generate_text_embedding(job_target))
        score = min(25.0, max(5.0, len(all_projects) * 4.0 + psim * 20.0))
    else:
        score = 0.0

    return {"score": round(score, 1), "years": round(raw_years, 2), "relevant_years": round(relevant_years, 2)}


def calculate_education_match(
    candidate_education: List[Dict[str, Any]],
    job_education_req: str = "",
    resume_text: str = "",
    job_title: str = "",
    job_description: str = "",
) -> Dict[str, Any]:
    """Compute 10% Education Match Score comparing candidate degree/field to job domain & requirements."""
    parsed_edu = list(candidate_education or [])
    if not parsed_edu and resume_text:
        parsed_edu = extract_education_from_text(resume_text)

    edu_text = " ".join([
        f"{e.get('degree', '')} {e.get('fieldOfStudy', '')} {e.get('school', '')}"
        for e in parsed_edu
    ]).lower().strip()

    if not edu_text:
        return {"score": 0.0, "summary": "No education details provided"}

    # Degree level score (0..50)
    if any(k in edu_text for k in ['phd', 'ph.d', 'doctorate']):
        level_score = 50.0
    elif any(k in edu_text for k in ['m.tech', 'm.e.', 'm.s.', 'm.des', 'mca', 'mba', 'master', 'm.sc']):
        level_score = 48.0
    elif any(k in edu_text for k in ['b.tech', 'b.e.', 'b.s.', 'b.des', 'b.sc', 'bca', 'bfa', 'bachelor', 'b.a']):
        level_score = 45.0
    elif any(k in edu_text for k in ['diploma', 'associate']):
        level_score = 35.0
    else:
        level_score = 25.0

    job_context = f"{job_title} {job_description} {job_education_req}".lower()
    is_design_role = any(k in job_context for k in ['ui designer', 'ux designer', 'ui/ux', 'product designer', 'graphic designer', 'visual design'])

    design_fields = ['design', 'hci', 'human computer interaction', 'human-computer', 'graphic', 'fine arts', 'visual communication', 'interaction', 'ui/ux', 'b.des', 'm.des', 'bfa']
    tech_fields = ['computer science', 'information technology', 'software engineering', 'computer engineering', 'data science', 'artificial intelligence', 'electronics', 'b.tech', 'b.e.', 'bca', 'mca', 'cs', 'it']
    stem_fields = ['engineering', 'mathematics', 'statistics', 'physics', 'science', 'technology']

    if is_design_role:
        if any(skill_present_in_text(k, edu_text) for k in design_fields):
            field_score = 50.0
        elif any(skill_present_in_text(k, edu_text) for k in tech_fields):
            field_score = 40.0
        elif any(skill_present_in_text(k, edu_text) for k in stem_fields):
            field_score = 30.0
        else:
            field_score = 20.0
    else:
        if any(skill_present_in_text(k, edu_text) for k in tech_fields):
            field_score = 50.0
        elif any(skill_present_in_text(k, edu_text) for k in stem_fields):
            field_score = 38.0
        else:
            field_score = 22.0

    # Check explicit job_education_req override if provided
    if job_education_req:
        req_lower = job_education_req.lower()
        if ('master' in req_lower or 'm.tech' in req_lower) and level_score < 48.0:
            level_score -= 10.0

    total = max(0.0, min(100.0, level_score + field_score))
    return {"score": round(total, 1), "summary": edu_text[:120]}


def calculate_project_relevance(
    candidate_projects: List[Dict[str, Any]],
    job_title: str,
    job_description: str,
    required_skills: List[str],
    resume_text: str = "",
) -> Dict[str, Any]:
    """Compute 15% Project Relevance Score from explicit and resume-extracted projects."""
    all_projects = list(candidate_projects or [])
    if not all_projects and resume_text:
        all_projects = extract_projects_from_text(resume_text)

    if not all_projects:
        return {"score": 0.0, "count": 0}

    proj_text_parts = []
    proj_skill_norms: Set[str] = set()
    for p in all_projects:
        title = p.get('title', '')
        desc = p.get('description', '')
        techs = p.get('technologies', []) or []
        combined = f"{title} {desc} {' '.join(techs)}"
        proj_text_parts.append(combined)
        for t in decompose_skills(techs):
            proj_skill_norms.add(normalize_skill(t))
        for sk in extract_skills_from_text(combined):
            proj_skill_norms.add(normalize_skill(sk))

    proj_text = " ".join(proj_text_parts).strip()
    if not proj_text:
        return {"score": 0.0, "count": 0}

    req_list = decompose_skills(required_skills)
    if not req_list and (job_description or job_title):
        req_list = extract_skills_from_text(f"{job_title} {job_description}")
    req_norms = {normalize_skill(r) for r in req_list if normalize_skill(r)}

    skill_overlap_ratio = (len(req_norms & proj_skill_norms) / len(req_norms)) if req_norms else 0.5

    job_target_text = f"{job_title} {job_description} {' '.join(req_list)}"
    sim = calculate_cosine_similarity(generate_text_embedding(proj_text), generate_text_embedding(job_target_text))

    score = min(100.0, (skill_overlap_ratio * 55.0) + (min(1.0, sim * 2.2) * 45.0))
    return {"score": round(score, 1), "count": len(all_projects)}


def calculate_match(
    candidate_skills: List[str] = [],
    required_skills: List[str] = [],
    candidate_experience_years: float = 0.0,
    required_experience_years: float = 0.0,
    resume_text: str = "",
    candidate_education: List[Dict[str, Any]] = [],
    job_education_req: str = "",
    candidate_projects: List[Dict[str, Any]] = [],
    candidate_experience_list: List[Dict[str, Any]] = [],
    candidate_summary: str = "",
    job_title: str = "",
    job_description: str = "",
    candidate_id: str = "",
    job_id: str = ""
) -> Dict[str, Any]:
    """
    Full 5-Dimension Candidate-Job Matching Engine.
    Formula:
      Final Score = round((Skills * 0.40) + (Experience * 0.20) + (Education * 0.10) + (Projects * 0.15) + (Semantic * 0.15))
    """
    # 1. Skills Match (40%)
    skills_res = calculate_skills_match(
        candidate_skills, required_skills, resume_text, candidate_projects, job_title, job_description
    )
    matched_skills = skills_res["matched_skills"]
    missing_skills = skills_res["missing_skills"]

    # 2. Experience Match (20%)
    exp_res = calculate_experience_match(
        candidate_experience_years,
        required_experience_years,
        candidate_experience_list,
        candidate_projects,
        resume_text,
        job_title,
        job_description,
        required_skills,
    )

    # 3. Education Match (10%)
    edu_res = calculate_education_match(
        candidate_education, job_education_req, resume_text, job_title, job_description
    )

    # 4. Project Relevance Match (15%)
    proj_res = calculate_project_relevance(
        candidate_projects, job_title, job_description, required_skills, resume_text
    )

    # 5. Semantic Similarity (15%)
    cand_full_profile_text = " ".join([
        candidate_summary or "",
        resume_text or "",
        " ".join(decompose_skills(candidate_skills)),
        " ".join([f"{e.get('degree','')} {e.get('fieldOfStudy','')}" for e in (candidate_education or [])]),
        " ".join([f"{x.get('title','')} {x.get('company','')} {x.get('description','')}" for x in (candidate_experience_list or [])]),
        " ".join([f"{p.get('title','')} {p.get('description','')} {' '.join(p.get('technologies', []))}" for p in (candidate_projects or [])]),
    ]).strip()

    job_full_text = f"{job_title} {job_description} {' '.join(decompose_skills(required_skills))} {job_education_req}".strip()

    cand_vec = generate_text_embedding(cand_full_profile_text)
    job_vec = generate_text_embedding(job_full_text)
    cosine_sim = calculate_cosine_similarity(cand_vec, job_vec)
    semantic_raw = min(100.0, cosine_sim * 145.0) if cand_vec and job_vec else 0.0

    # Round category scores to integers first so displayed formula is 100% consistent
    skills_score = round(skills_res["score"])
    exp_score = round(exp_res["score"])
    edu_score = round(edu_res["score"])
    project_score = round(proj_res["score"])
    semantic_score = round(semantic_raw)

    final_score = round(
        (skills_score * 0.40) +
        (exp_score * 0.20) +
        (edu_score * 0.10) +
        (project_score * 0.15) +
        (semantic_score * 0.15)
    )
    final_score = max(0, min(100, final_score))

    # Candidate-specific rationales
    total_req = len(matched_skills) + len(missing_skills)
    reasons = []
    if total_req > 0:
        if matched_skills:
            reasons.append(
                f"Matched {len(matched_skills)} of {total_req} required skills: {', '.join(matched_skills)}"
            )
        else:
            reasons.append(f"0 of {total_req} required skills detected in resume or profile")

    if exp_res["years"] > 0:
        reasons.append(
            f"Detected {exp_res['years']} yr(s) experience ({exp_res['relevant_years']} yr(s) domain-relevant vs {required_experience_years} yr(s) required)"
        )
    elif proj_res["count"] > 0:
        reasons.append(
            f"No formal work experience; evaluated {proj_res['count']} project(s) for hands-on alignment ({project_score}%)"
        )
    else:
        reasons.append("No relevant work experience or projects detected")

    if edu_score > 0:
        reasons.append(f"Education alignment scored {edu_score}% based on candidate qualifications")
    else:
        reasons.append("No formal education details detected in profile or resume")

    if semantic_score > 0:
        reasons.append(f"Resume-to-job semantic similarity: {semantic_score}%")

    recommendations = []
    if missing_skills:
        recommendations.append(f"Missing required skills to develop: {', '.join(missing_skills)}")
    if exp_score < 70 and required_experience_years > 0:
        recommendations.append(
            f"Build additional {job_title or 'role'}-relevant experience (Job requires {required_experience_years} years)"
        )
    if proj_res["count"] == 0:
        recommendations.append(f"Add portfolio projects demonstrating {job_title or 'target role'} skills")
    if not recommendations:
        recommendations.append(f"Strong overall fit for {job_title or 'this position'}")

    return {
        "candidateId": candidate_id,
        "jobId": job_id,
        "matchScore": final_score,
        "semanticScore": semantic_score,
        "skillsScore": skills_score,
        "experienceScore": exp_score,
        "educationScore": edu_score,
        "projectScore": project_score,
        "matchedSkills": matched_skills,
        "missingSkills": missing_skills,
        "matchingReasons": reasons,
        "recommendations": recommendations,
        "summary": f"Match Score: {final_score}% ({len(matched_skills)} matched skills, {len(missing_skills)} missing)",
        "engineVersion": 2,
    }
