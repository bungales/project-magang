/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // ── 3 warna utama palette Golden Summer Fields ────────
        // teagreen  #CCD5AE  — paling tua/gelap  → tombol, border aktif, aksen
        // beige     #E9EDC9  — tengah            → card, sidebar, header
        // cornsilk  #FEFAE0  — paling muda/terang → background halaman
        primary: {
          50:  '#FEFAE0',   // cornsilk
          100: '#FEFAE0',
          200: '#E9EDC9',   // beige
          300: '#E9EDC9',
          400: '#CCD5AE',   // teagreen
          500: '#B8C99A',   // teagreen sedikit lebih gelap untuk hover
          600: '#9AB085',   // hover lebih dalam
          700: '#7A9068',   // dark mode aksen
          800: '#3D2A14',   // teks gelap
          900: '#2A1A08',
          950: '#160D02',
        },
        gs: {
          cornsilk: '#FEFAE0',
          beige:    '#E9EDC9',
          teagreen: '#CCD5AE',
          hover:    '#B8C99A',
          text:     '#3D2A14',
          muted:    '#6B5B45',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        'base': ['1rem',   { lineHeight: '1.6' }],
        'sm':   ['0.9rem', { lineHeight: '1.5' }],
        'xs':   ['0.8rem', { lineHeight: '1.5' }],
      },
      animation: {
        'fade-in':  'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-in': 'slideIn 0.3s ease-out',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' },                              '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(20px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        slideIn: { '0%': { transform: 'translateX(-20px)', opacity: '0' },'100%': { transform: 'translateX(0)', opacity: '1' } },
      },
    },
  },
  plugins: [],
}
