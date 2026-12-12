/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#7A1515', dark: '#5C0F12', gold: '#E8B33C', cream: '#FBF3E4', ink: '#2A1A12', muted: '#6B4A33', line: '#EADCC2' },
      },
      fontFamily: { sans: ['var(--font-outfit)', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
