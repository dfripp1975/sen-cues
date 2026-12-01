/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#101E30',
        deepnavy: '#15273D',
        turquoise: { DEFAULT: '#2DD4BF', dark: '#0D9488', ink: '#0F766E' },
        offwhite: '#F8FAFC',
        lightgrey: '#F1F5F9',
        slate: { DEFAULT: '#64748B' },
        ink: '#0F172A',
        success: '#16A34A',
        warning: '#F59E0B',
        danger: '#DC2626',
      },
      fontFamily: {
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,0.04), 0 4px 16px rgba(15,23,42,0.06)',
        lift: '0 10px 30px rgba(16,30,48,0.12)',
      },
    },
  },
  plugins: [],
};
