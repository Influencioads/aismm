import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#FF2DAA",
        "primary-bright": "#FF5CC7",
        gold: "#FFB7E6",
        surface: "#07070B",
        "surface-low": "#111119",
        "surface-mid": "#1B1B27",
        ink: "#F8F7FB",
        muted: "#A6A4B3",
        line: "#2B2A36",
      },
      boxShadow: {
        glow: "0 0 24px rgba(255,45,170,0.32)",
        panel: "0 24px 70px rgba(0,0,0,0.42)",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};

export default config;
