/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './*.html',
    './js/**/*.js',
    './css/**/*.css',
  ],
  theme: {
    extend: {
      colors: {
        'brand-green': '#00A859', // Flipkart minutes style vibrant green
        'brand-dark': '#008C4A',
        'brand-light': '#E8F5E9',
        'brand-accent': '#FFC107', // Bright yellow for actions/highlights
      },
      fontFamily: {
        sans: ['Inter', 'DM Sans', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Playfair Display', 'serif'],
      },
      boxShadow: {
        'card': '0 4px 12px rgba(0, 0, 0, 0.05)',
        'nav': '0 2px 10px rgba(0, 0, 0, 0.08)',
      }
    },
  },
  plugins: [],
};
