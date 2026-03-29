/** @type {import('tailwindcss').Config} */

/* === 2-COLOR PALETTE: shades derived from light green + off-white === */
const greenPalette = {
  50:  '#F7F9F5',  // off-white
  100: '#D6EDD9',  // pale green
  200: '#B8DDBA',  // light green
  300: '#9ECFAB',  // soft green
  400: '#6FBA85',  // medium-light green
  500: '#52A870',  // primary green
  600: '#3A9060',  // mid-dark green
  700: '#2E7D4F',  // deep green
  800: '#245E3C',  // darker green
  900: '#1A3D28',  // darkest green
  950: '#112A1B',  // near-black green
};

export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        emerald: greenPalette,
        green:   greenPalette,
        teal:    greenPalette,
        cyan:    greenPalette,
        amber:   greenPalette,
        orange:  greenPalette,
        neutral: greenPalette,
        slate:   greenPalette,
        blue:    greenPalette,
        violet:  greenPalette,
        white:   '#F7F9F5',   // off-white
        black:   '#1A3D28',   // deep green
      },
    },
  },
  plugins: [],
}
