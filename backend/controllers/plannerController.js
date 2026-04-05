// Planner Controller - using sql.js helpers
const axios = require('axios');
const { runStatement, getRow, getAllRows, getLastInsertId } = require('../db/database');

const PYTHON_API = process.env.PYTHON_API_URL || 'http://localhost:8000';

// ─── SUBJECTS ───────────────────────────────────────────────

const getSubjects = (req, res) => {
  try {
    const subjects = getAllRows('SELECT * FROM subjects WHERE user_id = ? ORDER BY exam_date ASC', [req.user.id]);
    res.json({ success: true, subjects });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch subjects.' });
  }
};

const createSubject = (req, res) => {
  try {
    const { name, difficulty, exam_date, hours_per_day } = req.body;
    if (!name || !exam_date)
      return res.status(400).json({ success: false, message: 'Subject name and exam date are required.' });
    runStatement(
      'INSERT INTO subjects (user_id, name, difficulty, exam_date, hours_per_day) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, name, difficulty || 'medium', exam_date, hours_per_day || 2]
    );
    const id = getLastInsertId();
    const subject = getRow('SELECT * FROM subjects WHERE id = ?', [id]);
    res.status(201).json({ success: true, subject });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to create subject.' });
  }
};

const deleteSubject = (req, res) => {
  try {
    const subject = getRow('SELECT id FROM subjects WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!subject) return res.status(404).json({ success: false, message: 'Subject not found.' });
    runStatement('DELETE FROM subjects WHERE id = ?', [req.params.id]);
    res.json({ success: true, message: 'Subject deleted.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to delete subject.' });
  }
};

// ─── TASKS ───────────────────────────────────────────────────

const getTasks = (req, res) => {
  try {
    const tasks = getAllRows(`
      SELECT t.id, t.subject_id, t.user_id, t.topic, t.deadline, t.status, t.task_type, t.created_at,
             s.name as subject_name, s.difficulty, s.exam_date
      FROM tasks t
      JOIN subjects s ON t.subject_id = s.id
      WHERE t.user_id = ?
      ORDER BY t.deadline ASC
    `, [req.user.id]);
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch tasks.' });
  }
};

const getTodayTasks = (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const tasks = getAllRows(`
      SELECT t.id, t.topic, t.status, t.task_type, t.deadline,
             s.name as subject_name, s.difficulty
      FROM tasks t
      JOIN subjects s ON t.subject_id = s.id
      WHERE t.user_id = ? AND t.deadline = ?
      ORDER BY t.task_type ASC
    `, [req.user.id, today]);
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch today tasks.' });
  }
};

const updateTaskStatus = (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['pending', 'completed', 'missed', 'revision', 'mock_test', 'buffer'];
    if (!valid.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    const task = getRow('SELECT id FROM tasks WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!task) return res.status(404).json({ success: false, message: 'Task not found.' });
    runStatement('UPDATE tasks SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ success: true, message: 'Task status updated.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update task.' });
  }
};

// ─── STUDY LOGS ──────────────────────────────────────────────

const addStudyLog = (req, res) => {
  try {
    const { task_id, hours, date, notes } = req.body;
    if (!task_id || !hours || !date)
      return res.status(400).json({ success: false, message: 'task_id, hours, and date are required.' });
    runStatement('INSERT INTO study_logs (task_id, user_id, hours, date, notes) VALUES (?, ?, ?, ?, ?)',
      [task_id, req.user.id, hours, date, notes || null]);
    const id = getLastInsertId();
    res.status(201).json({ success: true, logId: id, message: 'Study log added.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to add study log.' });
  }
};

// ─── SCHEDULE GENERATION ─────────────────────────────────────

const generateSchedule = async (req, res) => {
  try {
    const { subjects, hours_per_day } = req.body;
    if (!subjects || !Array.isArray(subjects) || subjects.length === 0)
      return res.status(400).json({ success: false, message: 'Subjects array is required.' });

    const response = await axios.post(`${PYTHON_API}/generate-schedule`, {
      subjects,
      hours_per_day: hours_per_day || 4
    });
    const schedule = response.data.schedule;

    // Delete old pending tasks for these subjects
    const subjectIds = subjects.map(s => s.id).filter(Boolean);
    subjectIds.forEach(sid => {
      runStatement("DELETE FROM tasks WHERE user_id = ? AND subject_id = ? AND status = 'pending'", [req.user.id, sid]);
    });

    // Save generated tasks
    schedule.forEach(day => {
      day.tasks.forEach(item => {
        const subj = subjects.find(s => s.name === item.subject);
        if (subj?.id) {
          runStatement(
            'INSERT INTO tasks (subject_id, user_id, topic, deadline, status, task_type) VALUES (?, ?, ?, ?, ?, ?)',
            [subj.id, req.user.id, item.topic, day.date, 'pending', item.type || 'study']
          );
        }
      });
    });

    res.json({ success: true, schedule, message: 'Schedule generated and saved.' });
  } catch (error) {
    console.error('generateSchedule error:', error.message);
    if (error.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service unavailable. Please start the Python server.' });
    res.status(500).json({ success: false, message: 'Failed to generate schedule.' });
  }
};

const backlogRecovery = async (req, res) => {
  try {
    const missed = getAllRows(`
      SELECT t.id, t.topic, t.status,
             s.name as subject_name, s.exam_date
      FROM tasks t
      JOIN subjects s ON t.subject_id = s.id
      WHERE t.user_id = ? AND t.status = 'missed'
    `, [req.user.id]);

    const pending = getAllRows(`
      SELECT t.id, t.topic, t.status, t.task_type,
             s.name as subject_name, s.exam_date
      FROM tasks t
      JOIN subjects s ON t.subject_id = s.id
      WHERE t.user_id = ? AND t.status = 'pending'
      ORDER BY t.deadline ASC
    `, [req.user.id]);

    const response = await axios.post(`${PYTHON_API}/backlog-recovery`, {
      missed_tasks: missed,
      pending_tasks: pending,
      hours_per_day: req.body.hours_per_day || 4
    });

    res.json({ success: true, ...response.data });
  } catch (error) {
    if (error.code === 'ECONNREFUSED')
      return res.status(503).json({ success: false, message: 'AI service unavailable.' });
    res.status(500).json({ success: false, message: 'Failed to recover backlog.' });
  }
};

module.exports = {
  getSubjects, createSubject, deleteSubject,
  getTasks, getTodayTasks, updateTaskStatus,
  addStudyLog, generateSchedule, backlogRecovery
};
