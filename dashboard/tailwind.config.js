/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', '"Cascadia Code"', 'ui-monospace', 'monospace'],
      },
      colors: {
        surface: {
          DEFAULT: '#0a0c10',
          1: '#0f1117',
          2: '#161b25',
          3: '#1e2535',
        },
        border: {
          DEFAULT: '#1e2535',
          bright: '#2d3748',
        },
        green: {
          signal: '#22c55e',
          dim: '#16a34a',
        },
        red: {
          signal: '#ef4444',
          dim: '#dc2626',
        },
        amber: {
          signal: '#f59e0b',
          dim: '#d97706',
        },
        blue: {
          signal: '#3b82f6',
          dim: '#2563eb',
        },
        text: {
          primary: '#e2e8f0',
          secondary: '#94a3b8',
          muted: '#475569',
          label: '#64748b',
        }
      },
    },
  },
  plugins: [],
};
