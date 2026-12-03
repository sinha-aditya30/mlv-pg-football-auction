/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        stage: {
          bg: '#090814',
          panel: '#0D0C1D',
          card: '#121026',
          gold: '#EAB308',
          amber: '#F59E0B',
          crimson: '#7F1D1D',
          crimsonDeep: '#450A0A',
          teal: '#14B8A6',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', 'Inter', 'system-ui', 'sans-serif'],
        crest: ['Cinzel', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        goldGlow: '0 0 32px -6px rgba(234, 179, 8, 0.35)',
        crimsonGlow: '0 0 28px -4px rgba(153, 27, 27, 0.5)',
        tealGlow: '0 0 24px -4px rgba(20, 184, 166, 0.35)',
      },
    },
  },
  plugins: [],
};
