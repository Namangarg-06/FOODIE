import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#374151",
          dark: "#1F2937",
          soft: "#F3F4F6",
        },
        accent: "#6B7280",
      },
    },
  },
  plugins: [],
};

export default config;
