// Planner Page - Subject management and schedule generation
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Sidebar from '../components/Sidebar.jsx';
import GlassCard from '../components/GlassCard.jsx';
import { plannerAPI } from '../api/index.js';
import { HiPlus, HiTrash, HiCalendar, HiLightningBolt, HiRefresh, HiCheck, HiX } from 'react-icons/hi';

const DIFFICULTIES = ['easy', 'medium', 'hard'];
const DIFF_COLORS = { easy: 'badge-success', medium: 'badge-warning', hard: 'badge-error' };

export default function Planner() {
  const [subjects, setSubjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [schedule, setSchedule] = useState([]);
  const [activeTab, setActiveTab] = useState('subjects'); // subjects | tasks | schedule | backlog
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [notification, setNotification] = useState(null);

  const [newSubject, setNewSubject] = useState({
    name: '', difficulty: 'medium', exam_date: '', hours_per_day: 3,
    topics: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [subjRes, taskRes] = await Promise.all([
        plannerAPI.getSubjects(),
        plannerAPI.getTasks()
      ]);
      setSubjects(subjRes.data.subjects);
      setTasks(taskRes.data.tasks);
    } catch (err) {
      showNotif('Failed to load data', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showNotif = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3500);
  };

  const handleAddSubject = async (e) => {
    e.preventDefault();
    try {
      const res = await plannerAPI.createSubject({
        name: newSubject.name,
        difficulty: newSubject.difficulty,
        exam_date: newSubject.exam_date,
        hours_per_day: Number(newSubject.hours_per_day)
      });
      setSubjects(prev => [...prev, res.data.subject]);
      setNewSubject({ name: '', difficulty: 'medium', exam_date: '', hours_per_day: 3, topics: '' });
      setShowAddForm(false);
      showNotif('Subject added!');
    } catch (err) {
      showNotif(err.response?.data?.message || 'Failed to add subject', 'error');
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!confirm('Delete this subject and all related tasks?')) return;
    try {
      await plannerAPI.deleteSubject(id);
      setSubjects(prev => prev.filter(s => s.id !== id));
      showNotif('Subject deleted');
    } catch {
      showNotif('Failed to delete subject', 'error');
    }
  };

  const handleGenerateSchedule = async () => {
    if (subjects.length === 0) {
      return showNotif('Add at least one subject first!', 'error');
    }
    setGenerating(true);
    try {
      const payload = {
        subjects: subjects.map(s => ({
          id: s.id,
          name: s.name,
          difficulty: s.difficulty,
          exam_date: s.exam_date,
          hours_per_day: s.hours_per_day,
          topics: []
        })),
        hours_per_day: Math.max(...subjects.map(s => s.hours_per_day || 3))
      };
      const res = await plannerAPI.generateSchedule(payload);
      setSchedule(res.data.schedule);
      setActiveTab('schedule');
      showNotif(`Schedule generated! ${res.data.schedule.length} days planned.`);
      await fetchData(); // refresh tasks
    } catch (err) {
      showNotif(err.response?.data?.message || 'Generation failed. Is Python AI service running?', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleBacklogRecovery = async () => {
    setRecovering(true);
    try {
      const res = await plannerAPI.backlogRecovery({ hours_per_day: 4 });
      setSchedule(res.data.recovered_schedule || []);
      setActiveTab('backlog');
      showNotif(res.data.message || 'Recovery plan ready!');
    } catch (err) {
      showNotif(err.response?.data?.message || 'Recovery failed', 'error');
    } finally {
      setRecovering(false);
    }
  };

  const handleTaskStatus = async (taskId, status) => {
    try {
      await plannerAPI.updateTaskStatus(taskId, status);
      setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status } : t));
      showNotif(`Task marked as ${status}`);
    } catch {
      showNotif('Failed to update task', 'error');
    }
  };

  const tabs = [
    { id: 'subjects', label: 'Subjects' },
    { id: 'tasks', label: 'Tasks' },
    { id: 'schedule', label: 'Schedule' },
    { id: 'backlog', label: 'Backlog Recovery' },
  ];

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 relative z-10" style={{ background: '#070B14', minHeight: '100vh' }}>
        {/* Notification */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, y: -40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }}
              className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg flex items-center gap-2 text-sm font-medium ${
                notification.type === 'error'
                  ? 'bg-rose-500/90 text-white'
                  : 'bg-emerald-500/90 text-white'
              }`}
            >
              {notification.type === 'error' ? <HiX /> : <HiCheck />}
              {notification.msg}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold gradient-text">Study Planner</h1>
              <p className="text-text-secondary mt-1">Manage subjects and generate AI-powered schedules</p>
            </div>
            <div className="flex gap-3">
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={handleBacklogRecovery} disabled={recovering}
                className="btn-ghost flex items-center gap-2 text-sm"
                id="backlog-btn"
              >
                {recovering ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <HiRefresh />}
                Backlog Recovery
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                onClick={handleGenerateSchedule} disabled={generating}
                className="btn-gradient flex items-center gap-2 text-sm"
                id="generate-btn"
              >
                {generating ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <HiLightningBolt />}
                Generate Schedule
              </motion.button>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 flex-wrap">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? 'text-white'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
              style={activeTab === tab.id ? {
                background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(79,70,229,0.25))',
                border: '1px solid rgba(124,58,237,0.25)',
                boxShadow: '0 0 16px rgba(124,58,237,0.12)'
              } : {
                background: '#111827',                      
                border: '1px solid rgba(255,255,255,0.06)'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {/* ── SUBJECTS TAB ── */}
          {activeTab === 'subjects' && (
            <motion.div key="subjects" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className="flex justify-between items-center mb-4">
                <p className="text-text-secondary text-sm">{subjects.length} subject(s) added</p>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="btn-gradient flex items-center gap-2 text-sm py-2"
                  id="add-subject-btn">
                  <HiPlus /> Add Subject
                </motion.button>
              </div>

              {/* Add Form */}
              <AnimatePresence>
                {showAddForm && (
                  <motion.form
                    initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    onSubmit={handleAddSubject}
                    className="glass-card p-6 mb-6 overflow-hidden"
                  >
                    <h3 className="text-text-primary font-semibold mb-4">New Subject</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-text-secondary text-sm mb-1 block">Subject Name</label>
                        <input className="input-field" placeholder="e.g., Mathematics" required
                          value={newSubject.name} onChange={e => setNewSubject(p => ({ ...p, name: e.target.value }))} id="subject-name" />
                      </div>
                      <div>
                        <label className="text-text-secondary text-sm mb-1 block">Difficulty</label>
                        <select className="input-field" value={newSubject.difficulty}
                          onChange={e => setNewSubject(p => ({ ...p, difficulty: e.target.value }))} id="subject-difficulty">
                          {DIFFICULTIES.map(d => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-text-secondary text-sm mb-1 block">Exam Date</label>
                        <input type="date" className="input-field" required
                          value={newSubject.exam_date} onChange={e => setNewSubject(p => ({ ...p, exam_date: e.target.value }))} id="exam-date" />
                      </div>
                      <div>
                        <label className="text-text-secondary text-sm mb-1 block">Hours per Day</label>
                        <input type="number" className="input-field" min={1} max={12} step={0.5}
                          value={newSubject.hours_per_day} onChange={e => setNewSubject(p => ({ ...p, hours_per_day: e.target.value }))} id="hours-per-day" />
                      </div>
                    </div>
                    <div className="flex gap-3 mt-4">
                      <motion.button type="submit" whileTap={{ scale: 0.97 }} className="btn-gradient py-2 px-5 text-sm" id="save-subject">
                        Save Subject
                      </motion.button>
                      <button type="button" onClick={() => setShowAddForm(false)} className="btn-ghost py-2 px-5 text-sm">Cancel</button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Subjects Grid */}
              {loading ? <div className="flex justify-center py-12"><div className="spinner" style={{ width: 32, height: 32 }} /></div> :
                subjects.length === 0 ? (
                  <GlassCard hover={false}>
                    <div className="text-center py-12">
                      <HiCalendar className="text-5xl text-text-muted mx-auto mb-3" />
                      <p className="text-text-secondary">No subjects yet. Add your first subject above!</p>
                    </div>
                  </GlassCard>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {subjects.map((s, i) => {
                      const daysLeft = Math.ceil((new Date(s.exam_date) - new Date()) / (1000 * 60 * 60 * 24));
                      return (
                        <GlassCard key={s.id} delay={i * 0.05}>
                          <div className="flex items-start justify-between mb-3">
                            <h3 className="text-text-primary font-semibold text-lg">{s.name}</h3>
                            <button onClick={() => handleDeleteSubject(s.id)}
                              className="text-text-muted hover:text-rose-400 transition-colors p-1">
                              <HiTrash />
                            </button>
                          </div>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-text-muted text-xs">Difficulty</span>
                              <span className={`badge ${DIFF_COLORS[s.difficulty]}`}>{s.difficulty}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-text-muted text-xs">Exam Date</span>
                              <span className="text-text-secondary text-sm">{new Date(s.exam_date).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-text-muted text-xs">Days Left</span>
                              <span className={`text-sm font-semibold ${daysLeft <= 3 ? 'text-rose-400' : daysLeft <= 7 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                {daysLeft > 0 ? `${daysLeft} days` : 'Exam Passed'}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="text-text-muted text-xs">Hours/Day</span>
                              <span className="text-text-secondary text-sm">{s.hours_per_day}h</span>
                            </div>
                          </div>
                        </GlassCard>
                      );
                    })}
                  </div>
                )}
            </motion.div>
          )}

          {/* ── TASKS TAB ── */}
          {activeTab === 'tasks' && (
            <motion.div key="tasks" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {tasks.length === 0 ? (
                <GlassCard hover={false}>
                  <div className="text-center py-12">
                    <p className="text-text-secondary mb-2">No tasks yet.</p>
                    <button onClick={handleGenerateSchedule} className="text-accent-indigo text-sm hover:text-accent-violet">
                      Generate a schedule →
                    </button>
                  </div>
                </GlassCard>
              ) : (
                <div className="space-y-3">
                  {tasks.map((task, i) => (
                    <motion.div key={task.id}
                      initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="glass-card p-4 flex items-center gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-text-primary font-medium text-sm truncate">{task.topic}</p>
                        <p className="text-text-muted text-xs">{task.subject_name} · Due {new Date(task.deadline).toLocaleDateString()}</p>
                      </div>
                      <span className={`badge ${DIFF_COLORS[task.difficulty] || 'badge-info'} flex-shrink-0`}>{task.difficulty}</span>
                      <select
                        value={task.status}
                        onChange={e => handleTaskStatus(task.id, e.target.value)}
                        className="text-xs px-3 py-1.5 rounded-lg border text-text-secondary outline-none transition-colors"
                        style={{ background: 'rgba(11,15,25,0.9)', borderColor: 'rgba(31,41,55,0.7)', color: '#9CA3AF' }}
                      >
                        {['pending', 'completed', 'missed', 'revision', 'mock_test', 'buffer'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── SCHEDULE TAB ── */}
          {activeTab === 'schedule' && (
            <motion.div key="schedule" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {schedule.length === 0 ? (
                <GlassCard hover={false}>
                  <div className="text-center py-12">
                    <HiLightningBolt className="text-5xl text-accent-indigo mx-auto mb-3" />
                    <p className="text-text-secondary mb-2">No schedule generated yet.</p>
                    <button onClick={handleGenerateSchedule} className="btn-gradient text-sm py-2 px-5">Generate Schedule</button>
                  </div>
                </GlassCard>
              ) : (
                <div className="space-y-4">
                  {schedule.map((day, i) => (
                    <GlassCard key={i} delay={i * 0.02} hover={false}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                          style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)', color: 'white' }}>
                          {i + 1}
                        </div>
                        <div>
                          <p className="text-text-primary font-semibold text-sm">{day.day_label}</p>
                          <p className="text-text-muted text-xs">{day.total_hours}h total</p>
                        </div>
                      </div>
                      <div className="space-y-2">
                        {day.tasks.map((task, j) => (
                          <div key={j} className="flex items-center gap-3 py-2 px-3 rounded-lg"
                            style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)' }}>
                            <span className={`badge flex-shrink-0 ${
                              task.type === 'revision' ? 'badge-purple' :
                              task.type === 'mock_test' ? 'badge-warning' :
                              task.type === 'buffer' ? 'badge-info' : 'badge-success'
                            }`}>{task.type}</span>
                            <span className="text-text-secondary text-sm flex-1">{task.topic}</span>
                            <span className="text-text-muted text-xs">{task.duration_hours}h</span>
                          </div>
                        ))}
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* ── BACKLOG TAB ── */}
          {activeTab === 'backlog' && (
            <motion.div key="backlog" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {schedule.length === 0 ? (
                <GlassCard hover={false}>
                  <div className="text-center py-12">
                    <HiRefresh className="text-5xl text-accent-violet mx-auto mb-3" />
                    <p className="text-text-secondary mb-2">Click "Backlog Recovery" to redistribute missed tasks.</p>
                  </div>
                </GlassCard>
              ) : (
                <div className="space-y-4">
                  <div className="glass-card p-4 mb-4">
                    <p className="text-emerald-400 font-medium">✅ Recovery plan ready! Follow this updated schedule to get back on track.</p>
                  </div>
                  {schedule.map((day, i) => (
                    <GlassCard key={i} delay={i * 0.02} hover={false}
                      className={day.is_recovery_day ? 'border-rose-500/20' : ''}>
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold"
                          style={{ background: day.is_recovery_day ? 'linear-gradient(135deg, #f43f5e, #f59e0b)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: 'white' }}>
                          {i + 1}
                        </div>
                        <div>
                          <p className="text-text-primary font-semibold text-sm">
                            {day.date} {day.is_recovery_day && <span className="badge badge-error ml-2">Recovery Day</span>}
                          </p>
                          <p className="text-text-muted text-xs">{day.total_hours}h</p>
                        </div>
                      </div>
                      {day.tasks.map((task, j) => (
                        <div key={j} className="text-text-secondary text-sm py-1">{task.topic || task.subject_name}</div>
                      ))}
                    </GlassCard>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
