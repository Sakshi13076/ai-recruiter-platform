const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    jobId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['applied', 'screening', 'interview_scheduled', 'shortlisted', 'rejected', 'offered'],
      default: 'applied',
    },
    matchScore: {
      type: Number,
      default: 0,
    },
    matchBreakdown: {
      matchedSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      skillMatchPercentage: { type: Number, default: 0 },
      semanticScore: { type: Number, default: 0 },
      skillsScore: { type: Number, default: 0 },
      experienceScore: { type: Number, default: 0 },
      educationScore: { type: Number, default: 0 },
      projectScore: { type: Number, default: 0 },
      matchingReasons: [{ type: String }],
      recommendations: [{ type: String }],
      summary: { type: String, default: '' },
      engineVersion: { type: Number, default: 2 },
    },
    callLogs: [
      {
        callId: { type: String },
        status: { type: String, default: 'initiated' },
        timestamp: { type: Date, default: Date.now },
        transcript: { type: String, default: '' },
        recordingUrl: { type: String, default: '' },
        sentiment: { type: String, default: 'neutral' },
        notes: { type: String, default: '' },
      },
    ],
    interviewDetails: {
      scheduledDate: { type: Date },
      meetingLink: { type: String, default: '' },
      interviewer: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate candidate applications to the same job
applicationSchema.index({ jobId: 1, candidateId: 1 }, { unique: true });

const Application = mongoose.model('Application', applicationSchema);

module.exports = Application;
