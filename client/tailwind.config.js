/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#050814',
          900: '#0A1022',
          800: '#101832',
          700: '#182447'
        },
        electric: {
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB'
        },
        violet: {
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      },
      boxShadow: {
        glow: '0 0 36px -10px rgba(59, 130, 246, 0.4)',
        violetGlow: '0 0 36px -10px rgba(139, 92, 246, 0.35)'
      }
    }
  },
  plugins: []
};
