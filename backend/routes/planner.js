// Planner Routes
const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const {
  getSubjects, createSubject, deleteSubject,
  getTasks, getTodayTasks, updateTaskStatus,
  addStudyLog,
  generateSchedule, backlogRecovery
} = require('../controllers/plannerController');

// All planner routes are protected
router.use(verifyToken);

// Subjects
router.get('/subjects', getSubjects);
router.post('/subjects', createSubject);
router.delete('/subjects/:id', deleteSubject);

// Tasks
router.get('/tasks', getTasks);
router.get('/tasks/today', getTodayTasks);
router.patch('/tasks/:id/status', updateTaskStatus);

// Study Logs
router.post('/logs', addStudyLog);

// Schedule
router.post('/generate-schedule', generateSchedule);
router.post('/backlog-recovery', backlogRecovery);

module.exports = router;
