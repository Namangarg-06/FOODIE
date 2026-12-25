import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: "#0E7C66",
        accent: "#F4A236",
      },
    },
  },
  plugins: [],
};

export default config;
