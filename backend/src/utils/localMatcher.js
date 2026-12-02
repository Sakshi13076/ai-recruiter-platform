const { KNOWN_SKILLS, splitSkillList } = require('./resumeParser');

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has',
  'had', 'do', 'does', 'did', 'will', 'would', 'should', 'could', 'can', 'may', 'might',
  'that', 'this', 'these', 'those', 'it', 'its', 'they', 'their', 'them', 'we', 'our',
  'you', 'your', 'i', 'my', 'me', 'who', 'which', 'what', 'when', 'where', 'how', 'such',
  'using', 'used', 'use', 'work', 'working', 'experience', 'strong', 'knowledge', 'skills',
  'ability', 'looking', 'role', 'candidate', 'team', 'ideal', 'build', 'building', 'develop',
  'developing', 'create', 'creating', 'also', 'well', 'into', 'across', 'including', 'etc',
]);

const SYNONYM_MAP = {
  js: 'javascript', javascript: 'javascript', ecmascript: 'javascript', es6: 'javascript',
  ts: 'typescript', typescript: 'typescript',
  py: 'python', python: 'python', python3: 'python',
  'c++': 'c++', cpp: 'c++', 'c#': 'c#', csharp: 'c#', golang: 'go', go: 'go',
  html: 'html', html5: 'html', css: 'css', css3: 'css',
  react: 'react', reactjs: 'react', 'react.js': 'react', 'react js': 'react', 'react native': 'react native',
  next: 'next.js', nextjs: 'next.js', 'next.js': 'next.js', 'next js': 'next.js',
  vue: 'vue.js', vuejs: 'vue.js', 'vue.js': 'vue.js',
  angular: 'angular', angularjs: 'angular', 'angular.js': 'angular',
  tailwind: 'tailwind css', tailwindcss: 'tailwind css', 'tailwind css': 'tailwind css',
  scss: 'sass', sass: 'sass', mui: 'material ui', 'material ui': 'material ui',
  figma: 'figma', xd: 'adobe xd', 'adobe xd': 'adobe xd', sketch: 'sketch',
  photoshop: 'adobe photoshop', 'adobe photoshop': 'adobe photoshop',
  illustrator: 'adobe illustrator', 'adobe illustrator': 'adobe illustrator',
  'ui design': 'ui design', 'ui designs': 'ui design', 'ui/ux': 'ui design', 'ui ux': 'ui design',
  'ui/ux design': 'ui design', 'ui ux design': 'ui design', 'user interface': 'ui design',
  'user interface design': 'ui design', 'visual design': 'ui design',
  'ux design': 'ux design', 'user experience': 'ux design', 'user experience design': 'ux design',
  wireframe: 'wireframing', wireframes: 'wireframing', wireframing: 'wireframing',
  prototype: 'prototyping', prototypes: 'prototyping', prototyping: 'prototyping',
  'design system': 'design systems', 'design systems': 'design systems',
  'responsive design': 'responsive design', 'responsive web design': 'responsive design', 'responsive layouts': 'responsive design',
  'user research': 'user research', 'usability testing': 'user research',
  typography: 'typography', 'color theory': 'color theory',
  node: 'node.js', nodejs: 'node.js', 'node.js': 'node.js', 'node js': 'node.js',
  express: 'express.js', expressjs: 'express.js', 'express.js': 'express.js', 'express js': 'express.js',
  fastapi: 'fastapi', postgres: 'postgresql', postgresql: 'postgresql', psql: 'postgresql',
  mongo: 'mongodb', mongodb: 'mongodb', sql: 'sql', mysql: 'mysql', sqlite: 'sqlite', nosql: 'nosql',
  rest: 'rest api', 'rest api': 'rest api', 'rest apis': 'rest api', 'restful api': 'rest api', 'restful apis': 'rest api',
  git: 'git', github: 'github', gitlab: 'gitlab',
  aws: 'aws', 'amazon web services': 'aws', gcp: 'gcp', 'google cloud': 'gcp',
  k8s: 'kubernetes', kubernetes: 'kubernetes', docker: 'docker', containerization: 'docker',
  'ci/cd': 'ci/cd', cicd: 'ci/cd', 'ci cd': 'ci/cd',
  ml: 'machine learning', 'machine learning': 'machine learning',
  ai: 'artificial intelligence', 'artificial intelligence': 'artificial intelligence',
  nlp: 'natural language processing', 'natural language processing': 'natural language processing',
  cv: 'computer vision', 'computer vision': 'computer vision',
  tf: 'tensorflow', tensorflow: 'tensorflow', pytorch: 'pytorch',
  sklearn: 'scikit-learn', 'scikit-learn': 'scikit-learn',
};

const CANONICAL_TO_ALIASES = {};
for (const [alias, canon] of Object.entries(SYNONYM_MAP)) {
  if (!CANONICAL_TO_ALIASES[canon]) CANONICAL_TO_ALIASES[canon] = new Set([canon]);
  CANONICAL_TO_ALIASES[canon].add(alias);
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeSkill(skill) {
  if (!skill) return '';
  const raw = String(skill).toLowerCase().trim();
  if (SYNONYM_MAP[raw]) return SYNONYM_MAP[raw];

  const clean = raw.replace(/[\.\-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (SYNONYM_MAP[clean]) return SYNONYM_MAP[clean];

  const slashNorm = raw.replace(/\s*\/\s*/g, '/');
  if (SYNONYM_MAP[slashNorm]) return SYNONYM_MAP[slashNorm];

  const noSpace = clean.replace(/\s+/g, '');
  if (SYNONYM_MAP[noSpace]) return SYNONYM_MAP[noSpace];

  return clean;
}

function skillPresentInText(skill, textLower) {
  if (!skill || !textLower) return false;
  const pattern = new RegExp(`(?<![a-zA-Z0-9+#])${escapeRegex(skill.toLowerCase().trim())}(?![a-zA-Z0-9+#])`, 'i');
  return pattern.test(textLower);
}

function extractSkillsFromText(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const found = [];
  const seen = new Set();
  for (const s of KNOWN_SKILLS) {
    if (skillPresentInText(s, lower) && !seen.has(s.toLowerCase())) {
      seen.add(s.toLowerCase());
      found.push(s);
    }
  }
  return found;
}

function buildTextVector(text) {
  if (!text) return {};
  const words = (text.toLowerCase().match(/[a-z0-9+#.]+/g) || [])
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
  if (words.length === 0) return {};

  const counts = {};
  for (let i = 0; i < words.length; i++) {
    const tok = normalizeSkill(words[i]);
    counts[tok] = (counts[tok] || 0) + 1;
    if (i < words.length - 1) {
      const bg = normalizeSkill(`${words[i]} ${words[i + 1]}`);
      counts[bg] = (counts[bg] || 0) + 1;
    }
  }
  const norm = Math.sqrt(Object.values(counts).reduce((acc, v) => acc + v * v, 0));
  if (norm === 0) return {};
  const vec = {};
  for (const [k, v] of Object.entries(counts)) vec[k] = v / norm;
  return vec;
}

function cosineSim(v1, v2) {
  const keys1 = Object.keys(v1);
  if (keys1.length === 0 || Object.keys(v2).length === 0) return 0;
  let sum = 0;
  for (const k of keys1) {
    if (v2[k]) sum += v1[k] * v2[k];
  }
  return Math.max(0, Math.min(1, sum));
}

function extractSection(text, headingPattern) {
  if (!text) return '';
  const lines = text.replace(/\r\n/g, '\n').split('\n').map((l) => l.trim());
  const allHeadings = /^(?:professional\s+summary|career\s+summary|summary|objective|profile|education(?:\s+&\s+credentials)?|academic\s+background|technical\s+skills|core\s+competencies|skills|work\s+experience|professional\s+experience|internships?|experience|key\s+projects|academic\s+projects|projects|certifications?|coding\s+profiles|additional\s+information|achievements)[\s:\-]*$/i;
  let capturing = false;
  const captured = [];
  for (const line of lines) {
    if (!line) continue;
    if (headingPattern.test(line)) {
      capturing = true;
      continue;
    }
    if (capturing && line.length <= 45 && allHeadings.test(line)) {
      break;
    }
    if (capturing) captured.push(line);
  }
  return captured.join('\n').trim();
}

function parseSingleExpYears(exp) {
  const blob = [exp.durationText, exp.startDate, exp.endDate, exp.title, exp.description].filter(Boolean).join(' ');
  const durM = blob.match(/(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)/i);
  if (durM) {
    const val = parseFloat(durM[1]);
    return durM[2].toLowerCase().startsWith('mo') ? val / 12 : val;
  }
  const syM = String(exp.startDate || '').match(/(19|20)\d{2}/);
  const eyM = String(exp.endDate || '').match(/(19|20)\d{2}/);
  const isCurrent = Boolean(exp.current) || /present|current|now|ongoing/i.test(String(exp.endDate || ''));
  if (syM) {
    const sy = parseInt(syM[0], 10);
    const ey = isCurrent ? new Date().getFullYear() : (eyM ? parseInt(eyM[0], 10) : sy);
    return Math.min(30, Math.max(0.25, ey - sy));
  }
  return /intern/i.test(String(exp.title || '')) ? 0.25 : 1.0;
}

function localCalculateMatch(payload = {}) {
  const {
    candidateId = '',
    jobId = '',
    candidateSkills = [],
    requiredSkills = [],
    candidateExp = 0,
    requiredExp = 0,
    resumeText = '',
    candidateEducation = [],
    jobEducationReq = '',
    candidateProjects = [],
    candidateExperienceList = [],
    candidateSummary = '',
    jobTitle = '',
    jobDescription = '',
  } = payload;

  // 1. Skills Match (40%)
  let reqList = splitSkillList(requiredSkills);
  if (reqList.length === 0 && (jobDescription || jobTitle)) {
    reqList = extractSkillsFromText(`${jobTitle}\n${jobDescription}`);
  }
  const normReqMap = new Map();
  for (const s of reqList) {
    const nk = normalizeSkill(s);
    if (nk && !normReqMap.has(nk)) normReqMap.set(nk, s);
  }

  const candNormSet = new Set();
  for (const s of splitSkillList(candidateSkills)) {
    const nk = normalizeSkill(s);
    if (nk) candNormSet.add(nk);
  }
  for (const p of candidateProjects) {
    for (const t of splitSkillList(p.technologies || [])) {
      const nk = normalizeSkill(t);
      if (nk) candNormSet.add(nk);
    }
    for (const sk of extractSkillsFromText(`${p.title || ''} ${p.description || ''}`)) {
      candNormSet.add(normalizeSkill(sk));
    }
  }
  const lowerResume = (resumeText || '').toLowerCase();
  if (resumeText) {
    for (const sk of extractSkillsFromText(resumeText)) {
      candNormSet.add(normalizeSkill(sk));
    }
    for (const [reqNorm, origReq] of normReqMap.entries()) {
      if (candNormSet.has(reqNorm)) continue;
      const variants = new Set(CANONICAL_TO_ALIASES[reqNorm] || []);
      variants.add(reqNorm);
      variants.add(origReq.toLowerCase().trim());
      for (const v of variants) {
        if (v && skillPresentInText(v, lowerResume)) {
          candNormSet.add(reqNorm);
          break;
        }
      }
    }
  }

  const matchedSkills = [];
  const missingSkills = [];
  for (const [reqNorm, origReq] of normReqMap.entries()) {
    if (candNormSet.has(reqNorm)) matchedSkills.push(origReq);
    else missingSkills.push(origReq);
  }

  const skillsRaw = normReqMap.size > 0
    ? (matchedSkills.length / normReqMap.size) * 100
    : (candNormSet.size > 0 ? 100 : 0);

  // 2. Projects Match (15%)
  const resumeProjText = extractSection(resumeText, /^(?:key\s+projects|academic\s+projects|personal\s+projects|projects)[\s:\-]*$/i);
  const hasProjects = candidateProjects.length > 0 || resumeProjText.length > 0;
  let projRaw = 0;
  let projCount = candidateProjects.length;
  const jobTargetText = `${jobTitle} ${jobDescription} ${reqList.join(' ')}`;
  const jobTargetVec = buildTextVector(jobTargetText);

  if (hasProjects) {
    const projCombined = candidateProjects.length > 0
      ? candidateProjects.map((p) => `${p.title || ''} ${p.description || ''} ${(p.technologies || []).join(' ')}`).join(' ')
      : resumeProjText;
    if (projCount === 0 && resumeProjText) {
      projCount = Math.max(1, resumeProjText.split('\n').filter((l) => l.length > 3 && l.length < 75 && !l.endsWith('.')).length);
    }
    const projNorms = new Set(extractSkillsFromText(projCombined).map(normalizeSkill));
    const overlap = normReqMap.size > 0
      ? [...normReqMap.keys()].filter((k) => projNorms.has(k)).length / normReqMap.size
      : 0.5;
    const pSim = cosineSim(buildTextVector(projCombined), jobTargetVec);
    projRaw = Math.min(100, overlap * 55 + Math.min(1, pSim * 2.2) * 45);
  }

  // 3. Experience Match (20%)
  const resumeExpText = extractSection(resumeText, /^(?:work\s+experience|professional\s+experience|employment\s+history|internships?|experience)[\s:\-]*$/i);
  let rawYears = candidateExperienceList.length > 0
    ? candidateExperienceList.reduce((acc, e) => acc + parseSingleExpYears(e), 0)
    : 0;
  if (rawYears === 0 && candidateExp > 0) rawYears = candidateExp;
  if (rawYears === 0 && resumeExpText) {
    const durM = resumeExpText.match(/(\d+(?:\.\d+)?)\s*(years?|yrs?|months?|mos?)/i);
    if (durM) {
      const val = parseFloat(durM[1]);
      rawYears = durM[2].toLowerCase().startsWith('mo') ? val / 12 : val;
    } else {
      rawYears = /intern/i.test(resumeExpText) ? 0.25 : 1.0;
    }
  }
  const expText = candidateExperienceList.length > 0
    ? candidateExperienceList.map((e) => `${e.title || ''} ${e.company || ''} ${e.description || ''}`).join(' ')
    : resumeExpText;
  const expSim = expText ? cosineSim(buildTextVector(expText), jobTargetVec) : 0;
  const relFactor = expText ? (0.45 + Math.min(0.55, expSim * 1.4)) : 0.7;
  const relevantYears = rawYears * relFactor;

  let expRaw = 0;
  if (requiredExp <= 0) {
    if (rawYears > 0) expRaw = Math.min(100, 75 + Math.min(25, relevantYears * 15 + relFactor * 10));
    else if (hasProjects) expRaw = Math.min(85, 50 + projCount * 5 + (projRaw / 100) * 20);
    else if (resumeText.trim()) expRaw = 40;
  } else if (rawYears > 0) {
    const ratio = Math.min(1, relevantYears / requiredExp);
    expRaw = Math.min(100, Math.max(5, ratio * 90 + relFactor * 10));
  } else if (hasProjects) {
    expRaw = Math.min(25, Math.max(5, projCount * 4 + (projRaw / 100) * 15));
  }

  // 4. Education Match (10%)
  const resumeEduText = extractSection(resumeText, /^(?:education(?:\s+&\s+credentials)?|academic\s+background|academics|qualifications)[\s:\-]*$/i);
  const eduText = (
    candidateEducation.length > 0
      ? candidateEducation.map((e) => `${e.degree || ''} ${e.fieldOfStudy || ''} ${e.school || ''}`).join(' ')
      : resumeEduText
  ).toLowerCase().trim();

  let eduRaw = 0;
  if (eduText) {
    let levelScore = 25;
    if (/phd|ph\.d|doctorate/.test(eduText)) levelScore = 50;
    else if (/m\.tech|m\.e\.|m\.s\.|m\.des|mca|mba|master|m\.sc/.test(eduText)) levelScore = 48;
    else if (/b\.tech|b\.e\.|b\.s\.|b\.des|b\.sc|bca|bfa|bachelor|b\.a/.test(eduText)) levelScore = 45;
    else if (/diploma|associate/.test(eduText)) levelScore = 35;

    const jobContext = `${jobTitle} ${jobDescription} ${jobEducationReq}`.toLowerCase();
    const isDesign = /(ui designer|ux designer|ui\/ux|product designer|graphic designer|visual design)/.test(jobContext);
    const designFields = ['design', 'hci', 'human computer interaction', 'graphic', 'fine arts', 'visual communication', 'interaction', 'b.des', 'm.des', 'bfa'];
    const techFields = ['computer science', 'information technology', 'software engineering', 'computer engineering', 'data science', 'artificial intelligence', 'b.tech', 'b.e.', 'bca', 'mca', 'cs', 'it'];
    const stemFields = ['engineering', 'mathematics', 'statistics', 'physics', 'science', 'technology'];

    let fieldScore = 22;
    if (isDesign) {
      if (designFields.some((k) => skillPresentInText(k, eduText))) fieldScore = 50;
      else if (techFields.some((k) => skillPresentInText(k, eduText))) fieldScore = 40;
      else if (stemFields.some((k) => skillPresentInText(k, eduText))) fieldScore = 30;
      else fieldScore = 20;
    } else {
      if (techFields.some((k) => skillPresentInText(k, eduText))) fieldScore = 50;
      else if (stemFields.some((k) => skillPresentInText(k, eduText))) fieldScore = 38;
    }
    eduRaw = Math.min(100, levelScore + fieldScore);
  }

  // 5. Semantic Similarity (15%)
  const candFullText = [
    candidateSummary,
    resumeText,
    splitSkillList(candidateSkills).join(' '),
    eduText,
    expText,
    candidateProjects.map((p) => `${p.title || ''} ${p.description || ''} ${(p.technologies || []).join(' ')}`).join(' '),
  ].filter(Boolean).join(' ').trim();

  const candVec = buildTextVector(candFullText);
  const jobVec = buildTextVector(`${jobTitle} ${jobDescription} ${reqList.join(' ')} ${jobEducationReq}`);
  const semRaw = (Object.keys(candVec).length > 0 && Object.keys(jobVec).length > 0)
    ? Math.min(100, cosineSim(candVec, jobVec) * 145)
    : 0;

  const skillsScore = Math.round(skillsRaw);
  const experienceScore = Math.round(expRaw);
  const educationScore = Math.round(eduRaw);
  const projectScore = Math.round(projRaw);
  const semanticScore = Math.round(semRaw);

  const matchScore = Math.max(0, Math.min(100, Math.round(
    skillsScore * 0.40 +
    experienceScore * 0.20 +
    educationScore * 0.10 +
    projectScore * 0.15 +
    semanticScore * 0.15
  )));

  const totalReq = matchedSkills.length + missingSkills.length;
  const reasons = [];
  if (totalReq > 0) {
    reasons.push(matchedSkills.length > 0
      ? `Matched ${matchedSkills.length} of ${totalReq} required skills: ${matchedSkills.join(', ')}`
      : `0 of ${totalReq} required skills detected in resume or profile`);
  }
  if (rawYears > 0) {
    reasons.push(`Detected ${rawYears.toFixed(1)} yr(s) experience (${relevantYears.toFixed(1)} yr(s) domain-relevant vs ${requiredExp} yr(s) required)`);
  } else if (hasProjects) {
    reasons.push(`No formal work experience; evaluated ${projCount} project(s) for hands-on alignment (${projectScore}%)`);
  } else {
    reasons.push('No relevant work experience or projects detected');
  }
  reasons.push(educationScore > 0
    ? `Education alignment scored ${educationScore}% based on candidate qualifications`
    : 'No formal education details detected in profile or resume');
  if (semanticScore > 0) {
    reasons.push(`Resume-to-job semantic similarity: ${semanticScore}%`);
  }

  const recommendations = [];
  if (missingSkills.length > 0) {
    recommendations.push(`Missing required skills to develop: ${missingSkills.join(', ')}`);
  }
  if (experienceScore < 70 && requiredExp > 0) {
    recommendations.push(`Build additional ${jobTitle || 'role'}-relevant experience (Job requires ${requiredExp} years)`);
  }
  if (!hasProjects) {
    recommendations.push(`Add portfolio projects demonstrating ${jobTitle || 'target role'} skills`);
  }
  if (recommendations.length === 0) {
    recommendations.push(`Strong overall fit for ${jobTitle || 'this position'}`);
  }

  return {
    candidateId,
    jobId,
    matchScore,
    semanticScore,
    skillsScore,
    experienceScore,
    educationScore,
    projectScore,
    matchedSkills,
    missingSkills,
    matchingReasons: reasons,
    recommendations,
    summary: `Match Score: ${matchScore}% (${matchedSkills.length} matched skills, ${missingSkills.length} missing)`,
    engineVersion: 2,
  };
}

module.exports = {
  normalizeSkill,
  localCalculateMatch,
};
