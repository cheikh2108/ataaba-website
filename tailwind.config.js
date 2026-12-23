/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        inter: ['var(--font-inter)', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'monospace'],
      },
      // Lisibilité : les graisses très fines (100–200) rendaient les textes pâles.
      // Les grands titres gardent un style léger (300) via globals.css.
      fontWeight: {
        thin: '400',
        extralight: '300',
        light: '400',
      },
      colors: {
        // Couleurs pilotées par des variables CSS (globals.css) : mode sombre par défaut,
        // mode clair quand <html> porte la classe « light ».
        background: 'rgb(var(--bg) / <alpha-value>)',
        'on-accent': 'rgb(var(--on-accent) / <alpha-value>)',
        zinc: {
          50: 'rgb(var(--zinc-50) / <alpha-value>)',
          100: 'rgb(var(--zinc-100) / <alpha-value>)',
          200: 'rgb(var(--zinc-200) / <alpha-value>)',
          300: 'rgb(var(--zinc-300) / <alpha-value>)',
          400: 'rgb(var(--zinc-400) / <alpha-value>)',
          500: 'rgb(var(--zinc-500) / <alpha-value>)',
          600: 'rgb(var(--zinc-600) / <alpha-value>)',
          700: 'rgb(var(--zinc-700) / <alpha-value>)',
          800: 'rgb(var(--zinc-800) / <alpha-value>)',
          900: 'rgb(var(--zinc-900) / <alpha-value>)',
          950: 'rgb(var(--zinc-950) / <alpha-value>)',
        },
        cyan: {
          300: 'rgb(var(--cyan-300) / <alpha-value>)',
          400: 'rgb(var(--cyan-400) / <alpha-value>)',
          500: 'rgb(var(--cyan-500) / <alpha-value>)',
        },
      },
      transitionTimingFunction: {
        'smooth': 'cubic-bezier(0.23, 1, 0.32, 1)', // Strong ease-out
        'drawer': 'cubic-bezier(0.32, 0.72, 0, 1)',  // iOS-like
      },
      transitionDuration: {
        '160': '160ms', // Button press feedback
      },
      animation: {
        'logo-marquee': 'logo-marquee 26s linear infinite',
        'logo-scan': 'logo-scan 4.5s ease-in-out infinite',
        'cta-border-spin': 'cta-border-spin 4s linear infinite',
        'cta-glow': 'cta-glow 3.2s ease-in-out infinite',
        'card-status-pulse': 'card-status-pulse 2.1s ease-in-out infinite',
        'card-border-scan': 'card-border-scan 5.8s ease-in-out infinite',
        'orbital-drift': 'orbital-drift 12s ease-in-out infinite',
        'orbital-dash': 'orbital-dash 9s linear infinite',
        'orbital-pulse': 'orbital-pulse 5.2s ease-in-out infinite',
      },
      keyframes: {
        'logo-marquee': {
          'from': { transform: 'translateX(0)' },
          'to': { transform: 'translateX(-50%)' },
        },
        'logo-scan': {
          '0%, 100%': { transform: 'translateX(-120%)', opacity: '0' },
          '20%, 80%': { opacity: '1' },
          '100%': { transform: 'translateX(120%)', opacity: '0' },
        },
        'cta-border-spin': {
          'to': { transform: 'rotate(360deg)' },
        },
        'cta-glow': {
          '0%, 100%': {
            boxShadow: '0 0 0 rgba(34, 211, 238, 0), 0 0 18px rgba(34, 211, 238, 0.08)'
          },
          '50%': {
            boxShadow: '0 0 24px rgba(34, 211, 238, 0.18), 0 0 42px rgba(34, 211, 238, 0.08)'
          },
        },
        'card-status-pulse': {
          '0%, 100%': {
            transform: 'scale(1)',
            boxShadow: '0 0 8px rgba(34, 211, 238, 0.8)',
            opacity: '0.85'
          },
          '50%': {
            transform: 'scale(1.55)',
            boxShadow: '0 0 18px rgba(34, 211, 238, 0.95), 0 0 34px rgba(34, 211, 238, 0.25)',
            opacity: '1'
          },
        },
        'card-border-scan': {
          '0%, 72%, 100%': {
            transform: 'translateX(-140%) skewX(-18deg)',
            opacity: '0'
          },
          '12%, 55%': { opacity: '1' },
          '70%': {
            transform: 'translateX(140%) skewX(-18deg)',
            opacity: '0'
          },
        },
        'orbital-drift': {
          '0%, 100%': {
            transform: 'translate3d(0, 0, 0) scale(1)',
            opacity: '0.48'
          },
          '50%': {
            transform: 'translate3d(-1.2%, 0.8%, 0) scale(1.02)',
            opacity: '0.72'
          },
        },
        'orbital-dash': {
          'to': { strokeDashoffset: '-240' },
        },
        'orbital-pulse': {
          '0%, 100%': { opacity: '0.18', transform: 'scale(0.97)' },
          '50%': { opacity: '0.56', transform: 'scale(1.035)' },
        },
      },
    },
  },
  plugins: [],
}
