// Signup Page — Deep Layered Dark Mode v2
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../App.jsx';
import { authAPI } from '../api/index.js';
import { HiBookOpen, HiUser, HiMail, HiLockClosed, HiEye, HiEyeOff } from 'react-icons/hi';

export default function Signup() {
  const [form, setForm] = useState({ name:'', email:'', password:'', confirm:'' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); setError('');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    if (form.password.length < 6) return setError('Password must be at least 6 characters.');
    setLoading(true);
    try {
      const res = await authAPI.signup({ name: form.name, email: form.email, password: form.password });
      login(res.data.token, res.data.user);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Signup failed. Please try again.');
    } finally { setLoading(false); }
  };

  const IconInput = ({ id, type, placeholder, icon: Icon, field, extra = {} }) => (
    <div className="relative">
      <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base" style={{ color: '#4B5563' }} />
      <input {...extra} type={type} id={id} placeholder={placeholder}
        value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))}
        className="input-field pl-10" required />
    </div>
  );

  const Label = ({ children }) => (
    <label className="block text-xs font-medium mb-2 tracking-widest uppercase" style={{ color: '#64748B' }}>{children}</label>
  );

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 relative overflow-hidden"
      style={{
        background: '#070B14',
        backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(124,58,237,0.07) 0%, transparent 45%)',
        backgroundAttachment: 'fixed',
      }}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        className="w-full max-w-md relative z-10"
      >
        <div className="text-center mb-8">
          <motion.div
            animate={{ y: [0,-7,0] }}
            transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            className="w-14 h-14 rounded-2xl mx-auto mb-5 flex items-center justify-center"
            style={{ background:'linear-gradient(135deg, #7C3AED, #4F46E5)', boxShadow:'0 0 26px rgba(124,58,237,0.4)' }}>
            <HiBookOpen className="text-white text-2xl" />
          </motion.div>
          <h1 className="text-3xl font-bold gradient-text tracking-tight">Get started</h1>
          <p className="mt-2 text-sm" style={{ color: '#94A3B8' }}>Create your free AI study planner account</p>
        </div>

        <div style={{
          background: '#111827', border: '1px solid rgba(255,255,255,0.06)',
          borderRadius: 20, padding: 32,
          boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 8px 40px rgba(0,0,0,0.6)',
        }}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <motion.div initial={{ opacity:0, scale:0.97 }} animate={{ opacity:1, scale:1 }}
                className="p-3 rounded-xl text-sm text-center"
                style={{ background:'rgba(244,63,94,0.08)', border:'1px solid rgba(244,63,94,0.2)', color:'#FDA4AF' }}>
                {error}
              </motion.div>
            )}

            <div><Label>Full Name</Label><IconInput id="name" type="text" placeholder="John Doe" icon={HiUser} field="name" /></div>
            <div><Label>Email</Label><IconInput id="signup-email" type="email" placeholder="you@example.com" icon={HiMail} field="email" /></div>
            <div>
              <Label>Password</Label>
              <div className="relative">
                <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base" style={{ color:'#4B5563' }} />
                <input type={showPass ? 'text' : 'password'} id="signup-password" placeholder="Min 6 characters"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                  className="input-field pl-10 pr-10" required />
                <button type="button" onClick={() => setShowPass(!showPass)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2" style={{ color:'#4B5563' }}>
                  {showPass ? <HiEyeOff className="text-base" /> : <HiEye className="text-base" />}
                </button>
              </div>
            </div>
            <div>
              <Label>Confirm Password</Label>
              <div className="relative">
                <HiLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base" style={{ color:'#4B5563' }} />
                <input type="password" id="confirm-password" placeholder="••••••••"
                  value={form.confirm} onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                  className="input-field pl-10" required />
              </div>
            </div>

            <motion.button type="submit" id="signup-btn" disabled={loading}
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="btn-gradient w-full flex items-center justify-center gap-2 py-3 mt-2">
              {loading ? <><div className="spinner" style={{ width:18, height:18 }} />Creating…</> : 'Create Account'}
            </motion.button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: '#4B5563' }}>
            Already have an account?{' '}
            <Link to="/login" className="font-medium" style={{ color: '#818CF8' }}>Sign in</Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
