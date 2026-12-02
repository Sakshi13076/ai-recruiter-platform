const Job = require('../models/Job');
const Recruiter = require('../models/Recruiter');
const { recalculateApplicationsForJob } = require('../services/matchingService');

// @desc    Create new Job posting
// @route   POST /api/jobs
// @access  Private (Recruiter)
const createJob = async (req, res, next) => {
  try {
    const { title, department, location, employmentType, salaryRange, description, requiredSkills, experienceYears } = req.body;

    const recruiterProfile = await Recruiter.findOne({ userId: req.user._id });
    const companyName = recruiterProfile?.companyName || req.user.name + "'s Hiring";

    const job = await Job.create({
      recruiterId: req.user._id,
      companyName,
      title,
      department: department || 'Engineering',
      location,
      employmentType: employmentType || 'Full-time',
      salaryRange: salaryRange || 'Negotiable',
      description,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : (requiredSkills || '').split(',').map(s => s.trim()).filter(Boolean),
      experienceYears: Number(experienceYears) || 0,
    });

    res.status(201).json({
      success: true,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all open jobs (for Candidates & browsing)
// @route   GET /api/jobs
// @access  Public / Private
const getJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ status: 'open' }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get recruiter's posted jobs
// @route   GET /api/jobs/recruiter
// @access  Private (Recruiter)
const getRecruiterJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ recruiterId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: jobs.length,
      jobs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single job details
// @route   GET /api/jobs/:id
// @access  Public / Private
const getJobById = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      res.status(404);
      throw new Error('Job opening not found');
    }
    res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update job listing
// @route   PUT /api/jobs/:id
// @access  Private (Recruiter)
const updateJob = async (req, res, next) => {
  try {
    let job = await Job.findById(req.params.id);
    if (!job) {
      res.status(404);
      throw new Error('Job opening not found');
    }
    if (job.recruiterId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to modify this job posting');
    }

    const updates = { ...req.body };
    if (updates.requiredSkills !== undefined && !Array.isArray(updates.requiredSkills)) {
      updates.requiredSkills = String(updates.requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }

    job = await Job.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });

    await recalculateApplicationsForJob(job._id).catch((err) => {
      console.warn('[Update Job] Application recalculation warning:', err.message);
    });

    res.status(200).json({
      success: true,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete/close job listing
// @route   DELETE /api/jobs/:id
// @access  Private (Recruiter)
const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      res.status(404);
      throw new Error('Job opening not found');
    }
    if (job.recruiterId.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error('Not authorized to delete this job posting');
    }

    await job.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Job posting deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createJob,
  getJobs,
  getRecruiterJobs,
  getJobById,
  updateJob,
  deleteJob,
};
