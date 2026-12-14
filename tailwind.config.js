/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          DEFAULT: '#0A0A0A',
          50: '#1A1A1A',
          100: '#121212',
          200: '#0F0F0F',
        },
      },
      // barevný přechod z loga AsperroStudio (tlačítka, odznaky)
      backgroundImage: {
        brand: 'linear-gradient(100deg, #0ce0ff 0%, #5b95fe 38%, #b256f6 68%, #ef3ce8 100%)',
        'brand-br': 'linear-gradient(135deg, #0ce0ff 0%, #5b95fe 38%, #b256f6 68%, #ef3ce8 100%)',
        'brand-b': 'linear-gradient(180deg, #0ce0ff 0%, #5b95fe 38%, #b256f6 68%, #ef3ce8 100%)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.6s ease-out forwards',
        'slide-up': 'slideUp 0.6s ease-out forwards',
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
      },
    },
  },
  plugins: [],
}
