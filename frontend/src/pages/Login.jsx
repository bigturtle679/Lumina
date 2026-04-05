// Login Page — Deep Layered Dark Mode v2
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../App.jsx';
import { authAPI } from '../api/index.js';
import { HiBookOpen, HiMail, HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await authAPI.login(form);
      login(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{
        background: '#070B14',
        backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(124,58,237,0.07) 0%, transparent 45%), radial-gradient(circle at 80% 80%, rgba(34,211,238,0.03) 0%, transparent 40%)',
        backgroundAttachment: 'fixed',
      }}>

      <motion.div
        initial={{ opacity: 0, y: 28 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-14 h-14 rounded-2xl mx-auto mb-5 flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #7C3AED, #4F46E5)',
              boxShadow: '0 0 28px rgba(124,58,237,0.4)',
            }}
          >
            <HiBookOpen className="text-white text-2xl" />
          </motion.div>
          <h1 className="text-3xl font-bold gradient-text tracking-tight">Welcome back</h1>
          <p className="mt-2 text-sm" style={{ color: '#94A3B8' }}>Sign in to continue your learning journey</p>
        </div>

        {/* Card — Level 2 on Level 0 background */}
        <div style={{
          background: '#111827',
          border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 20,
          padding: 32,
          boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 40px rgba(0,0,0,0.6)',
        }}>
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <motion.div initial={{ opacity:0, scale:0.97 }} animate={{ opacity:1, scale:1 }}
                className="p-3 rounded-xl text-sm text-center"
                style={{ background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.2)', color:'#FDA4AF' }}>
                {error}
              </motion.div>
            )}

            <div>
              <label className="block text-xs font-medium mb-2 tracking-widest uppercase" style={{ color: '#64748B' }}>Email</label>
              <div className="relative">
                <HiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base" style={{ color: '#4B5563' }} />
                <input type="email" id="email" placeholder="you@example.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                  className="input-field pl-10" required />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-2 tracking-widest uppercase" style={{ color: '#64748B' }}>Password</label>
              <div className="relative">
                <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base" style={{ color: '#4B5563' }} />
                <input type={showPass ? 'text' : 'password'} id="password" placeholder="••••••••"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field pl-10 pr-10" required />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200"
                  style={{ color: '#4B5563' }}
                  onMouseEnter={e => e.currentTarget.style.color = '#94A3B8'}
                  onMouseLeave={e => e.currentTarget.style.color = '#4B5563'}>
                  {showPass ? <HiEyeOff className="text-base" /> : <HiEye className="text-base" />}
                </button>
              </div>
            </div>

            <motion.button type="submit" id="login-btn" disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="btn-gradient w-full flex items-center justify-center gap-2 py-3 mt-2">
              {loading ? <><div className="spinner" style={{ width:18, height:18 }} />Signing in…</> : 'Sign In'}
            </motion.button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: '#4B5563' }}>
            Don't have an account?{' '}
            <Link to="/signup" className="font-medium transition-colors duration-200"
              style={{ color: '#818CF8' }}
              onMouseEnter={e => e.target.style.color = '#A5B4FC'}
              onMouseLeave={e => e.target.style.color = '#818CF8'}>
              Create one
            </Link>
          </p>
        </div>

        <p className="text-center text-xs mt-5" style={{ color: '#374151' }}>
          Demo: <span style={{ color: '#64748B' }}>demo@study.com</span> / <span style={{ color: '#64748B' }}>demo1234</span>
        </p>
      </motion.div>
    </div>
  );
}
