const Application = require('../models/Application');

// @desc    Schedule interview slot for candidate application
// @route   POST /api/interviews/schedule
// @access  Private (Recruiter)
const scheduleInterview = async (req, res, next) => {
  try {
    const { applicationId, scheduledDate, meetingLink, interviewer, notes } = req.body;
    if (!applicationId || !scheduledDate) {
      res.status(400);
      throw new Error('Please provide applicationId and scheduledDate');
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404);
      throw new Error('Application not found');
    }

    application.interviewDetails = {
      scheduledDate: new Date(scheduledDate),
      meetingLink: meetingLink || 'https://meet.google.com/xyz-recruiter-demo',
      interviewer: interviewer || req.user.name,
      notes: notes || 'Round 1 Technical Interview',
    };
    application.status = 'interview_scheduled';

    await application.save();

    res.status(200).json({
      success: true,
      message: 'Interview scheduled successfully',
      application,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user scheduled interviews
// @route   GET /api/interviews
// @access  Private (Candidate & Recruiter)
const getInterviews = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'candidate') {
      query = { candidateId: req.user._id, status: 'interview_scheduled' };
    } else {
      query = { status: 'interview_scheduled' };
    }

    const applications = await Application.find(query)
      .populate('jobId')
      .populate('candidateId', 'name email phone')
      .sort({ 'interviewDetails.scheduledDate': 1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      interviews: applications,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  scheduleInterview,
  getInterviews,
};
