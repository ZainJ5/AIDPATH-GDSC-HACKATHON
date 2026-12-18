/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      screens: {
        // Side-by-side layout: desktops, and phones held sideways (stacking map
        // and panel leaves no usable room when the screen is that short).
        lg: { raw: '(min-width: 1024px), (orientation: landscape) and (min-width: 640px) and (max-height: 560px)' },
        narrow: { raw: '(max-width: 359px)' },
        short: { raw: '(max-height: 760px)' },
        vshort: { raw: '(max-height: 620px)' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Nastaliq Urdu"', '"Jameel Noori Nastaleeq"', '"Urdu Typesetting"', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: { 950: '#070A12', 900: '#0B101B', 800: '#111828', 700: '#1A2336', 600: '#263149', 500: '#3A4763' },
        sos: { DEFAULT: '#FF3B52', deep: '#D61F3C', soft: '#FF7083' },
        safe: { DEFAULT: '#2EE6A6', deep: '#12B886' },
        amber: { DEFAULT: '#FFB627' },
        sky: { DEFAULT: '#5CC8FF' },
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(255,255,255,0.06), 0 18px 50px -12px rgba(0,0,0,0.7)',
        sos: '0 0 60px -6px rgba(255,59,82,0.65), inset 0 2px 0 rgba(255,255,255,0.35)',
      },
      keyframes: {
        ring: { '0%': { transform: 'scale(1)', opacity: '0.55' }, '100%': { transform: 'scale(2.1)', opacity: '0' } },
        breathe: { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.045)' } },
        wave: { '0%,100%': { transform: 'scaleY(0.35)' }, '50%': { transform: 'scaleY(1)' } },
        scan: { '0%': { top: '4%' }, '50%': { top: '94%' }, '100%': { top: '4%' } },
        rise: { '0%': { opacity: '0', transform: 'translateY(8px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
      },
      animation: {
        ring: 'ring 2.2s cubic-bezier(0.2,0.6,0.3,1) infinite',
        breathe: 'breathe 3.2s ease-in-out infinite',
        wave: 'wave 0.9s ease-in-out infinite',
        scan: 'scan 2.4s ease-in-out infinite',
        rise: 'rise 0.35s ease-out both',
        'spin-slow': 'spinSlow 9s linear infinite',
      },
    },
  },
  plugins: [],
};
