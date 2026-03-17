import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-roboto)", "system-ui", "sans-serif"],
        heading: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        tight: "-0.02em",
        tighter: "-0.03em",
        normal: "-0.01em",
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        ph: {
          blue: "#29a9e1",
          "blue-dark": "#1a8ac4",
          "blue-light": "#5bbfe8",
          "blue-xlight": "#a8dff5",
          navy: "#0a111e",
          dark: "#0d1829",
          mid: "#111f35",
          slate: "#334155",
        },
      },
      backgroundImage: {
        "ph-gradient": "linear-gradient(135deg, #29a9e1 0%, #1a8ac4 50%, #0e6fa0 100%)",
        "ph-gradient-soft": "linear-gradient(135deg, rgba(41,169,225,0.8) 0%, rgba(26,138,196,0.8) 100%)",
        "glass-gradient": "linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)",
        "dashboard-bg": "radial-gradient(ellipse at 20% 50%, rgba(41,169,225,0.08) 0%, transparent 50%), radial-gradient(ellipse at 80% 10%, rgba(41,169,225,0.05) 0%, transparent 40%), linear-gradient(180deg, #0a111e 0%, #0d1829 100%)",
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.08)",
        "glass-sm": "0 4px 16px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.06)",
        "ph-glow": "0 0 24px rgba(41,169,225,0.25)",
        "ph-glow-sm": "0 0 12px rgba(41,169,225,0.2)",
      },
      backdropBlur: {
        glass: "20px",
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "16px",
        "2xl": "20px",
      },
    },
  },
  plugins: [],
};

export default config;
