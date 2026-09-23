const express = require('express');
const router = express.Router();
const { scheduleInterview, getInterviews } = require('../controllers/interviewController');
const { protect, authorize } = require('../middleware/auth');

router.post('/schedule', protect, authorize('recruiter'), scheduleInterview);
router.get('/', protect, getInterviews);

module.exports = router;
