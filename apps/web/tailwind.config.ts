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
          light: '#22C55E',
          dark: '#14532D',
          soft: '#DCFCE7',
        },
        cream: '#FFFDF5',
        harvest: {
          DEFAULT: '#F59E0B',
          soft: '#FEF3C7',
        },
        ink: '#1F2937',
      },
      fontFamily: {
        heading: ['var(--font-poppins)', 'var(--font-telugu)', 'sans-serif'],
        sans: ['var(--font-inter)', 'var(--font-telugu)', 'sans-serif'],
        telugu: ['var(--font-telugu)', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 8px 30px rgba(22, 101, 52, 0.08)',
        card: '0 4px 20px rgba(20, 83, 45, 0.06)',
      },
    },
  },
  plugins: [],
};

export default config;
