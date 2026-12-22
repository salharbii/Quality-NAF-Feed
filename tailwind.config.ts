import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './lib/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ألوان شعار ناف: ذهبي + أسود
        brand: { 50: '#FFF8DB', 100: '#FFEFA8', 400: '#FDD43A', 500: '#FCC300', 600: '#E0AB00', 700: '#8A6700', 900: '#1A1400' },
      },
    },
  },
  plugins: [],
};
export default config;
