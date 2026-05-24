import type { Config } from "tailwindcss";

// Tailwind v4: most config is now CSS-first via @theme in globals.css.
// This file is kept for content scanning only.
const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
};

export default config;
