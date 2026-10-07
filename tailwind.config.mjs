import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
// Colours, radii and shadows are design tokens in src/app/globals.css
// (@theme inline). This file only keeps the animation plugin and keyframes.
const config = {
  darkMode: ["class"],
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    container: {
      center: "true",
      padding: "2rem",
      screens: { "2xl": "1400px" },
    },
    extend: {
      aspectRatio: { portrait: "9 / 16" },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [animate],
};

export default config;
