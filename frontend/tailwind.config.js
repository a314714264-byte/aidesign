/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#007AFF',
          50: '#E8F2FF',
          100: '#B8D8FF',
          200: '#7FB8FF',
          300: '#4D9AFF',
          400: '#1A7FFF',
          500: '#007AFF',
          600: '#0056CC',
          700: '#003D99',
          800: '#002966',
          900: '#001533',
        },
        accent: {
          DEFAULT: '#5856D6',
        },
        surface: {
          DEFAULT: '#F5F5F7',
          card: '#FFFFFF',
          border: 'rgba(0,0,0,0.08)',
        },
        text: {
          primary: '#1D1D1F',
          secondary: '#86868B',
          tertiary: '#AEAEB2',
        },
        apple: {
          blue: '#007AFF',
          green: '#34C759',
          orange: '#FF9F0A',
          red: '#FF3B30',
          purple: '#5856D6',
          pink: '#FF2D55',
          teal: '#5AC8FA',
          bg: '#F5F5F7',
        },
      },
      borderRadius: {
        'sm': '8px',
        'md': '12px',
        'lg': '16px',
        'xl': '20px',
        '2xl': '24px',
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          'Inter',
          'Noto Sans SC',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif',
        ],
      },
      boxShadow: {
        'apple-sm': '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)',
        'apple-md': '0 4px 12px rgba(0,0,0,0.08)',
        'apple-lg': '0 8px 30px rgba(0,0,0,0.12)',
        'apple-card': '0 2px 8px rgba(0,0,0,0.04), 0 4px 16px rgba(0,0,0,0.06)',
        'apple-card-hover': '0 8px 24px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.06)',
        'apple-button': '0 2px 4px rgba(0,122,255,0.2)',
        'apple-button-hover': '0 4px 12px rgba(0,122,255,0.3)',
      },
    },
  },
  plugins: [],
};
