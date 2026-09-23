const express = require('express');
const router = express.Router();
const {
  getCandidateProfile,
  updateCandidateProfile,
  uploadCandidateResume,
} = require('../controllers/candidateController');
const { protect, authorize } = require('../middleware/auth');
const { uploadResume } = require('../middleware/fileUpload');

router.get('/profile', protect, authorize('candidate'), getCandidateProfile);
router.put('/profile', protect, authorize('candidate'), updateCandidateProfile);
router.post(
  '/resume',
  protect,
  authorize('candidate'),
  uploadResume.single('resume'),
  uploadCandidateResume
);

module.exports = router;
