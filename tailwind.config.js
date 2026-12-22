/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Paleta do app da profissional = a do StudioMenu (U4, 2026-12-10: a dona
        // trocou a paleta do LashAgenda v1 por esta; ver DECISOES_DE_PRODUTO.md
        // seção 7). Os temas do catálogo público usam catalog-theme.css, não esta escala.
        // Desde 2026-12-22 as cores do app são variáveis (valores do Rosé em
        // globals.css; o tema Luxury redefine em styles/app-luxury.css).
        rose: {
          50: 'rgb(var(--app-rose-50) / <alpha-value>)',
          100: 'rgb(var(--app-rose-100) / <alpha-value>)',
          200: 'rgb(var(--app-rose-200) / <alpha-value>)',
          300: 'rgb(var(--app-rose-300) / <alpha-value>)',
          400: 'rgb(var(--app-rose-400) / <alpha-value>)',
          500: 'rgb(var(--app-rose-500) / <alpha-value>)',
          600: 'rgb(var(--app-rose-600) / <alpha-value>)',
          700: 'rgb(var(--app-rose-700) / <alpha-value>)',
          800: 'rgb(var(--app-rose-800) / <alpha-value>)',
          900: 'rgb(var(--app-rose-900) / <alpha-value>)',
          950: 'rgb(var(--app-rose-950) / <alpha-value>)',
        },
        luxury: {
          gold: '#d4af37',
          'gold-light': '#f3e5ab',
          'gold-dark': '#aa820a',
          dark: '#0d0d0d',
          card: '#161618',
          border: '#2a2a2e',
        },
        // Neutros do app da profissional (/app/[slug]) — também do StudioMenu.
        // O nome "cream" ficou por compatibilidade; a cor é um cinza claro.
        cream: 'rgb(var(--app-cream) / <alpha-value>)',
        surface: 'rgb(var(--app-surface) / <alpha-value>)',
        linen: 'rgb(var(--app-linen) / <alpha-value>)',
        ink: {
          DEFAULT: 'rgb(var(--app-ink) / <alpha-value>)',
          soft: 'rgb(var(--app-ink-soft) / <alpha-value>)',
          faint: 'rgb(var(--app-ink-faint) / <alpha-value>)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(196, 104, 132, 0.12)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.4)',
        'gold-glow': '0 0 20px rgba(212, 175, 55, 0.25)',
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
};
