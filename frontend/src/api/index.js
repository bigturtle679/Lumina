// Axios API instance configuration
import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor — attach JWT token
API.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle 401 (token expiry)
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ─── Auth API ─────────────────────────────────────────────
export const authAPI = {
  signup: (data) => API.post('/api/auth/signup', data),
  login: (data) => API.post('/api/auth/login', data),
  getMe: () => API.get('/api/auth/me'),
};

// ─── Planner API ──────────────────────────────────────────
export const plannerAPI = {
  getSubjects: () => API.get('/api/planner/subjects'),
  createSubject: (data) => API.post('/api/planner/subjects', data),
  deleteSubject: (id) => API.delete(`/api/planner/subjects/${id}`),
  getTasks: () => API.get('/api/planner/tasks'),
  getTodayTasks: () => API.get('/api/planner/tasks/today'),
  updateTaskStatus: (id, status) => API.patch(`/api/planner/tasks/${id}/status`, { status }),
  addStudyLog: (data) => API.post('/api/planner/logs', data),
  generateSchedule: (data) => API.post('/api/planner/generate-schedule', data),
  backlogRecovery: (data) => API.post('/api/planner/backlog-recovery', data),
};

// ─── Analytics API ────────────────────────────────────────
export const analyticsAPI = {
  getOverview: () => API.get('/api/analytics/overview'),
  getStudyHours: () => API.get('/api/analytics/study-hours'),
  getSubjectProgress: () => API.get('/api/analytics/subject-progress'),
  getPreparedness: () => API.post('/api/analytics/preparedness', {}),
  aiChat: (message, history) => API.post('/api/analytics/ai-chat', { message, history }),
};

export default API;
