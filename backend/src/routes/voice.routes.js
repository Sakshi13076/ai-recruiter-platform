const express = require('express');
const router = express.Router();
const { triggerVoiceCall, handleVoiceWebhook } = require('../controllers/voiceController');
const { protect, authorize } = require('../middleware/auth');

router.post('/call', protect, authorize('recruiter'), triggerVoiceCall);
router.post('/webhook', handleVoiceWebhook);

module.exports = router;
