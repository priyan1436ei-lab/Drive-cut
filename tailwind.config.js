/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0F1115',
        surface: '#151F29',
        border: '#293943',
        text: '#F2F4F8',
        muted: '#A5B6C4',
        accent: '#72DDD1',
        success: '#35C48B',
        error: '#FF5D6C',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
