const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema(
  {
    recruiterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Please provide job title'],
      trim: true,
    },
    companyName: {
      type: String,
      default: '',
    },
    department: {
      type: String,
      default: 'Engineering',
    },
    location: {
      type: String,
      required: [true, 'Please provide job location'],
    },
    employmentType: {
      type: String,
      enum: ['Full-time', 'Part-time', 'Contract', 'Remote', 'Hybrid'],
      default: 'Full-time',
    },
    salaryRange: {
      type: String,
      default: 'Negotiable',
    },
    description: {
      type: String,
      required: [true, 'Please provide job description'],
    },
    requiredSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    experienceYears: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['open', 'closed'],
      default: 'open',
    },
  },
  {
    timestamps: true,
  }
);

const Job = mongoose.model('Job', jobSchema);

module.exports = Job;
