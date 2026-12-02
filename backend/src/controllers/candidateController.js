const Candidate = require('../models/Candidate');
const { extractTextFromResumeFile, splitSkillList } = require('../utils/resumeParser');
const { normalizeSkill } = require('../utils/localMatcher');
const {
  CURRENT_PARSER_VERSION,
  deduplicateSkills,
  parseResumeTextWithAI,
  recalculateApplicationsForCandidate,
} = require('../services/matchingService');

// @desc    Get current candidate profile
// @route   GET /api/candidates/profile
// @access  Private (Candidate)
const getCandidateProfile = async (req, res, next) => {
  try {
    let candidate = await Candidate.findOne({ userId: req.user.id }).populate(
      'userId',
      'name email phone role'
    );

    if (!candidate) {
      // Auto-create empty profile shell if none exists
      candidate = await Candidate.create({
        userId: req.user.id,
        skills: [],
        education: [],
        experience: [],
        projects: [],
        profile: { summary: '', location: '', bio: '' },
      });

      candidate = await Candidate.findById(candidate._id).populate(
        'userId',
        'name email phone role'
      );
    }

    res.json({
      success: true,
      candidate,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or Update candidate profile
// @route   PUT /api/candidates/profile
// @access  Private (Candidate)
const updateCandidateProfile = async (req, res, next) => {
  try {
    const { skills, education, experience, projects, profile } = req.body;

    let candidate = await Candidate.findOne({ userId: req.user.id });

    const cleanedSkills = deduplicateSkills(skills || []);

    const updateFields = {
      userId: req.user.id,
      skills: cleanedSkills,
      education: education || [],
      experience: experience || [],
      profile: profile || {},
    };
    if (Array.isArray(projects)) {
      updateFields.projects = projects;
    }

    if (candidate) {
      candidate = await Candidate.findOneAndUpdate(
        { userId: req.user.id },
        { $set: updateFields },
        { new: true, runValidators: true }
      ).populate('userId', 'name email phone role');
    } else {
      candidate = await Candidate.create(updateFields);
      candidate = await Candidate.findById(candidate._id).populate(
        'userId',
        'name email phone role'
      );
    }

    // Recompute existing application match scores to reflect updated profile
    await recalculateApplicationsForCandidate(req.user.id).catch((err) => {
      console.warn('[Update Profile] Application recalculation warning:', err.message);
    });

    res.json({
      success: true,
      candidate,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload candidate resume
// @route   POST /api/candidates/resume
// @access  Private (Candidate)
const uploadCandidateResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please attach a resume file (PDF or DOCX)',
      });
    }

    const fileUrl = `/uploads/resumes/${req.file.filename}`;
    const filePath = req.file.path;

    let extractedText = '';
    try {
      extractedText = await extractTextFromResumeFile(
        filePath,
        req.file.mimetype,
        req.file.originalname
      );
    } catch (err) {
      console.warn('[Resume Upload] File text extraction error:', err.message);
    }

    const parsedData = await parseResumeTextWithAI(extractedText);
    const extractedSkills = parsedData.extracted_skills || [];

    let candidate = await Candidate.findOne({ userId: req.user.id });

    // Replace skills from previous resume parse while preserving manually added profile skills
    const prevExtractedSet = new Set(
      (candidate?.parsedResume?.extractedSkills || []).map(normalizeSkill)
    );
    const manualSkills = splitSkillList(candidate?.skills || []).filter(
      (s) => !prevExtractedSet.has(normalizeSkill(s))
    );
    const newSkills = deduplicateSkills([...manualSkills, ...extractedSkills]);

    const parsedPayload = {
      extractedText,
      extractedSkills,
      extractedExperience: parsedData.extracted_experience || [],
      extractedEducation: parsedData.extracted_education || [],
      extractedProjects: parsedData.extracted_projects || [],
      parsedAt: new Date(),
      parserVersion: CURRENT_PARSER_VERSION,
    };

    if (candidate) {
      const prevSummary = candidate.parsedResume?.summary || '';
      candidate.resumeUrl = fileUrl;
      candidate.skills = newSkills;
      candidate.profile = candidate.profile || {};
      if (parsedData.summary && (!candidate.profile.summary || candidate.profile.summary === prevSummary)) {
        candidate.profile.summary = parsedData.summary;
      }
      parsedPayload.summary = parsedData.summary || '';
      candidate.parsedResume = parsedPayload;
      await candidate.save();
    } else {
      parsedPayload.summary = parsedData.summary || '';
      candidate = await Candidate.create({
        userId: req.user.id,
        resumeUrl: fileUrl,
        skills: newSkills,
        profile: { summary: parsedData.summary || '' },
        parsedResume: parsedPayload,
      });
    }

    // Recompute existing application match scores so leaderboard updates immediately
    await recalculateApplicationsForCandidate(req.user.id).catch((err) => {
      console.warn('[Resume Upload] Application recalculation warning:', err.message);
    });

    const populatedCandidate = await Candidate.findById(candidate._id).populate(
      'userId',
      'name email phone role'
    );

    res.json({
      success: true,
      message: 'Resume uploaded and parsed successfully',
      resumeUrl: fileUrl,
      extractedSkills,
      candidate: populatedCandidate,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCandidateProfile,
  updateCandidateProfile,
  uploadCandidateResume,
};
