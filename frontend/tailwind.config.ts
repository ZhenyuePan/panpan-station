import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        ink: {
          DEFAULT: "#1d384a",
          soft: "#344e86",
        },
        water: {
          DEFAULT: "#469ce5",
          deep: "#029eeb",
        },
        electric: "#2563eb",
        aqua: "#22d3ee",
        flame: "#ff5268",
        crimson: "#bd081d",
        navy: {
          DEFAULT: "#1e3a8a",
          hover: "#1d4ed8",
          soft: "#1e40af",
        },
        tide: {
          100: "#eff6ff",
          200: "#dbeafe",
          300: "#bfdbfe",
          400: "#60a5fa",
        },
        pastel: {
          cyan: "#86edfc",
          magenta: "#fc93ff",
          periwinkle: "#989ffb",
          rose: "#f68ca8",
          mint: "#95f5dc",
          acid: "#faf6a6",
          amber: "#faba80",
          green: "#93cc96",
        },
        paper: {
          warm: "#f2f4f2",
          cool: "#f2f4f6",
        },
        success: "#2f9e63",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      fontFamily: {
        sans: [
          "Urbanist",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "PingFang SC",
          "Noto Sans SC",
          "Microsoft YaHei",
          "Roboto",
          "sans-serif",
        ],
        display: ["Syncopate", "Urbanist", "sans-serif"],
        serif: ["Georgia", "Cambria", "Times New Roman", "Songti SC", "serif"],
        mono: ["SF Mono", "Consolas", "Liberation Mono", "Menlo", "monospace"],
      },
    },
  },
  plugins: [animate],
} satisfies Config;
