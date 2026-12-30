import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        frontier: {
          bg: "#00020b",
          surface: "#0a0e18",
          card: "#0d121c",
          border: "#1a2332",
          muted: "#6b7280",
          silver: "#c8cdd6",
          lime: "#c8ff00",
          "lime-dim": "#9abb00",
          olive: "#6b7c2a",
        },
      },
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        display: ["Instrument Serif", "Georgia", "serif"],
        mono: ["Geist Mono", "JetBrains Mono", "monospace"],
      },
      boxShadow: {
        lime: "0 0 40px rgba(200, 255, 0, 0.15)",
        "lime-sm": "0 0 20px rgba(200, 255, 0, 0.1)",
      },
      backgroundImage: {
        "grid-perspective":
          "linear-gradient(to bottom, transparent 0%, #00020b 85%), linear-gradient(rgba(200,255,0,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(200,255,0,0.04) 1px, transparent 1px)",
      },
    },
  },
  plugins: [],
};

export default config;
