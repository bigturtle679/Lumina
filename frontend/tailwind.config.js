/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        /* ── Elevation system ────────────────── */
        'bg-main':    '#070B14',   // Level 0 – page background
        'surface':    '#0F172A',   // Level 1 – panels, sidebar
        'card':       '#111827',   // Level 2 – cards, containers
        'card-hover': '#1A2238',   // Level 3 – hover / active states
        /* ── Accents ─────────────────────────── */
        'primary':    '#7C3AED',
        'secondary':  '#4F46E5',
        'accent-cyan':'#22D3EE',
        /* ── Text ────────────────────────────── */
        'text-main':  '#E5E7EB',
        'text-sub':   '#94A3B8',
        'text-muted': '#64748B',
        /* ── Legacy aliases (keeps prior code working) */
        'dark-base':     '#070B14',
        'dark-surface':  '#0F172A',
        'dark-card':     '#111827',
        'dark-border':   'rgba(255,255,255,0.06)',
        'accent-violet': '#7C3AED',
        'accent-indigo': '#4F46E5',
        'accent-indigo-light': '#818CF8',
        'text-primary':  '#E5E7EB',
        'text-secondary':'#94A3B8',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-accent': 'linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)',
        'gradient-card':   'linear-gradient(135deg, rgba(124,58,237,0.06) 0%, rgba(79,70,229,0.04) 100%)',
        'bg-radial':       'radial-gradient(circle at 20% 20%, rgba(124,58,237,0.08) 0%, transparent 40%)',
      },
      boxShadow: {
        'glow':      '0 0 25px rgba(124,58,237,0.15)',
        'glow-sm':   '0 0 12px rgba(124,58,237,0.18)',
        'glow-md':   '0 0 24px rgba(124,58,237,0.25)',
        'glow-cyan': '0 0 14px rgba(34,211,238,0.2)',
        'elev-1':    '0 1px 3px rgba(0,0,0,0.4)',
        'elev-2':    '0 4px 16px rgba(0,0,0,0.5)',
        'elev-3':    '0 8px 32px rgba(0,0,0,0.6)',
      },
      animation: {
        'fade-up':    'fadeUp 0.45s ease-out both',
        'glow-pulse': 'glowPulse 3.5s ease-in-out infinite',
        'float':      'float 7s ease-in-out infinite',
      },
      keyframes: {
        fadeUp:    { '0%': { opacity:'0', transform:'translateY(14px)' }, '100%': { opacity:'1', transform:'translateY(0)' } },
        glowPulse: { '0%,100%': { boxShadow:'0 0 8px rgba(124,58,237,0.12)' }, '50%': { boxShadow:'0 0 20px rgba(124,58,237,0.4)' } },
        float:     { '0%,100%': { transform:'translateY(0)' }, '50%': { transform:'translateY(-10px)' } },
        shimmer:   { '0%': { backgroundPosition:'-200% center' }, '100%': { backgroundPosition:'200% center' } },
      },
    },
  },
  plugins: [],
}
