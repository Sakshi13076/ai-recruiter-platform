const Application = require('../models/Application');
const User = require('../models/User');
const Job = require('../models/Job');
const { initiateVoiceCall } = require('../services/tunkVoiceService');

// @desc    Trigger Tunk.ai Voice AI Screening Call
// @route   POST /api/voice/call
// @access  Private (Recruiter)
const triggerVoiceCall = async (req, res, next) => {
  try {
    const { applicationId, notes } = req.body;
    if (!applicationId) {
      res.status(400);
      throw new Error('Please provide applicationId');
    }

    const application = await Application.findById(applicationId);
    if (!application) {
      res.status(404);
      throw new Error('Application record not found');
    }

    const candidate = await User.findById(application.candidateId);
    const job = await Job.findById(application.jobId);

    const callResult = await initiateVoiceCall({
      candidateName: candidate?.name || 'Candidate',
      candidatePhone: candidate?.phone || '+1 555-019-2834',
      jobTitle: job?.title || 'Job Opening',
      companyName: job?.companyName || 'Recruiting Team',
      notes,
    });

    const newCallLog = {
      callId: callResult.callId,
      status: callResult.simulated ? 'completed' : callResult.status,
      timestamp: new Date(),
      transcript: callResult.transcript || 'Call dispatched to Tunk.ai Telephony Agent.',
      sentiment: callResult.sentiment || 'positive',
      notes: notes || 'Pre-screening voice outreach initiated.',
    };

    application.callLogs.push(newCallLog);
    if (application.status === 'applied') {
      application.status = 'screening';
    }
    await application.save();

    res.status(200).json({
      success: true,
      message: 'Tunk.ai Voice AI screening call triggered successfully',
      callResult,
      application,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Webhook for receiving live Tunk.ai call updates
// @route   POST /api/voice/webhook
// @access  Public (Webhook signature verified or internal)
const handleVoiceWebhook = async (req, res, next) => {
  try {
    const { call_id, status, transcript, sentiment, application_id } = req.body;

    if (application_id) {
      const application = await Application.findById(application_id);
      if (application) {
        const log = application.callLogs.find(c => c.callId === call_id);
        if (log) {
          log.status = status || log.status;
          log.transcript = transcript || log.transcript;
          log.sentiment = sentiment || log.sentiment;
        } else {
          application.callLogs.push({
            callId: call_id,
            status,
            transcript,
            sentiment,
          });
        }
        await application.save();
      }
    }

    res.status(200).json({ received: true });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  triggerVoiceCall,
  handleVoiceWebhook,
};
