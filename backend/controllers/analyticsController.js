// Analytics Controller - using sql.js helpers
const axios = require('axios');
const { getRow, getAllRows } = require('../db/database');

const PYTHON_API = process.env.PYTHON_API_URL || 'http://localhost:8000';

// @route GET /api/analytics/overview
const getOverview = (req, res) => {
  try {
    const userId = req.user.id;

    const totalTasks = getRow('SELECT COUNT(*) as count FROM tasks WHERE user_id = ?', [userId])?.count || 0;
    const completedTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'completed'", [userId])?.count || 0;
    const missedTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'missed'", [userId])?.count || 0;
    const pendingTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'pending'", [userId])?.count || 0;

    const totalHours = getRow('SELECT SUM(hours) as total FROM study_logs WHERE user_id = ?', [userId])?.total || 0;
    const today = new Date().toISOString().split('T')[0];
    const todayHours = getRow('SELECT SUM(hours) as total FROM study_logs WHERE user_id = ? AND date = ?', [userId, today])?.total || 0;

    const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    const upcomingExams = getAllRows(
      "SELECT name, exam_date, difficulty FROM subjects WHERE user_id = ? AND exam_date >= ? ORDER BY exam_date ASC LIMIT 5",
      [userId, today]
    );

    res.json({
      success: true,
      overview: {
        totalTasks: Number(totalTasks),
        completedTasks: Number(completedTasks),
        missedTasks: Number(missedTasks),
        pendingTasks: Number(pendingTasks),
        totalHours: parseFloat(Number(totalHours).toFixed(2)),
        todayHours: parseFloat(Number(todayHours).toFixed(2)),
        completionPct,
        upcomingExams
      }
    });
  } catch (error) {
    console.error('getOverview error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch analytics.' });
  }
};

// @route GET /api/analytics/study-hours
const getStudyHours = (req, res) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const hours = getAllRows(
      'SELECT date, SUM(hours) as total_hours FROM study_logs WHERE user_id = ? AND date >= ? GROUP BY date ORDER BY date ASC',
      [req.user.id, thirtyDaysAgo]
    );
    res.json({ success: true, studyHours: hours });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch study hours.' });
  }
};

// @route GET /api/analytics/subject-progress
const getSubjectProgress = (req, res) => {
  try {
    const subjects = getAllRows('SELECT id, name FROM subjects WHERE user_id = ?', [req.user.id]);
    const progress = subjects.map(s => {
      const total = getRow('SELECT COUNT(*) as count FROM tasks WHERE subject_id = ?', [s.id])?.count || 0;
      const completed = getRow("SELECT COUNT(*) as count FROM tasks WHERE subject_id = ? AND status = 'completed'", [s.id])?.count || 0;
      const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
      return { subject: s.name, total: Number(total), completed: Number(completed), pct };
    });
    res.json({ success: true, progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch subject progress.' });
  }
};

// @route POST /api/analytics/preparedness
const getPreparedness = async (req, res) => {
  try {
    const userId = req.user.id;
    const totalTasks = getRow('SELECT COUNT(*) as count FROM tasks WHERE user_id = ?', [userId])?.count || 0;
    const completedTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND status = 'completed'", [userId])?.count || 0;
    const totalHours = getRow('SELECT SUM(hours) as total FROM study_logs WHERE user_id = ?', [userId])?.total || 0;
    const revisionTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND task_type = 'revision' AND status = 'completed'", [userId])?.count || 0;
    const testTasks = getRow("SELECT COUNT(*) as count FROM tasks WHERE user_id = ? AND task_type = 'mock_test' AND status = 'completed'", [userId])?.count || 0;

    const completionPct = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    const response = await axios.post(`${PYTHON_API}/preparedness-score`, {
      study_hours: parseFloat(Number(totalHours).toFixed(2)),
      completion_pct: parseFloat(completionPct.toFixed(2)),
      revision_count: Number(revisionTasks),
      test_scores: Number(testTasks) * 10
    });

    res.json({ success: true, ...response.data });
  } catch (error) {
    if (error.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service unavailable.' });
    res.status(500).json({ success: false, message: 'Failed to compute preparedness score.' });
  }
};

// @route POST /api/analytics/ai-chat
const aiChat = async (req, res) => {
  try {
    const { message, history } = req.body;
    if (!message) return res.status(400).json({ success: false, message: 'Message is required.' });
    const response = await axios.post(`${PYTHON_API}/ai-chat`, { message, history: history || [] });
    res.json({ success: true, ...response.data });
  } catch (error) {
    if (error.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service unavailable. Please start the Python server.' });
    res.status(500).json({ success: false, message: 'Failed to get AI response.' });
  }
};

module.exports = { getOverview, getStudyHours, getSubjectProgress, getPreparedness, aiChat };
