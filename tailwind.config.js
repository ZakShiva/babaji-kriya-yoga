/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F5F0E8',
        gold: '#B8960C',
        magenta: '#E8006E',
        ink: '#2B2116',
        sand: '#E6D8C6',
      },
      boxShadow: {
        glow: '0 24px 50px rgba(184, 150, 12, 0.2)',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'serif'],
        body: ['"Manrope"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
