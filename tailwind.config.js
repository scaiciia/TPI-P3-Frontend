/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,html}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#ff5a1f',
          dark: '#e8470f',
          light: '#fff1eb'
        },
        ink: '#1f2937'
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        card: '0 10px 30px -14px rgba(15, 23, 42, 0.20)',
        soft: '0 4px 18px -8px rgba(15, 23, 42, 0.15)'
      }
    }
  },
  plugins: []
};
