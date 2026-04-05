// Analytics Page - Charts, preparedness score, and ML insights
import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Sidebar from '../components/Sidebar.jsx';
import GlassCard from '../components/GlassCard.jsx';
import { analyticsAPI } from '../api/index.js';
import {
  Chart as ChartJS, ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler
} from 'chart.js';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { HiTrendingUp, HiChartBar, HiLightningBolt, HiRefresh } from 'react-icons/hi';

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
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
  },
  scales: {
    x: { ticks: { color: '#374151', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false } },
    y: { ticks: { color: '#374151', font: { family: 'Inter', size: 11 } }, grid: { color: 'rgba(255,255,255,0.03)', drawBorder: false } }
  }
};

function ReadinessGauge({ score, label }) {
  const color = score >= 85 ? '#10b981' : score >= 70 ? '#7C3AED' : score >= 55 ? '#f59e0b' : '#f43f5e';
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-40 h-40 mb-4">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(31,41,55,0.8)" strokeWidth="12" />
          <circle cx="60" cy="60" r="50" fill="none" stroke={color} strokeWidth="12"
            strokeDasharray={`${(score / 100) * 314} 314`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 1.5s ease-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold" style={{ color }}>{score.toFixed(0)}%</span>
          <span className="text-xs text-text-muted">readiness</span>
        </div>
      </div>
      <span className="font-semibold text-lg" style={{ color }}>{label}</span>
    </div>
  );
}

export default function Analytics() {
  const [overview, setOverview] = useState(null);
  const [hours, setHours] = useState([]);
  const [progress, setProgress] = useState([]);
  const [preparedness, setPreparedness] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingPrep, setLoadingPrep] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [ovRes, hrRes, prRes] = await Promise.all([
        analyticsAPI.getOverview(),
        analyticsAPI.getStudyHours(),
        analyticsAPI.getSubjectProgress()
      ]);
      setOverview(ovRes.data.overview);
      setHours(hrRes.data.studyHours);
      setProgress(prRes.data.progress);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchPreparedness = async () => {
    setLoadingPrep(true);
    try {
      const res = await analyticsAPI.getPreparedness();
      setPreparedness(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingPrep(false);
    }
  };

  // Study hours line chart
  const lineData = {
    labels: hours.slice(-14).map(d => new Date(d.date).toLocaleDateString('en', { month: 'short', day: 'numeric' })),
    datasets: [{
      label: 'Study Hours',
      data: hours.slice(-14).map(d => parseFloat(d.total_hours)),
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99,102,241,0.1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#8b5cf6',
    }]
  };

  // Subject progress bar chart
  const barData = {
    labels: progress.map(p => p.subject),
    datasets: [{
      label: 'Completion %',
      data: progress.map(p => parseFloat(p.pct || 0)),
      backgroundColor: (ctx) => {
        const canvas = ctx.chart.ctx;
        const gradient = canvas.createLinearGradient(0, 0, 0, 200);
        gradient.addColorStop(0, 'rgba(124,58,237,0.85)');
        gradient.addColorStop(1, 'rgba(79,70,229,0.2)');
        return gradient;
      },
      borderColor: '#7C3AED',
      borderWidth: 2,
      borderRadius: 10,
      borderSkipped: false,
    }]
  };

  // Preparedness breakdown doughnut
  const prepDoughnut = preparedness ? {
    labels: ['Study Hours', 'Completion', 'Revision', 'Tests'],
    datasets: [{
      data: [
        preparedness.breakdown?.study_hours_score || 0,
        preparedness.breakdown?.completion_score || 0,
        preparedness.breakdown?.revision_score || 0,
        preparedness.breakdown?.test_score || 0,
      ],
      backgroundColor: ['rgba(124,58,237,0.75)', 'rgba(16,185,129,0.75)', 'rgba(245,158,11,0.75)', 'rgba(244,63,94,0.75)'],
      borderWidth: 2,
      borderColor: ['#7C3AED', '#10b981', '#f59e0b', '#f43f5e'],
      borderRadius: 4,
    }]
  } : null;

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1 ml-64 p-8 relative z-10" style={{ background: '#070B14', minHeight: '100vh' }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <h1 className="text-3xl font-bold gradient-text">Analytics</h1>
          <p className="text-text-secondary mt-1">Track progress and predict exam readiness</p>
        </motion.div>

        {loading ? (
          <div className="flex justify-center py-20"><div className="spinner" style={{ width: 40, height: 40 }} /></div>
        ) : (
          <>
            {/* Overview Stats */}
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Total Hours', val: `${overview?.totalHours || 0}h`, color: '#f59e0b' },
                { label: 'Today', val: `${overview?.todayHours || 0}h`, color: '#06b6d4' },
                { label: 'Completion', val: `${overview?.completionPct || 0}%`, color: '#10b981' },
                { label: 'Tasks Done', val: overview?.completedTasks || 0, color: '#8b5cf6' },
              ].map((s, i) => (
                <motion.div key={i}
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -3, scale: 1.02, transition: { duration: 0.18 } }}
                  className="relative overflow-hidden rounded-2xl p-5 text-center"
                  style={{
                    background: '#111827',
                    border: '1px solid rgba(255,255,255,0.06)',
                    boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.45)',
                  }}
                >
                  <p className="text-xs font-medium mb-2 tracking-widest uppercase" style={{ color: '#64748B' }}>{s.label}</p>
                  <p className="text-3xl font-bold" style={{ color: s.color }}>{s.val}</p>
                </motion.div>
              ))}
            </div>

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">
              <GlassCard hover={false} delay={0.2}>
                <h3 className="text-text-primary font-semibold mb-4 flex items-center gap-2">
                  <HiTrendingUp className="text-accent-indigo" /> Study Hours (Last 14 Days)
                </h3>
                <div style={{ height: 220 }}>
                  {hours.length > 0
                    ? <Line data={lineData} options={{ ...CHART_OPTS }} />
                    : <div className="flex items-center justify-center h-full text-text-muted text-sm">
                        Log study sessions to see data here
                      </div>
                  }
                </div>
              </GlassCard>

              <GlassCard hover={false} delay={0.3}>
                <h3 className="text-text-primary font-semibold mb-4 flex items-center gap-2">
                  <HiChartBar className="text-accent-violet" /> Subject Completion %
                </h3>
                <div style={{ height: 220 }}>
                  {progress.length > 0
                    ? <Bar data={barData} options={{ ...CHART_OPTS }} />
                    : <div className="flex items-center justify-center h-full text-text-muted text-sm">
                        Add subjects and tasks to see progress
                      </div>
                  }
                </div>
              </GlassCard>
            </div>

            {/* Preparedness Score */}
            <GlassCard hover={false} delay={0.4}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-text-primary font-semibold text-lg flex items-center gap-2">
                    <HiLightningBolt className="text-accent-amber" /> AI Preparedness Score
                  </h3>
                  <p className="text-text-muted text-sm">ML-powered exam readiness prediction</p>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.97 }}
                  onClick={fetchPreparedness}
                  disabled={loadingPrep}
                  className="btn-gradient flex items-center gap-2 text-sm py-2"
                  id="get-score-btn"
                >
                  {loadingPrep ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <HiRefresh />}
                  Analyze Readiness
                </motion.button>
              </div>

              {preparedness ? (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                  <div className="flex flex-col items-center justify-center">
                    <ReadinessGauge
                      score={preparedness.readiness_score}
                      label={preparedness.readiness_label}
                    />
                    <p className="text-text-muted text-xs mt-2">
                      Model confidence: {preparedness.confidence}%
                    </p>
                  </div>

                  <div style={{ height: 200 }}>
                    {prepDoughnut && (
                      <Doughnut data={prepDoughnut} options={{ ...CHART_OPTS, scales: undefined }} />
                    )}
                  </div>

                  <div>
                    <h4 className="text-text-primary font-medium mb-3">Recommendations</h4>
                    <ul className="space-y-2">
                      {preparedness.recommendations?.map((rec, i) => (
                        <motion.li key={i}
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="flex items-start gap-2 text-text-secondary text-sm"
                        >
                          <span className="text-accent-indigo flex-shrink-0 mt-0.5">→</span>
                          {rec}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="text-center py-10">
                  <div className="w-16 h-16 rounded-full mx-auto mb-4 flex items-center justify-center"
                    style={{ background: '#111827', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <HiLightningBolt className="text-3xl" style={{ color: '#A78BFA' }} />
                  </div>
                  <p className="text-text-secondary">Click "Analyze Readiness" to compute your preparedness score using AI.</p>
                </div>
              )}
            </GlassCard>
          </>
        )}
      </main>
    </div>
  );
}
