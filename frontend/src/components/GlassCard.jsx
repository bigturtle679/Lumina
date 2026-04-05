// GlassCard & StatCard — Deep Layered Dark Mode v2
import { motion } from 'framer-motion';

export default function GlassCard({ children, className = '', delay = 0, onClick, hover = true }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.4, 0, 0.2, 1] }}
      whileHover={hover ? { y: -3, scale: 1.01, transition: { duration: 0.18 } } : {}}
      onClick={onClick}
      className={`glass-card p-6 ${onClick ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </motion.div>
  );
}

export function StatCard({ icon: Icon, label, value, trend, color = '#7C3AED', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.38, delay, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ y: -4, scale: 1.02, transition: { duration: 0.18 } }}
      className="relative overflow-hidden rounded-2xl p-5 group cursor-default"
      style={{
        background: '#111827',                       /* Level 2 — card */
        border: '1px solid rgba(255,255,255,0.06)',  /* Subtle white border */
        boxShadow: '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.45)',
        transition: 'all 250ms ease',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.background = '#1A2238'; /* Level 3 hover */
        e.currentTarget.style.borderColor = `${color}25`;
        e.currentTarget.style.boxShadow = `0 0 20px ${color}15, 0 8px 32px rgba(0,0,0,0.55), 0 1px 0 rgba(255,255,255,0.05) inset`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.background = '#111827';
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
        e.currentTarget.style.boxShadow = '0 1px 0 rgba(255,255,255,0.04) inset, 0 4px 16px rgba(0,0,0,0.45)';
      }}
    >
      {/* Ambient top-right glow — barely visible, adds depth */}
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `radial-gradient(circle, ${color}12 0%, transparent 70%)`, transform: 'translate(30%, -30%)' }} />

      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium mb-1.5 tracking-widest uppercase" style={{ color: '#64748B' }}>{label}</p>
          <p className="text-3xl font-bold leading-none" style={{ color: '#E5E7EB' }}>{value}</p>
          {trend && (
            <p className={`text-xs mt-2 font-medium ${trend.positive ? 'text-emerald-400' : 'text-rose-400'}`}>
              {trend.positive ? '↑' : '↓'} {trend.text}
            </p>
          )}
        </div>

        {/* Icon block — Level 2 tinted with accent color */}
        <motion.div
          animate={{ boxShadow: [`0 0 0px ${color}00`, `0 0 12px ${color}35`, `0 0 0px ${color}00`] }}
          transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut', delay }}
          className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{
            background: `linear-gradient(135deg, ${color}18, ${color}08)`,
            border: `1px solid ${color}22`,
          }}
        >
          <Icon className="text-lg" style={{ color }} />
        </motion.div>
      </div>
    </motion.div>
  );
}
