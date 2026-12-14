/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef8ff',
          100: '#d9efff',
          200: '#bce2ff',
          300: '#8ed0fe',
          400: '#57b4fc',
          500: '#2f93f6',
          600: '#1973ea',
          700: '#135ccd',
          800: '#164aa5',
          900: '#174082',
          950: '#122750',
        },
        surface: {
          light: '#f8fafc',
          dark: '#070a13',
        }
      },
      backdropBlur: {
        xs: '2px',
        '2xl': '24px',
        '3xl': '32px',
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(31, 38, 135, 0.07)',
        'glass-hover': '0 14px 40px -10px rgba(37, 99, 235, 0.15)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glow': '0 0 25px -2px rgba(47, 147, 246, 0.4)',
        'glow-purple': '0 0 25px -2px rgba(168, 85, 247, 0.35)',
        'glow-emerald': '0 0 25px -2px rgba(16, 185, 129, 0.35)',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}