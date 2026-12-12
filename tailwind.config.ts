import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        background: 'var(--bg)',
        foreground: 'var(--fg)',
        muted: { foreground: 'var(--fg-muted)' },
        border: 'var(--border)',
        input: 'var(--input)',
        ring: 'var(--accent)',
        primary: { DEFAULT: 'rgb(var(--primary-rgb) / <alpha-value>)', foreground: 'var(--primary-foreground)' },
        // Storefront palette — theme-aware (see globals.css). `gold` is the heritage green now; brass is for the crest
        brass: 'rgb(var(--brass-rgb) / <alpha-value>)',
        gold: {
          DEFAULT: 'rgb(var(--gold-rgb) / <alpha-value>)',
          rich: 'rgb(var(--gold-rich-rgb) / <alpha-value>)',
        },
        card: 'rgb(var(--card-rgb) / <alpha-value>)',
        deep: 'rgb(var(--deep-rgb) / <alpha-value>)',
        admin: {
          workspace: '#F5F1EA',
          card: '#FFFFFF',
          sidebar: '#1F1B17',
          ink: '#1A1A1A',
          muted: '#6B5F4F',
          bronze: '#8B6F47',
          border: '#D9D2C5',
        },
        bronze: {
          DEFAULT: '#A67C52',
          light: '#C4975A',
          dark: '#8B6F47',
        },
        surface: {
          light: '#FAFAF8',
          dark: '#14110F',
        },
        ink: {
          DEFAULT: '#1A1A1A',
          muted: '#5A5A5A',
        },
        cream: {
          DEFAULT: '#EDEDED',
          muted: '#B5B5B5',
        },
        rim: {
          light: '#E5E2DC',
          dark: '#2A2A2A',
        },
      },
      // One book face for the storefront; Inter stays for the admin only
      fontFamily: {
        serif: ['var(--font-garamond)', 'EB Garamond', 'Georgia', 'serif'],
        display: ['var(--font-garamond)', 'EB Garamond', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'Inter', 'sans-serif'],
      },
      // Two tracking steps only: `label` for small caps, `wide-sm` for quieter ones
      letterSpacing: {
        label: '0.08em',
        'wide-sm': '0.05em',
      },
      transitionTimingFunction: {
        lux: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        'spin-slow': {
          to: { transform: 'rotate(360deg)' },
        },
        'fade-in': {
          from: { opacity: '0' },
        },
        shimmer: {
          from: { backgroundPosition: '-200% 0' },
          to: { backgroundPosition: '200% 0' },
        },
        'scroll-cue': {
          '0%': { transform: 'scaleY(0)', transformOrigin: 'top' },
          '45%': { transform: 'scaleY(1)', transformOrigin: 'top' },
          '55%': { transform: 'scaleY(1)', transformOrigin: 'bottom' },
          '100%': { transform: 'scaleY(0)', transformOrigin: 'bottom' },
        },
      },
      animation: {
        'spin-slow': 'spin-slow 40s linear infinite',
        'fade-in': 'fade-in .7s ease both',
        shimmer: 'shimmer 2.2s linear infinite',
        'scroll-cue': 'scroll-cue 2.4s cubic-bezier(0.65, 0, 0.35, 1) infinite',
      },
    },
  },
  plugins: [],
};

export default config;
