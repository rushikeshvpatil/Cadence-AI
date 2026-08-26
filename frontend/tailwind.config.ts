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
        sans: ["'Plus Jakarta Sans'", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        serif: ["'Instrument Serif'", "'Newsreader'", "Georgia", "serif"],
        mono: ["'JetBrains Mono'", "monospace"],
      },
      colors: {
        bgApp: "var(--bg-app)",
        surfaceApp: "var(--surface-app)",
        surfaceRaised: "var(--surface-raised)",
        surfaceHover: "var(--surface-hover)",
        borderApp: "var(--border-app)",
        borderHover: "var(--border-hover)",
        textMain: "var(--text-main)",
        textMuted: "var(--text-muted)",
        textSubtle: "var(--text-subtle)",
        accentAmber: "var(--accent-amber)",
        accentRose: "var(--accent-rose)",
        accentSage: "var(--accent-sage)",
        accentIris: "var(--accent-iris)",
        cardShadow: "var(--card-shadow)",
      },
    },
  },
  plugins: [],
};
export default config;
