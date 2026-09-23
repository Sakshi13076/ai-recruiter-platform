const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const { checkAIHealth } = require('../services/aiService');

// Main backend health check
router.get('/health', async (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  res.json({
    status: 'ok',
    service: 'backend-api',
    timestamp: new Date().toISOString(),
    database: dbStatus,
  });
});

// Proxy route to check AI service status
router.get('/ai-health', async (req, res) => {
  const result = await checkAIHealth();
  if (result.connected) {
    res.json({
      status: 'ok',
      service: 'backend-to-ai-proxy',
      aiService: result.data,
    });
  } else {
    res.status(503).json({
      status: 'error',
      service: 'backend-to-ai-proxy',
      message: 'AI Service unreachable',
      details: result.error,
    });
  }
});

module.exports = router;
