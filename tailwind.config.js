/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0F1115',
        surface: '#181B22',
        border: '#2A2F3A',
        text: '#F2F4F8',
        muted: '#9AA3B2',
        accent: '#4F8CFF',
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
