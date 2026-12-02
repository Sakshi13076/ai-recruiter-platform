const path = require('path');
const fs = require('fs');
const axios = require('axios');
const Application = require('../models/Application');
const Candidate = require('../models/Candidate');
const Job = require('../models/Job');
const { matchCandidateToJob } = require('./aiService');
const {
  extractTextFromResumeFile,
  splitSkillList,
  parseResumeLocally,
} = require('../utils/resumeParser');
const { normalizeSkill } = require('../utils/localMatcher');

const CURRENT_ENGINE_VERSION = 2;
const CURRENT_PARSER_VERSION = 2;

function deduplicateSkills(skillsList = []) {
  const seen = new Set();
  const result = [];
  for (const raw of splitSkillList(skillsList)) {
    const norm = normalizeSkill(raw);
    if (norm && !seen.has(norm)) {
      seen.add(norm);
      result.push(raw);
    }
  }
  return result;
}

async function parseResumeTextWithAI(extractedText) {
  if (!extractedText || !extractedText.trim()) {
    return parseResumeLocally('');
  }
  try {
    const aiUrl = `${process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000'}/parse-resume`;
    const parseRes = await axios.post(aiUrl, { text: extractedText }, { timeout: 4000 });
    if (parseRes.data && parseRes.data.data) {
      return parseRes.data.data;
    }
  } catch (err) {
    console.warn('[Resume Parser] AI parse-resume unreachable, using local parser:', err.message);
  }
  return parseResumeLocally(extractedText);
}

async function ensureParsedResume(candidateProfile) {
  if (!candidateProfile || !candidateProfile.resumeUrl) return candidateProfile;

  const existingText = candidateProfile.parsedResume?.extractedText || '';
  const isCorruptBinary = existingText.startsWith('PK\u0003\u0004') || existingText.startsWith('PK');
  const parserVersion = candidateProfile.parsedResume?.parserVersion || 0;

  if (existingText && !isCorruptBinary && parserVersion >= CURRENT_PARSER_VERSION) {
    return candidateProfile;
  }

  const relativePath = candidateProfile.resumeUrl.replace(/^\/+/, '');
  const fullPath = path.join(__dirname, '../../', relativePath);
  if (!fs.existsSync(fullPath)) {
    return candidateProfile;
  }

  try {
    const extractedText = await extractTextFromResumeFile(fullPath, '', fullPath);
    if (!extractedText) return candidateProfile;

    const parsedData = await parseResumeTextWithAI(extractedText);
    const prevExtracted = new Set(
      (candidateProfile.parsedResume?.extractedSkills || []).map(normalizeSkill)
    );
    const manualSkills = splitSkillList(candidateProfile.skills || []).filter(
      (s) => !prevExtracted.has(normalizeSkill(s))
    );
    const mergedSkills = deduplicateSkills([
      ...manualSkills,
      ...(parsedData.extracted_skills || []),
    ]);

    candidateProfile.skills = mergedSkills;
    candidateProfile.parsedResume = {
      extractedText,
      extractedSkills: parsedData.extracted_skills || [],
      extractedExperience: parsedData.extracted_experience || [],
      extractedEducation: parsedData.extracted_education || [],
      extractedProjects: parsedData.extracted_projects || [],
      parsedAt: new Date(),
      parserVersion: CURRENT_PARSER_VERSION,
    };
    if ((!candidateProfile.profile?.summary) && parsedData.summary) {
      candidateProfile.profile = candidateProfile.profile || {};
      candidateProfile.profile.summary = parsedData.summary;
    }
    await candidateProfile.save();
  } catch (err) {
    console.warn('[ensureParsedResume] Failed re-parsing resume:', err.message);
  }

  return candidateProfile;
}

function buildMatchPayload(candidateProfile, job, candidateUserId) {
  const candidateSkills = deduplicateSkills([
    ...(candidateProfile?.skills || []),
    ...(candidateProfile?.parsedResume?.extractedSkills || []),
  ]);
  const candidateEducation = candidateProfile?.education || [];
  const candidateExperienceList = candidateProfile?.experience || [];
  const candidateProjects = candidateProfile?.projects || [];
  const candidateSummary = candidateProfile?.profile?.summary || '';
  const resumeText = [
    candidateProfile?.parsedResume?.extractedText || '',
    candidateSummary,
    candidateProfile?.profile?.bio || '',
  ].filter(Boolean).join('\n');

  return {
    candidateId: candidateUserId ? candidateUserId.toString() : '',
    jobId: job?._id ? job._id.toString() : '',
    candidateSkills,
    requiredSkills: job?.requiredSkills || [],
    candidateExp: 0, // Computed from actual durations inside matching engine
    requiredExp: job?.experienceYears || 0,
    resumeText,
    candidateEducation,
    jobEducationReq: '',
    candidateProjects,
    candidateExperienceList,
    candidateSummary,
    jobTitle: job?.title || '',
    jobDescription: job?.description || '',
  };
}

function needsReevaluation(app, candidateProfile, job) {
  if (!app?.matchBreakdown) return true;
  if ((app.matchBreakdown.engineVersion || 0) < CURRENT_ENGINE_VERSION) return true;
  if ((app.matchBreakdown.summary || '').startsWith('Fallback')) return true;
  if (app.matchBreakdown.skillsScore === undefined || app.matchBreakdown.semanticScore === undefined) return true;

  if (candidateProfile?.resumeUrl) {
    const txt = candidateProfile.parsedResume?.extractedText || '';
    if (!txt || txt.startsWith('PK') || (candidateProfile.parsedResume?.parserVersion || 0) < CURRENT_PARSER_VERSION) {
      return true;
    }
  }
  if (candidateProfile?.updatedAt && app.updatedAt && new Date(candidateProfile.updatedAt) > new Date(app.updatedAt)) {
    return true;
  }
  if (job?.updatedAt && app.updatedAt && new Date(job.updatedAt) > new Date(app.updatedAt)) {
    return true;
  }
  return false;
}

async function computeMatchForCandidateAndJob(candidateProfile, job, candidateUserId) {
  if (candidateProfile) {
    await ensureParsedResume(candidateProfile);
  }
  const payload = buildMatchPayload(candidateProfile, job, candidateUserId);
  return matchCandidateToJob(payload);
}

async function evaluateAndSaveApplication(app, candidateProfile, job) {
  const candidateUserId = app.candidateId?._id || app.candidateId;
  const aiRes = await computeMatchForCandidateAndJob(candidateProfile, job, candidateUserId);

  app.matchScore = typeof aiRes.matchScore === 'number' ? aiRes.matchScore : 0;
  app.matchBreakdown = {
    matchedSkills: aiRes.matchedSkills || [],
    missingSkills: aiRes.missingSkills || [],
    skillMatchPercentage: aiRes.skillsScore ?? 0,
    semanticScore: aiRes.semanticScore ?? 0,
    skillsScore: aiRes.skillsScore ?? 0,
    experienceScore: aiRes.experienceScore ?? 0,
    educationScore: aiRes.educationScore ?? 0,
    projectScore: aiRes.projectScore ?? 0,
    matchingReasons: aiRes.matchingReasons || [],
    recommendations: aiRes.recommendations || [],
    summary: aiRes.summary || `Match score: ${app.matchScore}%`,
    engineVersion: CURRENT_ENGINE_VERSION,
  };
  await app.save();
  return app;
}

async function recalculateApplicationsForCandidate(candidateUserId) {
  const candidateProfile = await Candidate.findOne({ userId: candidateUserId });
  const applications = await Application.find({ candidateId: candidateUserId }).populate('jobId');
  await Promise.all(
    applications.map(async (app) => {
      if (app.jobId) {
        await evaluateAndSaveApplication(app, candidateProfile, app.jobId);
      }
    })
  );
}

async function recalculateApplicationsForJob(jobId) {
  const job = await Job.findById(jobId);
  if (!job) return;
  const applications = await Application.find({ jobId });
  await Promise.all(
    applications.map(async (app) => {
      const candidateProfile = await Candidate.findOne({ userId: app.candidateId });
      await evaluateAndSaveApplication(app, candidateProfile, job);
    })
  );
}

module.exports = {
  CURRENT_ENGINE_VERSION,
  CURRENT_PARSER_VERSION,
  deduplicateSkills,
  parseResumeTextWithAI,
  ensureParsedResume,
  needsReevaluation,
  computeMatchForCandidateAndJob,
  evaluateAndSaveApplication,
  recalculateApplicationsForCandidate,
  recalculateApplicationsForJob,
};
