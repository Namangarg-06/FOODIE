/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#374151",
          dark: "#1F2937",
          soft: "#F3F4F6",
          accent: "#6B7280",
        },
      },
    },
  },
  plugins: [],
};
