import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae0fd',
          300: '#7cc8fb',
          400: '#36aaf5',
          500: '#0b8ce3',
          600: '#006ec2',
          700: '#01589d',
          800: '#064a82',
          900: '#0b2e5c',
          950: '#07152e',
        },
        cyanbrand: {
          400: '#22c7f7',
          500: '#00a8e8',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 16px -2px rgba(11, 46, 92, 0.06), 0 1px 4px -1px rgba(11, 46, 92, 0.04)',
        card: '0 10px 30px -10px rgba(11, 46, 92, 0.12)',
        glow: '0 8px 28px -6px rgba(0, 110, 194, 0.35)',
      },
    },
  },
  plugins: [],
};

export default config;
