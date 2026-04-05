// Dashboard Page - Main overview with stats and charts
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar.jsx';
import GlassCard, { StatCard } from '../components/GlassCard.jsx';
import { analyticsAPI, plannerAPI } from '../api/index.js';
import { useAuth } from '../App.jsx';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale,
  BarElement, PointElement, LineElement, Filler
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';
import { HiClipboardList, HiCheckCircle, HiClock, HiTrendingUp, HiCalendar, HiLightningBolt } from 'react-icons/hi';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

const chartDefaults = {
  plugins: {
    legend: { labels: { color: '#64748B', font: { family: 'Inter', size: 11 }, padding: 14 } },
    tooltip: {
      backgroundColor: '#111827',
      titleColor: '#E5E7EB',
      bodyColor: '#94A3B8',
      borderColor: 'rgba(255,255,255,0.08)',
      borderWidth: 1,
      cornerRadius: 10,
      padding: 10,
    }
  }
};

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [studyHours, setStudyHours] = useState([]);
  const [todayTasks, setTodayTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ovRes, hoursRes, todayRes] = await Promise.all([
          analyticsAPI.getOverview(),
          analyticsAPI.getStudyHours(),
          plannerAPI.getTodayTasks()
        ]);
        setOverview(ovRes.data.overview);
        setStudyHours(hoursRes.data.studyHours);
        setTodayTasks(todayRes.data.tasks);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const doughnutData = {
    labels: ['Completed', 'Pending', 'Missed'],
    datasets: [{
      data: [
        overview?.completedTasks || 0,
        overview?.pendingTasks || 0,
        overview?.missedTasks || 0
      ],
      backgroundColor: ['rgba(16,185,129,0.75)', 'rgba(124,58,237,0.75)', 'rgba(244,63,94,0.75)'],
      borderColor: ['#10b981', '#7C3AED', '#f43f5e'],
      borderWidth: 2,
      hoverBorderWidth: 3,
      borderRadius: 4,
    }]
  };

  // Last 7 days of hours for bar chart
  const last7 = studyHours.slice(-7);
  const barData = {
    labels: last7.map(d => new Date(d.date).toLocaleDateString('en', { weekday: 'short' })),
    datasets: [{
      label: 'Study Hours',
      data: last7.map(d => parseFloat(d.total_hours)),
      backgroundColor: (ctx) => {
        const canvas = ctx.chart.ctx;
        const gradient = canvas.createLinearGradient(0, 0, 0, 200);
        gradient.addColorStop(0, 'rgba(124,58,237,0.85)');
        gradient.addColorStop(1, 'rgba(79,70,229,0.25)');
        return gradient;
      },
      borderColor: '#7C3AED',
      borderWidth: 2,
      borderRadius: 10,
      borderSkipped: false,
    }]
  };

  const barOptions = {
    ...chartDefaults,
    scales: {
      x: { ticks: { color: '#374151', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false } },
      y: { ticks: { color: '#374151', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false }, beginAtZero: true }
    }
  };

  const statusColors = {
    pending: 'badge-info',
    completed: 'badge-success',
    missed: 'badge-error',
    revision: 'badge-purple',
    mock_test: 'badge-warning',
    buffer: 'badge-info'
  };

  const greetingHour = new Date().getHours();
  const greeting = greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 relative z-10" style={{ background: '#070B14', minHeight: '100vh' }}>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-text-primary">
            {greeting}, <span className="gradient-text">{user?.name?.split(' ')[0]} 👋</span>
          </h1>
          <p className="text-text-secondary mt-1">Here's your study overview for today</p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="spinner mx-auto mb-3" style={{ width: 36, height: 36 }} />
              <p className="text-text-secondary">Loading your dashboard...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
              <StatCard icon={HiClipboardList} label="Total Tasks" value={overview?.totalTasks || 0}
                color="#6366f1" delay={0} />
              <StatCard icon={HiCheckCircle} label="Completed" value={overview?.completedTasks || 0}
                color="#10b981" delay={0.1} />
              <StatCard icon={HiClock} label="Study Hours" value={`${overview?.totalHours || 0}h`}
                color="#f59e0b" delay={0.2} />
              <StatCard icon={HiTrendingUp} label="Completion %" value={`${overview?.completionPct || 0}%`}
                color="#8b5cf6" delay={0.3} />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
              {/* Doughnut Chart */}
              <GlassCard delay={0.2} hover={false}>
                <h3 className="text-text-primary font-semibold mb-4 flex items-center gap-2">
                  <HiTrendingUp className="text-accent-indigo" /> Task Distribution
                </h3>
                <div className="flex justify-center" style={{ height: 200 }}>
                  <Doughnut data={doughnutData} options={{ ...chartDefaults, maintainAspectRatio: false }} />
                </div>
              </GlassCard>

              {/* Bar Chart */}
              <GlassCard className="xl:col-span-2" delay={0.3} hover={false}>
                <h3 className="text-text-primary font-semibold mb-4 flex items-center gap-2">
                  <HiClock className="text-accent-amber" /> Study Hours (Last 7 Days)
                </h3>
                <div style={{ height: 200 }}>
                  <Bar data={barData} options={{ ...barOptions, maintainAspectRatio: false }} />
                </div>
              </GlassCard>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {/* Today's Tasks */}
              <GlassCard delay={0.4} hover={false}>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-text-primary font-semibold flex items-center gap-2">
                    <HiCalendar className="text-accent-indigo" /> Today's Tasks
                  </h3>
                  <Link to="/planner" className="text-accent-indigo text-sm hover:text-accent-violet transition-colors">
                    View All →
                  </Link>
                </div>
                {todayTasks.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-text-muted text-sm">No tasks for today.</p>
                    <Link to="/planner" className="text-accent-indigo text-sm mt-2 block">
                      Generate a schedule →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {todayTasks.slice(0, 6).map((task, i) => (
                      <motion.div key={task.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex items-center gap-3 p-3 rounded-xl transition-all duration-200"
                        style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)' }}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-text-primary text-sm font-medium truncate">{task.topic}</p>
                          <p className="text-text-muted text-xs">{task.subject_name}</p>
                        </div>
                        <span className={`badge ${statusColors[task.status] || 'badge-info'}`}>
                          {task.status}
                        </span>
                      </motion.div>
                    ))}
                  </div>
                )}
              </GlassCard>

              {/* Upcoming Exams */}
              <GlassCard delay={0.5} hover={false}>
                <h3 className="text-text-primary font-semibold mb-4 flex items-center gap-2">
                  <HiLightningBolt className="text-accent-amber" /> Upcoming Exams
                </h3>
                {(!overview?.upcomingExams || overview.upcomingExams.length === 0) ? (
                  <div className="text-center py-8">
                    <p className="text-text-muted text-sm">No upcoming exams.</p>
                    <Link to="/planner" className="text-accent-indigo text-sm mt-2 block">
                      Add subjects →
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {overview.upcomingExams.map((exam, i) => {
                      const daysLeft = Math.ceil((new Date(exam.exam_date) - new Date()) / (1000 * 60 * 60 * 24));
                      const urgency = daysLeft <= 3 ? 'text-rose-400' : daysLeft <= 7 ? 'text-amber-400' : 'text-emerald-400';
                      return (
                        <motion.div key={i}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.05 }}
                          className="flex items-center gap-3 p-3 rounded-xl transition-all duration-200"
                          style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)' }}
                        >
                          <div className="flex-1 min-w-0">
                            <p className="text-text-primary text-sm font-medium">{exam.name}</p>
                            <p className="text-text-muted text-xs">{new Date(exam.exam_date).toLocaleDateString()}</p>
                          </div>
                          <span className={`text-sm font-semibold ${urgency}`}>{daysLeft}d</span>
                          <span className={`badge ${exam.difficulty === 'hard' ? 'badge-error' : exam.difficulty === 'medium' ? 'badge-warning' : 'badge-success'}`}>
                            {exam.difficulty}
                          </span>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </GlassCard>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
