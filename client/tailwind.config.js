/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        red: {
          200: '#fecaca',
          400: '#f87171',
          600: '#dc2626',
        },
        blue: {
          200: '#bfdbfe',
          400: '#60a5fa',
          600: '#2563eb',
        }
      }
    },
  },
  plugins: [],
}
