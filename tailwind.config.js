/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    screens: {
      'xs':  '380px',   // teléfonos chicos (iPhone SE)
      'sm':  '640px',   // teléfonos grandes horizontal / phablets
      'md':  '768px',   // tablets vertical (iPad mini/regular)
      'lg':  '1024px',  // tablets horizontal / laptops chicas
      'xl':  '1280px',  // desktops
      '2xl': '1536px',  // monitores grandes
      '3xl': '1920px',  // full HD +
    },
    extend: {
      fontFamily: {
        body:    ['Barlow', 'system-ui', 'sans-serif'],
        display: ['"Barlow Condensed"', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy:   { DEFAULT: '#1c2f5a', deep: '#0c1812' },
        accent: { DEFAULT: '#a855f7', deep: '#7e22ce' },
      },
      spacing: {
        'safe-t': 'env(safe-area-inset-top)',
        'safe-b': 'env(safe-area-inset-bottom)',
        'safe-l': 'env(safe-area-inset-left)',
        'safe-r': 'env(safe-area-inset-right)',
      },
      maxWidth: {
        '8xl': '88rem',
        '9xl': '96rem',
      },
    },
  },
  plugins: [],
}
