// Sidebar — Deep Layered Dark Mode v2
import { NavLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../App.jsx';
import { HiViewGrid, HiCalendar, HiChartBar, HiChat, HiLogout, HiBookOpen } from 'react-icons/hi';

const navItems = [
  { to: '/dashboard', icon: HiViewGrid,  label: 'Dashboard'    },
  { to: '/planner',   icon: HiCalendar,  label: 'Planner'      },
  { to: '/analytics', icon: HiChartBar,  label: 'Analytics'    },
  { to: '/assistant', icon: HiChat,      label: 'AI Assistant' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <motion.aside
      initial={{ x: -64, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="fixed left-0 top-0 h-full w-64 z-40 flex flex-col"
      style={{
        background: '#0F172A',                  /* Level 1 — surface */
        borderRight: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* ── Logo ─────────────────────────────────── */}
      <div className="px-5 py-6" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ boxShadow: ['0 0 0px rgba(124,58,237,0)', '0 0 16px rgba(124,58,237,0.45)', '0 0 0px rgba(124,58,237,0)'] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}
          >
            <HiBookOpen className="text-white text-lg" />
          </motion.div>
          <div>
            <p className="font-bold text-sm leading-tight tracking-tight" style={{ color: '#E5E7EB' }}>Lumina</p>
            <p className="text-xs" style={{ color: '#64748B' }}>Your AI Companion</p>
          </div>
        </div>
      </div>

      {/* ── Navigation ────────────────────────────── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className="block">
            {({ isActive }) => (
              <motion.div
                whileHover={{ x: 2 }}
                whileTap={{ scale: 0.98 }}
                className={`nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon className="text-[17px] flex-shrink-0" />
                <span className="text-sm font-medium">{label}</span>
                {isActive && (
                  <motion.div
                    layoutId="navIndicator"
                    className="ml-auto w-1 h-1 rounded-full"
                    style={{ background: '#7C3AED', boxShadow: '0 0 6px rgba(124,58,237,0.9)' }}
                  />
                )}
              </motion.div>
            )}
          </NavLink>
        ))}
      </nav>

      {/* ── User + Logout ─────────────────────────── */}
      <div className="px-3 py-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {/* User chip — Level 2 card on Level 1 surface = visible contrast */}
        <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl mb-2"
          style={{
            background: '#111827',                         /* --card */
            border: '1px solid rgba(255,255,255,0.06)',
          }}>
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #7C3AED, #4F46E5)' }}
          >
            {user?.name?.charAt(0).toUpperCase() || 'L'}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate" style={{ color: '#E5E7EB' }}>{user?.name || 'Student'}</p>
            <p className="text-xs truncate" style={{ color: '#64748B' }}>{user?.email || ''}</p>
          </div>
        </div>

        <motion.button
          whileHover={{ x: 2 }} whileTap={{ scale: 0.98 }}
          onClick={handleLogout}
          className="nav-item w-full"
          style={{ color: '#FDA4AF' }}
        >
          <HiLogout className="text-[17px]" />
          <span className="text-sm font-medium">Sign out</span>
        </motion.button>
      </div>
    </motion.aside>
  );
}
