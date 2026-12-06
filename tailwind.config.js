/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        deck: {
          bg: '#07090D',
          surface: '#0E131B',
          elevated: '#151D2B',
          border: '#1F2B3E',
          blue: '#2563EB',
          blueBright: '#3B82F6',
          cyan: '#38BDF8',
          text: '#E6EDF7',
          muted: '#8B9BB4',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        depth: '0 20px 50px -15px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(59, 130, 246, 0.14)',
        pill: '0 12px 35px -8px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.08)',
      },
    },
  },
  plugins: [],
};
