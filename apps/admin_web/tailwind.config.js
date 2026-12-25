/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#0E7C66",
          dark: "#0A5C4B",
          soft: "#E6F4F1",
          accent: "#F4A236",
        },
      },
    },
  },
  plugins: [],
};
