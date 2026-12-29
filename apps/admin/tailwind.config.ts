import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          DEFAULT: '#166534',
          emerald: '#10B981',
          dark: '#14532D',
          soft: '#DCFCE7',
        },
        cream: '#FFFDF5',
        charcoal: '#111827',
        gold: {
          DEFAULT: '#F59E0B',
          soft: '#FEF3C7',
        },
      },
      fontFamily: {
        heading: ['Poppins', 'Noto Sans Telugu', 'sans-serif'],
        sans: ['Inter', 'Noto Sans Telugu', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
