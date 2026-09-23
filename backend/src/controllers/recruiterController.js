const Recruiter = require('../models/Recruiter');

// @desc    Get current recruiter company profile
// @route   GET /api/recruiters/profile
// @access  Private (Recruiter)
const getRecruiterProfile = async (req, res, next) => {
  try {
    let recruiter = await Recruiter.findOne({ userId: req.user.id }).populate(
      'userId',
      'name email phone role'
    );

    if (!recruiter) {
      // Auto-create initial profile shell with user name
      recruiter = await Recruiter.create({
        userId: req.user.id,
        companyName: `${req.user.name}'s Organization`,
        companyDescription: '',
        designation: 'Hiring Manager',
      });

      recruiter = await Recruiter.findById(recruiter._id).populate(
        'userId',
        'name email phone role'
      );
    }

    res.json({
      success: true,
      recruiter,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create or Update recruiter company profile
// @route   PUT /api/recruiters/profile
// @access  Private (Recruiter)
const updateRecruiterProfile = async (req, res, next) => {
  try {
    const { companyName, companyDescription, designation, companyLogo } = req.body;

    if (!companyName) {
      return res.status(400).json({
        success: false,
        message: 'Company name is required',
      });
    }

    let recruiter = await Recruiter.findOne({ userId: req.user.id });

    const recruiterData = {
      userId: req.user.id,
      companyName,
      companyDescription: companyDescription || '',
      designation: designation || '',
      companyLogo: companyLogo || '',
    };

    if (recruiter) {
      recruiter = await Recruiter.findOneAndUpdate(
        { userId: req.user.id },
        { $set: recruiterData },
        { new: true, runValidators: true }
      ).populate('userId', 'name email phone role');
    } else {
      recruiter = await Recruiter.create(recruiterData);
      recruiter = await Recruiter.findById(recruiter._id).populate(
        'userId',
        'name email phone role'
      );
    }

    res.json({
      success: true,
      recruiter,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRecruiterProfile,
  updateRecruiterProfile,
};
