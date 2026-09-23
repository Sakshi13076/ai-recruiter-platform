const express = require('express');
const router = express.Router();
const { registerUser, loginUser, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const {
  registerValidationRules,
  loginValidationRules,
  validate,
} = require('../validators/authValidator');

router.post('/register', registerValidationRules, validate, registerUser);
router.post('/login', loginValidationRules, validate, loginUser);
router.get('/me', protect, getMe);

module.exports = router;
