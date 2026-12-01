/** @type {import('tailwindcss').Config} */

/*
 * Colours are wired to the CSS custom properties in src/styles/global.css, which is
 * the single source of truth for the palette (and the only place light mode is
 * defined).
 *
 * The previous config mapped shadcn's default names to `hsl(var(--background))`,
 * `hsl(var(--primary))` and so on — none of which exist in global.css. Every one of
 * those utilities resolved to an invalid colour, so `bg-card` or `text-primary`
 * silently rendered as nothing. Components worked around it by writing
 * `bg-[var(--bg-secondary)]` inline, which is why the codebase ended up with two
 * ways of saying the same thing.
 *
 * These names now match the real variables, so `bg-surface` and
 * `bg-[var(--bg-secondary)]` are the same colour, and the short form is the one to
 * reach for.
 */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--bg-secondary)',
        'surface-2': 'var(--surface-2)',
        'surface-3': 'var(--surface-3)',
        chrome: 'var(--chrome-bg)',

        border: 'var(--border)',
        'border-strong': 'var(--border-strong)',

        content: {
          DEFAULT: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          tertiary: 'var(--text-tertiary)',
        },

        primary: {
          DEFAULT: 'var(--primary)',
          hover: 'var(--primary-hover)',
          active: 'var(--primary-active)',
          subtle: 'var(--primary-subtle)',
          contrast: 'var(--primary-contrast)',
        },
        brand: {
          DEFAULT: 'var(--brand)',
          hover: 'var(--brand-hover)',
          active: 'var(--brand-active)',
          soft: 'var(--btn-bg-soft)',
          foreground: 'var(--btn-text)',
        },

        accent: {
          DEFAULT: 'var(--accent)',
          soft: 'var(--accent-bg)',
          cyan: 'var(--accent-cyan)',
        },
        success: {
          DEFAULT: 'var(--success)',
          strong: 'var(--success-strong)',
          soft: 'var(--success-bg)',
        },
        warning: {
          DEFAULT: 'var(--warning)',
          soft: 'var(--warning-bg)',
        },
        danger: {
          DEFAULT: 'var(--danger)',
          text: 'var(--danger-text)',
          border: 'var(--danger-border)',
          soft: 'var(--danger-bg)',
        },
        rating: {
          DEFAULT: 'var(--rating)',
          soft: 'var(--rating-bg)',
        },
        vip: {
          DEFAULT: 'var(--vip-text)',
          soft: 'var(--vip-bg)',
          border: 'var(--vip-border)',
        },
        'on-brand': 'var(--on-brand)',
        overlay: 'var(--overlay)',
      },

      fontFamily: {
        sans: 'var(--font-body)',
        display: 'var(--font-display)',
      },

      // Mirrors the --text-* scale. `2xs` is ornament only; 12px is the floor for
      // anything a person has to read.
      fontSize: {
        '2xs': 'var(--text-2xs)',
        xs: 'var(--text-xs)',
        sm: 'var(--text-sm)',
        base: 'var(--text-base)',
        md: 'var(--text-md)',
        lg: 'var(--text-lg)',
        xl: 'var(--text-xl)',
        '2xl': 'var(--text-2xl)',
        '3xl': 'var(--text-3xl)',
      },

      // Radius shkalasi docs/DESIGN_SYSTEM.md da. Ilgari rounded-xl = 24px, rounded-2xl = 16px
      // (Tailwind standarti) edi — katta nom kichik radius berardi va bir xil element turli
      // sahifalarda turlicha chiqardi. Endi har bir Tailwind nomi tizimdagi pog'onaga tushadi.
      borderRadius: {
        sm: 'var(--radius-xs)',
        DEFAULT: 'var(--radius-sm)',
        md: 'var(--radius-sm)',
        lg: 'var(--radius-md)',
        xl: 'var(--radius-md)',
        '2xl': 'var(--radius-lg)',
        '3xl': 'var(--radius-xl)',
        full: 'var(--radius-full)',
      },

      // Soya faqat suzuvchi qatlamlar uchun (sheet, modal, toast); kartalar tekis.
      boxShadow: {
        DEFAULT: 'var(--shadow-sm)',
        sm: 'var(--shadow-sm)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        xl: 'var(--shadow-lg)',
        '2xl': 'var(--shadow-lg)',
        glow: 'var(--shadow-glow)',
      },

      backgroundImage: {
        'grad-primary': 'var(--grad-primary)',
        'grad-hero': 'var(--grad-hero)',
        'grad-brand': 'var(--grad-brand)',
        'grad-streak': 'var(--grad-streak)',
      },

      transitionTimingFunction: {
        out: 'var(--ease-out)',
        spring: 'var(--ease-spring)',
      },

      // 44px — the minimum comfortable touch target.
      minHeight: { tap: '44px' },
      minWidth: { tap: '44px' },
    },
  },
  plugins: [],
};
