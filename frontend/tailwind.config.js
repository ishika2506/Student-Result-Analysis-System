/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        navy: {
          DEFAULT: '#142B52',
          900: '#142B52',
          950: '#0F2140',
        },
        royal: {
          DEFAULT: '#2563EB',
          600: '#2563EB',
          700: '#1D4ED8',
        },
        canvas: '#F8FAFC',
        ink: {
          DEFAULT: '#172033',
          muted: '#64748B',
        },
        success: '#16A34A',
        danger: '#DC2626',
        warning: '#D97706',
        line: '#E2E8F0',
      },
    },
  },
  plugins: [],
};
