import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Noto Sans Thai"', '"Leelawadee UI"', "system-ui", "sans-serif"],
      },
      colors: {
        brand: {
          50: "#fdf4f0",
          100: "#fae5dc",
          200: "#f4c8b6",
          500: "#b83b1d",
          600: "#9e2b14",
          700: "#85210e",
          800: "#6b1a0b",
          900: "#4d1208",
        },
        cream: {
          50: "#fcfaf7",
          100: "#f6f1ea",
          200: "#ebe3d8",
        },
      },
    },
  },
  plugins: [],
};

export default config;
