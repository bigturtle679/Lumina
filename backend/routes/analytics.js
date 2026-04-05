// Analytics Routes
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getOverview,
  getStudyHours,
  getSubjectProgress,
  getPreparedness,
  aiChat
} = require('../controllers/analyticsController');

router.use(verifyToken);

// GET /api/analytics/overview
router.get('/overview', getOverview);

// GET /api/analytics/study-hours
router.get('/study-hours', getStudyHours);

// GET /api/analytics/subject-progress
router.get('/subject-progress', getSubjectProgress);

// POST /api/analytics/preparedness
router.post('/preparedness', getPreparedness);

// POST /api/analytics/ai-chat
router.post('/ai-chat', aiChat);

module.exports = router;
