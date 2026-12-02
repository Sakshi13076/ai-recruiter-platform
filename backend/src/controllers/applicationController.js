const Application = require('../models/Application');
const Job = require('../models/Job');
const Candidate = require('../models/Candidate');
const {
  CURRENT_ENGINE_VERSION,
  needsReevaluation,
  computeMatchForCandidateAndJob,
  evaluateAndSaveApplication,
} = require('../services/matchingService');

// @desc    Submit Job Application (Candidate)
// @route   POST /api/applications
// @access  Private (Candidate)
const applyToJob = async (req, res, next) => {
  try {
    const { jobId } = req.body;
    if (!jobId) {
      res.status(400);
      throw new Error('Please provide jobId');
    }

    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404);
      throw new Error('Job listing not found');
    }
    if (job.status !== 'open') {
      res.status(400);
      throw new Error('This job position is closed for applications');
    }

    // Check if already applied
    const existingApp = await Application.findOne({ jobId, candidateId: req.user._id });
    if (existingApp) {
      res.status(400);
      throw new Error('You have already applied for this position');
    }

    const candidateProfile = await Candidate.findOne({ userId: req.user._id });
    const aiMatchResult = await computeMatchForCandidateAndJob(candidateProfile, job, req.user._id);

    const matchScore = typeof aiMatchResult.matchScore === 'number' ? aiMatchResult.matchScore : 0;

    const application = await Application.create({
      jobId,
      candidateId: req.user._id,
      status: 'applied',
      matchScore,
      matchBreakdown: {
        matchedSkills: aiMatchResult.matchedSkills || [],
        missingSkills: aiMatchResult.missingSkills || [],
        skillMatchPercentage: aiMatchResult.skillsScore ?? 0,
        semanticScore: aiMatchResult.semanticScore ?? 0,
        skillsScore: aiMatchResult.skillsScore ?? 0,
        experienceScore: aiMatchResult.experienceScore ?? 0,
        educationScore: aiMatchResult.educationScore ?? 0,
        projectScore: aiMatchResult.projectScore ?? 0,
        matchingReasons: aiMatchResult.matchingReasons || [],
        recommendations: aiMatchResult.recommendations || [],
        summary: aiMatchResult.summary || `Match score: ${matchScore}%`,
        engineVersion: CURRENT_ENGINE_VERSION,
      },
    });

    res.status(201).json({
      success: true,
      candidateId: req.user._id.toString(),
      jobId: job._id.toString(),
      matchScore,
      semanticScore: aiMatchResult.semanticScore ?? 0,
      skillsScore: aiMatchResult.skillsScore ?? 0,
      experienceScore: aiMatchResult.experienceScore ?? 0,
      educationScore: aiMatchResult.educationScore ?? 0,
      projectScore: aiMatchResult.projectScore ?? 0,
      matchedSkills: aiMatchResult.matchedSkills || [],
      missingSkills: aiMatchResult.missingSkills || [],
      matchingReasons: aiMatchResult.matchingReasons || [],
      recommendations: aiMatchResult.recommendations || [],
      application,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Candidate's Applications
// @route   GET /api/applications/candidate
// @access  Private (Candidate)
const getCandidateApplications = async (req, res, next) => {
  try {
    const rawApplications = await Application.find({ candidateId: req.user._id })
      .populate('jobId')
      .sort({ createdAt: -1 });

    const candidateProfile = await Candidate.findOne({ userId: req.user._id });

    const applications = await Promise.all(
      rawApplications.map(async (app) => {
        const job = app.jobId;
        if (job && needsReevaluation(app, candidateProfile, job)) {
          try {
            await evaluateAndSaveApplication(app, candidateProfile, job);
          } catch (err) {
            console.warn('[Get Candidate Applications] Dynamic re-evaluation failed:', err.message);
          }
        }
        return app;
      })
    );

    res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get Applicants for a Job (Pre-ranked by AI Match Score)
// @route   GET /api/applications/job/:jobId
// @access  Private (Recruiter)
const getJobApplicants = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await Job.findById(jobId);
    if (!job) {
      res.status(404);
      throw new Error('Job not found');
    }

    const applications = await Application.find({ jobId })
      .populate('candidateId', 'name email phone role')
      .sort({ matchScore: -1, createdAt: -1 });

    // Attach candidate profile details & re-evaluate stale/legacy applications
    const enrichedApplications = await Promise.all(
      applications.map(async (app) => {
        const candidateProfile = app.candidateId
          ? await Candidate.findOne({ userId: app.candidateId._id })
          : null;

        if (needsReevaluation(app, candidateProfile, job)) {
          try {
            await evaluateAndSaveApplication(app, candidateProfile, job);
          } catch (err) {
            console.warn('[Get Job Applicants] Dynamic re-evaluation failed:', err.message);
          }
        }

        const appObj = app.toObject();
        appObj.candidateProfile = candidateProfile;
        return appObj;
      })
    );

    // Ensure leaderboard is sorted by freshly computed matchScore descending
    enrichedApplications.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

    res.status(200).json({
      success: true,
      count: enrichedApplications.length,
      job,
      applications: enrichedApplications,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update Application Status (Recruiter)
// @route   PUT /api/applications/:id/status
// @access  Private (Recruiter)
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['applied', 'screening', 'interview_scheduled', 'shortlisted', 'rejected', 'offered'];
    if (!validStatuses.includes(status)) {
      res.status(400);
      throw new Error('Invalid application status');
    }

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!application) {
      res.status(404);
      throw new Error('Application not found');
    }

    res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  applyToJob,
  getCandidateApplications,
  getJobApplicants,
  updateApplicationStatus,
};
