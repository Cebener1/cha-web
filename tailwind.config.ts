import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#12308F',
          blueDark: '#0A1E5C',
          blueMid: '#1D46B8',
          blueSoft: '#EAF1FF',
          gold: '#F5B400',
          goldSoft: '#FFF4CC',
          orange: '#F47B20',
          orangeSoft: '#FFF0E5',
          ink: '#13203D',
          muted: '#5C6880',
          line: '#E3E9F5',
        },
      },
      fontFamily: {
        heading: ['var(--font-poppins)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 12px 40px -18px rgba(18, 48, 143, 0.28)',
        card: '0 18px 50px -24px rgba(18, 48, 143, 0.35)',
        gold: '0 14px 34px -14px rgba(245, 180, 0, 0.55)',
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.5rem',
      },
      backgroundImage: {
        'hero-glow':
          'radial-gradient(circle at 15% 20%, rgba(245,180,0,0.18), transparent 42%), radial-gradient(circle at 85% 15%, rgba(244,123,32,0.14), transparent 40%), linear-gradient(160deg, #0A1E5C 0%, #12308F 55%, #1D46B8 100%)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        float: 'float 6s ease-in-out infinite',
        'float-slow': 'float 9s ease-in-out infinite',
        shimmer: 'shimmer 2.4s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
