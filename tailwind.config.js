/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './app/calm_mode/**/*.{js,ts,jsx,tsx,mdx}',
    './app/calm_mode/page.tsx',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#a6daf4',
          dark: '#8bc5e8',
          light: '#c4e7f7'
        },
        secondary: {
          DEFAULT: '#f1bfff',
          dark: '#e8a6f5',
          light: '#f7d9ff'
        },
        text: {
          DEFAULT: '#2c3e50',
          light: '#34495e',
          dark: '#1a252f'
        },
        background: '#fafbfc',
        card: '#ffffff',
        accent: '#e8f4fd',
        success: '#F5C0FFFF',
        warning: '#96E1F6FF',
        error: '#524280FF'
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans JP', 'system-ui', 'sans-serif'],
      },
      animation: {
        'breathe': 'breathe 4s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.2)' }
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' }
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.8' },
          '50%': { opacity: '1' }
        }
      },
      screens: {
        'xs': '475px',
      },
    },
  },
  plugins: [],
}