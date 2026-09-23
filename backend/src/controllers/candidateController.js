const Candidate = require('../models/Candidate');
const User = require('../models/User');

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

    const profileData = {
      userId: req.user.id,
      skills: skills || [],
      education: education || [],
      experience: experience || [],
      projects: projects || [],
      profile: profile || {},
    };

    if (candidate) {
      candidate = await Candidate.findOneAndUpdate(
        { userId: req.user.id },
        { $set: profileData },
        { new: true, runValidators: true }
      ).populate('userId', 'name email phone role');
    } else {
      candidate = await Candidate.create(profileData);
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

    let candidate = await Candidate.findOne({ userId: req.user.id });

    if (candidate) {
      candidate.resumeUrl = fileUrl;
      await candidate.save();
    } else {
      candidate = await Candidate.create({
        userId: req.user.id,
        resumeUrl: fileUrl,
      });
    }

    res.json({
      success: true,
      message: 'Resume uploaded successfully',
      resumeUrl: fileUrl,
      candidate,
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
