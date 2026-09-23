const Application = require('../models/Application');
const Job = require('../models/Job');
const Candidate = require('../models/Candidate');
const { matchCandidateToJob } = require('../services/aiService');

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

    // Fetch Candidate Profile to compute AI Match Score
    const candidateProfile = await Candidate.findOne({ userId: req.user._id });
    const candidateSkills = candidateProfile?.skills || [];
    
    // Estimate experience in years from experience list
    const candidateExpYears = (candidateProfile?.experience || []).length * 1.5;

    // Call AI Service for Match Engine
    const aiMatchResult = await matchCandidateToJob(
      candidateSkills,
      job.requiredSkills || [],
      candidateExpYears,
      job.experienceYears || 0,
      candidateProfile?.profile?.summary || ''
    );

    const application = await Application.create({
      jobId,
      candidateId: req.user._id,
      status: 'applied',
      matchScore: aiMatchResult.score || 70,
      matchBreakdown: {
        matchedSkills: aiMatchResult.matched_skills || [],
        missingSkills: aiMatchResult.missing_skills || [],
        skillMatchPercentage: aiMatchResult.skill_match_percentage || 0,
        summary: aiMatchResult.summary || 'Application submitted',
      },
    });

    res.status(201).json({
      success: true,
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
    const applications = await Application.find({ candidateId: req.user._id })
      .populate('jobId')
      .sort({ createdAt: -1 });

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

    // Attach candidate profile details (skills, resumeUrl)
    const enrichedApplications = await Promise.all(
      applications.map(async (app) => {
        const candidateProfile = await Candidate.findOne({ userId: app.candidateId._id });
        const appObj = app.toObject();
        appObj.candidateProfile = candidateProfile;
        return appObj;
      })
    );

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
