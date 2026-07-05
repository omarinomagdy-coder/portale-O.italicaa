import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        verde: { DEFAULT: "#1B7A5B", scuro: "#0F5940", chiaro: "#2FA37C", tenue: "#E3F1EA" },
        rosso: { DEFAULT: "#E63950", scuro: "#C22B3F", tenue: "#FCE9EC" },
        carta: "#FAF9F5",
        inchiostro: "#1E2B26",
        sabbia: "#EDEAE0"
      },
      fontFamily: {
        display: ["Sora", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"]
      },
      boxShadow: {
        card: "0 1px 2px rgba(30,43,38,.06), 0 8px 24px -12px rgba(30,43,38,.12)"
      }
    }
  },
  plugins: []
};
export default config;
