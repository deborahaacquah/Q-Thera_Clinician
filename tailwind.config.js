/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/index.html', './src/renderer/src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Q-Thera brand palette (see src/renderer/src/theme/tokens.css)
        indigo: {
          deep: '#2F1B73',
          nav: '#17104D'
        },
        brand: {
          primary: '#5B3FD6',
          secondary: '#7356E8',
          lavender: '#F1EEFF',
          'lavender-light': '#F8F6FF'
        },
        surface: {
          canvas: '#F8F7F4',
          card: '#FFFFFF'
        },
        ink: {
          DEFAULT: '#20202A',
          heading: '#12142F',
          secondary: '#696977',
          muted: '#8A8997'
        },
        line: '#E4E3E8',
        clinical: {
          blue: '#4069A8',
          green: '#556B52',
          terracotta: '#C96F4A',
          amber: '#B7791F',
          danger: '#B4443C'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace']
      },
      fontVariantNumeric: {
        tabular: 'tabular-nums'
      },
      borderRadius: {
        card: '18px',
        pill: '999px'
      },
      boxShadow: {
        card: '0 1px 2px rgba(18,20,47,0.04), 0 2px 8px rgba(18,20,47,0.05)',
        raised: '0 4px 16px rgba(18,20,47,0.10)'
      },
      spacing: {
        sidebar: '230px',
        topbar: '60px'
      }
    }
  },
  plugins: []
}
