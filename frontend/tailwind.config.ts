import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0a0a0f",
        surface: "#12121c",
        surfaceBorder: "#1e1e30",
        primary: "#6366f1",
        primaryHover: "#4f46e5",
        accent: "#a855f7",
      },
    },
  },
  plugins: [],
};
export default config;
